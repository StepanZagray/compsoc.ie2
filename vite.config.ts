import { readFileSync } from "node:fs"
import tailwindcss from "@tailwindcss/vite"
import { devtools } from "@tanstack/devtools-vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { imagetools } from "vite-imagetools"

// Full SSG for Cloudflare Pages: static output in dist/client.

// The home page infographic needs only the current committee headcount. Inlining
// it here keeps the committee dataset out of every bundle but the committee route.
const committee = JSON.parse(
	readFileSync("./src/services/committee.json", "utf8"),
) as { committee_years: Array<{ committee: unknown[] }> }

// Events hosted, for the home page's stats window, from the snapshot that
// scripts/sync-events.mjs refreshes before every build.
type SnapshotEvent = {
	EventDetailsID: number
	Title: string
	Location: string
	StartDatetime: string
	EndDatetime: string
	EventURL: string
}
const eventSnapshot = JSON.parse(
	readFileSync("./public/events.json", "utf8"),
) as { events: Array<SnapshotEvent> }
const perYear = new Map<number, number>()
for (const { StartDatetime } of eventSnapshot.events) {
	const year = new Date(StartDatetime).getUTCFullYear()
	perYear.set(year, (perYear.get(year) ?? 0) + 1)
}
// Events per calendar month ("2026-11"), in Irish time, for the home page's
// activity grid.
const monthOf = new Intl.DateTimeFormat("en-CA", {
	timeZone: "Europe/Dublin",
	year: "numeric",
	month: "2-digit",
})
const perMonth = new Map<string, number>()
for (const { StartDatetime } of eventSnapshot.events) {
	const month = monthOf
		.format(new Date(StartDatetime))
		.slice(0, 7)
	perMonth.set(month, (perMonth.get(month) ?? 0) + 1)
}

// The weekly hack night, described from what actually happened: the weekday
// and hour most of its last eight meetings shared. Null when they stop
// agreeing (fewer than six of eight), so the site never promises a slot the
// society has moved away from.
const slotOf = new Intl.DateTimeFormat("en-IE", {
	timeZone: "Europe/Dublin",
	weekday: "long",
	hour: "2-digit",
	minute: "2-digit",
	hourCycle: "h23",
})
const hackNights = eventSnapshot.events
	.filter(
		({ Title }) =>
			/hack\s*'?n'?\s*craic/i.test(Title) &&
			!/ctf/i.test(Title),
	)
	.sort(
		(a, b) =>
			Date.parse(a.StartDatetime) -
			Date.parse(b.StartDatetime),
	)
const lastEight = hackNights.slice(-8)
const slots = new Map<string, number>()
for (const { StartDatetime } of lastEight) {
	const parts = slotOf.formatToParts(
		new Date(StartDatetime),
	)
	const part = (type: string) =>
		parts.find((p) => p.type === type)?.value ?? ""
	const slot = `${part("weekday")} ${part("hour")}:${part("minute")}`
	slots.set(slot, (slots.get(slot) ?? 0) + 1)
}
const [usualSlot, usualCount] = [...slots].sort(
	([, a], [, b]) => b - a,
)[0] ?? ["", 0]
const inCsb = lastEight.filter(({ Location }) =>
	/^CSB|Computer Science Building/i.test(Location),
).length
const regular =
	usualCount >= 6
		? {
				title: "Hack n Craic",
				weekday: usualSlot.split(" ")[0],
				time: usualSlot.split(" ")[1],
				place:
					inCsb >= 6 ? "Computer Science Building" : null,
				held: hackNights.length,
				last: lastEight[lastEight.length - 1].StartDatetime,
			}
		: null

const eventStats = {
	total: eventSnapshot.events.length,
	// [month "YYYY-MM", events that month], oldest first; months with none
	// are absent.
	perMonth: [...perMonth].sort(([a], [b]) =>
		a.localeCompare(b),
	),
	// Events per calendar year, oldest first: the archive's year rail draws
	// from this before the archive itself has loaded.
	perYear: [...perYear].sort(([a], [b]) => a - b),
	since: Math.min(
		...eventSnapshot.events.map(({ StartDatetime }) =>
			new Date(StartDatetime).getUTCFullYear(),
		),
	),
}

// The home page shows what's on next, or failing that what was on last. It
// gets the few events that could be either, as of this build, and decides
// between them by the visitor's clock (src/hooks/useHomeEvents.ts), so the
// 245 KB archive stays off the home page.
const builtAt = new Date()
const brief = (event: SnapshotEvent) => ({
	id: event.EventDetailsID,
	title: event.Title,
	location: event.Location,
	start: event.StartDatetime,
	end: event.EndDatetime,
	url: event.EventURL,
})
const byStart = [...eventSnapshot.events].sort(
	(a, b) =>
		Date.parse(a.StartDatetime) -
		Date.parse(b.StartDatetime),
)
const homeEvents = {
	builtAt: builtAt.toISOString(),
	regular,
	upcoming: byStart
		.filter(
			(event) => Date.parse(event.EndDatetime) >= +builtAt,
		)
		.slice(0, 4)
		.map(brief),
	recent: byStart
		.filter(
			(event) => Date.parse(event.EndDatetime) < +builtAt,
		)
		.slice(-4)
		.reverse()
		.map(brief),
}

const committeeSize = String(
	committee.committee_years[0].committee.length,
)
const config = defineConfig({
	define: {
		__COMMITTEE_SIZE__: JSON.stringify(committeeSize),
		// Prerendered HTML and the client must agree, or React re-renders the
		// whole page (replaying the home intro) when the year turns before a rebuild.
		__EVENT_STATS__: JSON.stringify(eventStats),
		__HOME_EVENTS__: JSON.stringify(homeEvents),
		__BUILD_YEAR__: JSON.stringify(
			new Date().getFullYear(),
		),
	},
	resolve: {
		tsconfigPaths: true,
	},
	plugins: [
		devtools(),
		imagetools(),
		tailwindcss(),
		tanstackStart({
			prerender: {
				enabled: true,
				autoStaticPathsDiscovery: true,
				crawlLinks: true,
				// A page is one file: `/events/?year=2019` and `/#about` are
				// states of a page the browser makes, not other pages. Left
				// in, each would be written over `events/index.html` in turn
				// and the last one crawled would be what ships.
				filter: ({ path }) => !/[?#]/.test(path),
			},
		}),
		viteReact(),
	],
})

export default config

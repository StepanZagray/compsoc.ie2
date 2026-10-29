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
const eventSnapshot = JSON.parse(
	readFileSync("./public/events.json", "utf8"),
) as {
	events: Array<{
		Title: string
		StartDatetime: string
		EndDatetime: string
		Location: string
		EventURL: string
	}>
}
const eventYears = eventSnapshot.events.map(
	({ StartDatetime }) =>
		new Date(StartDatetime).getUTCFullYear(),
)
const perYear: Record<number, number> = {}
for (const year of eventYears)
	perYear[year] = (perYear[year] ?? 0) + 1
const eventStats = {
	total: eventSnapshot.events.length,
	since: Math.min(...eventYears),
	// Events per calendar year, oldest first: the hero's activity chart.
	perYear: Object.entries(perYear)
		.map(([year, count]) => ({ year: Number(year), count }))
		.sort((a, b) => a.year - b.year),
	// The most recent few, for the home page when nothing is scheduled.
	latest: [...eventSnapshot.events]
		.sort(
			(a, b) =>
				Date.parse(b.StartDatetime) -
				Date.parse(a.StartDatetime),
		)
		.slice(0, 3)
		.map(
			({
				Title,
				StartDatetime,
				EndDatetime,
				Location,
				EventURL,
			}) => ({
				Title,
				StartDatetime,
				EndDatetime,
				Location,
				EventURL,
			}),
		),
}

// Every event ever listed, for the home page archive wall: grouped by year
// (Irish time, newest first), and within a year one entry per title
// (normalised: trimmed, whitespace collapsed, case-insensitive) with a count.
// No descriptions, so the payload stays small.
const dublinYear = new Intl.DateTimeFormat("en-IE", {
	timeZone: "Europe/Dublin",
	year: "numeric",
})
const isOneCase = (title: string) =>
	title === title.toUpperCase() ||
	title === title.toLowerCase()
type ArchiveTitle = {
	title: string
	count: number
	date: string
	location: string
	url: string
}
const archiveYears = new Map<
	number,
	Map<string, ArchiveTitle>
>()
for (const event of [...eventSnapshot.events].sort(
	(a, b) =>
		Date.parse(a.StartDatetime) -
		Date.parse(b.StartDatetime),
)) {
	const year = Number(
		dublinYear.format(new Date(event.StartDatetime)),
	)
	const title = event.Title.trim().replace(/\s+/g, " ")
	const key = title.toLowerCase()
	let titles = archiveYears.get(year)
	if (!titles) {
		titles = new Map()
		archiveYears.set(year, titles)
	}
	const seen = titles.get(key)
	if (seen) {
		seen.count++
		// Keep the first title unless it is all caps or all lower case and a
		// later one is properly cased.
		if (isOneCase(seen.title) && !isOneCase(title))
			seen.title = title
	} else {
		titles.set(key, {
			title,
			count: 1,
			date: event.StartDatetime,
			location: event.Location.trim(),
			url: event.EventURL,
		})
	}
}
const buildTime = Date.now()
const eventArchive = {
	years: [...archiveYears]
		.sort(([a], [b]) => b - a)
		.map(([year, titles]) => ({
			year,
			total: [...titles.values()].reduce(
				(sum, { count }) => sum + count,
				0,
			),
			// Oldest first within the year, so each year reads in order.
			titles: [...titles.values()],
		})),
	// Not yet finished at build time; the client filters again by its own clock.
	upcoming: eventSnapshot.events
		.filter((e) => Date.parse(e.EndDatetime) > buildTime)
		.sort(
			(a, b) =>
				Date.parse(a.StartDatetime) -
				Date.parse(b.StartDatetime),
		)
		.slice(0, 3)
		.map(
			({
				Title,
				StartDatetime,
				EndDatetime,
				Location,
				EventURL,
			}) => ({
				Title,
				StartDatetime,
				EndDatetime,
				Location,
				EventURL,
			}),
		),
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
		__EVENT_ARCHIVE__: JSON.stringify(eventArchive),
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
			},
		}),
		viteReact(),
	],
})

export default config

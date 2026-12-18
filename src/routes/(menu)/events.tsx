import {
	createFileRoute,
	Link,
	useRouterState,
} from "@tanstack/react-router"
import { CalendarDays } from "lucide-react"
import {
	type CSSProperties,
	type ReactNode,
	useEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from "react"
import {
	Column,
	useDesktop,
	useRouteSearch,
	useWindowState,
	Workspace,
} from "#/components/desktop"
import {
	DiscordIcon,
	InstagramIcon,
} from "#/components/icons"
import { LoadMore } from "#/components/ui/load-more"
import { Cursor, Prompt } from "#/components/ui/prompt"
import { SlabLink } from "#/components/ui/slab"
import { Window } from "#/components/ui/window"
import { preloadEvents, useEvents } from "#/hooks/useEvents"
import {
	type HomeEvent,
	useHomeEvents,
} from "#/hooks/useHomeEvents"
import { useIsHydrating } from "#/hooks/useIsHydrating"
import {
	type DateParts,
	dateParts,
	shortDate,
	shortLocation,
} from "#/lib/dates"
import { prefersReducedMotion } from "#/lib/motion"
import { seo } from "#/lib/seo"
import {
	DISCORD_URL,
	INSTAGRAM_URL,
	SOCS_CALENDAR_URL,
} from "#/lib/site"
import { cn } from "#/lib/utils"
import {
	type EventType,
	splitEvents,
} from "#/services/events"

// The archive, fetched as this page's code loads: it is there with the page
// (or a moment after), not seen arriving once the page has drawn.
if (typeof window !== "undefined") preloadEvents("all")

/** Log rows rendered per scroll step. */
const PAGE_SIZE = 40
/**
 * Events per year that had happened by the build, oldest first, every year
 * from the first to the latest: the rail draws from this before the archive
 * has loaded, so it is in the prerendered page and nothing moves when the
 * log arrives. Counted from the build's months (Irish time, the calendar the
 * log groups by), less what was still to come at the build.
 */
const YEARS: Array<[string, number]> = (() => {
	const counts = new Map<number, number>()
	const add = (year: number, n: number) =>
		counts.set(year, (counts.get(year) ?? 0) + n)
	for (const [month, n] of __EVENT_STATS__.perMonth) {
		add(Number(month.slice(0, 4)), n)
	}
	for (const event of __HOME_EVENTS__.upcoming) {
		add(Number(dateParts(event.start).year), -1)
	}
	const years = [...counts]
		.filter(([, n]) => n > 0)
		.map(([year]) => year)
	const first = Math.min(...years)
	return Array.from(
		{ length: Math.max(...years) - first + 1 },
		(_, i): [string, number] => [
			String(first + i),
			Math.max(0, counts.get(first + i) ?? 0),
		],
	)
})()
const KNOWN_YEARS = new Set(
	YEARS.map(([year]) => Number(year)),
)
const PAST_TOTAL = YEARS.reduce((sum, [, n]) => sum + n, 0)
const BUSIEST = Math.max(...YEARS.map(([, n]) => n))
/** The year the log opens on: the latest with an event behind it. */
const LATEST_YEAR = YEARS[YEARS.length - 1][0]

/**
 * Searches offered to people who don't know what to look for. Each is a
 * plain substring that really turns up events in the archive (`craic`
 * catches every spelling of Hack n Craic, which the calendar never settled).
 */
const SUGGESTIONS = [
	"ctf",
	"craic",
	"workshop",
	"trip",
	"linux",
]

/** The society's calendar gives every event an iCal file beside its page. */
const icalUrl = (id: number) =>
	`https://socs.universityofgalway.ie/events/ical/${id}`

/** The archive's search box. */
const GREP_ID = "archive-grep"
/** An archive line's id: a link to it opens it. */
const rowId = (detailsId: number) => `e-${detailsId}`
/** An Up next entry's id. */
const upId = (detailsId: number) => `up-${detailsId}`

type EventsSearch = {
	/** Text filter over the archive. */
	q?: string
	/** A year of the archive, or every year. Defaults to the latest year. */
	year?: number | "all"
}

export const Route = createFileRoute("/(menu)/events")({
	component: EventsPage,
	head: () =>
		seo({
			title: "Events | CompSoc",
			description:
				"Upcoming and past CompSoc events: workshops, talks, hackathons and socials for University of Galway students interested in technology.",
			path: "/events",
		}),
	// `?year=2019` arrives as a number and is written back as one. Older links
	// quoted it (`?year=%222019%22`), which arrives as a string: still read.
	// A year the archive doesn't have falls back to the default view. A search
	// of digits (`?q=2019`) arrives as a number too.
	validateSearch: (
		search: Record<string, unknown>,
	): EventsSearch => {
		const { q, year } = search
		const wanted =
			typeof year === "number" || typeof year === "string"
				? Number(year)
				: Number.NaN
		return {
			q:
				(typeof q === "string" || typeof q === "number") &&
				String(q) !== ""
					? String(q)
					: undefined,
			year:
				year === "all"
					? "all"
					: KNOWN_YEARS.has(wanted)
						? wanted
						: undefined,
		}
	},
})

/**
 * The events workspace: two windows, side by side from 64rem (the first a
 * third, the archive the rest, arriving together). The first says what is on
 * next: the path (the page's one h1), the events to come (or the weekly hack
 * night when nothing is scheduled), the three places new events are
 * announced, the last few held, and this month as `cal` prints it. The second is the archive: every event since the
 * first, a year at a time, searchable. `src/lib/windows.ts` lists the same
 * windows for the launcher.
 */
function EventsPage() {
	const plan = useUpPlan()
	return (
		<Workspace label="Events">
			<Column width="1/3">
				<Window
					id="up-next"
					title="upcoming"
					command="cat events.md"
					className="events-up"
				>
					<UpNext plan={plan} />
				</Window>
			</Column>
			<Column width="2/3">
				<Window
					id="archive"
					title="archive"
					className="archive-window"
				>
					<Archive />
				</Window>
			</Column>
		</Workspace>
	)
}

function Hashes() {
	return (
		<span className="text-key" aria-hidden>
			##{" "}
		</span>
	)
}

/** An external link (it opens in a new tab, and says so to a screen reader). */
function Out({
	href,
	children,
	className,
}: {
	href: string
	children: ReactNode
	className?: string
}) {
	return (
		<a
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			className={cn("link-arrow", className)}
			data-external
		>
			{children}
			<span className="sr-only"> (opens in a new tab)</span>
		</a>
	)
}

/** Events the first window lists: the next in full, the others a line each. */
const UP_MAX = 3

/** What the first window prints: the first few events still to come, and how many more there are. */
type UpPlan = {
	listed: Array<HomeEvent>
	rest: number
	/** The last few that have happened, latest first. */
	recent: Array<HomeEvent>
}

function useUpPlan(): UpPlan {
	const { upcoming, recent } = useHomeEvents()
	const listed = upcoming.slice(0, UP_MAX)
	return {
		listed,
		rest: upcoming.length - listed.length,
		recent: recent.slice(0, UP_MAX),
	}
}

/**
 * The first window's output, top down in rows (events.css). It answers what
 * a visitor to this page came for, in that order: what can I go to (the
 * events still to come, or, with none scheduled, the weekly hack night as
 * the thing that is on), how do I hear about the next one (the three places
 * new events are announced, each a button), what was on last (where the
 * archive is not beside this window), and this month as `cal` prints it.
 * Drawn from the build's snapshot, so it is all in the prerendered page and
 * never waits for a fetch.
 */
function UpNext({ plan }: { plan: UpPlan }) {
	const { listed, rest, recent } = plan
	const [next, ...later] = listed
	const weekly = __HOME_EVENTS__.regular
	return (
		<div className="up-out">
			<h1 className="up-title">
				<span aria-hidden className="text-key">
					#{" "}
				</span>
				Events
			</h1>
			<section
				className="up-sec"
				aria-labelledby="up-next-h"
			>
				<h2 id="up-next-h" className="up-h2">
					<Hashes />
					Coming up
				</h2>
				{next ? (
					<NextEvent event={next} />
				) : (
					<p className="up-none">
						Nothing is scheduled right now.
						{weekly &&
							" The hack night is the one that runs most weeks:"}
					</p>
				)}
				{later.length > 0 && (
					<ol className="up-later" aria-label="After that">
						{later.map((event) => (
							<LaterEvent key={event.id} event={event} />
						))}
					</ol>
				)}
				{rest > 0 && (
					<p className="up-meta">
						{rest} more {rest === 1 ? "is" : "are"} on the
						societies calendar.
					</p>
				)}
				{/* With nothing scheduled the hack night is the answer, so
				    it stands here, under no heading of its own. */}
				{!next && <Weekly />}
			</section>
			{next && weekly && (
				<section
					className="up-sec"
					aria-labelledby="up-weekly-h"
				>
					<h2 id="up-weekly-h" className="up-h2">
						<Hashes />
						Every week
					</h2>
					<Weekly />
				</section>
			)}
			<Follow />
			<Recent recent={recent} />
			<Cal listed={listed} />
			<UpBack />
		</div>
	)
}

/**
 * The day an event is on, in the margin: the day of the month (or, for the
 * weekly hack night, its time) at display size, with what it means over and
 * under it.
 */
function Day({
	over,
	big,
	under,
	dateTime,
}: {
	over: string
	big: string
	under: string
	dateTime?: string
}) {
	const Tag = dateTime ? "time" : "p"
	return (
		<Tag dateTime={dateTime} className="up-day">
			<span className="up-day-label">{over}</span>
			<span className="up-big tabular-nums">{big}</span>
			<span className="up-day-label">{under}</span>
		</Tag>
	)
}

/**
 * What happens every week whatever else is on: the hack night as a card,
 * its time in the margin where an event has its day, then the day, the
 * place its recent meetings actually had, and when it last met (so a
 * visitor out of term can tell).
 */
function Weekly() {
	const regular = __HOME_EVENTS__.regular
	if (!regular) return null
	return (
		<article className="up-next up-card">
			<Day
				over={regular.weekday.slice(0, 3).toLowerCase()}
				big={regular.time}
				under="weekly"
			/>
			<div className="min-w-0">
				<h3 className="up-name">{regular.title}</h3>
				<p>Every {regular.weekday} in term</p>
				{regular.place && (
					<p className="up-meta">{regular.place}</p>
				)}
				<p className="up-meta tabular-nums">
					Last held{" "}
					<time dateTime={regular.last}>
						{shortDate(regular.last)}
					</time>
				</p>
			</div>
		</article>
	)
}

/** Where new events are announced, and what each is for. */
const FOLLOW = [
	{
		href: DISCORD_URL,
		name: "Discord",
		what: "where members talk",
		Icon: DiscordIcon,
	},
	{
		href: INSTAGRAM_URL,
		name: "Instagram",
		what: "posters and announcements",
		Icon: InstagramIcon,
	},
	{
		href: SOCS_CALENDAR_URL,
		name: "Societies calendar",
		what: "every event, to view and join",
		Icon: CalendarDays,
	},
]

/**
 * How to hear about the next event: the three places one is announced, each
 * a button a finger can hit, with what it is for.
 */
function Follow() {
	return (
		<section
			className="up-sec"
			aria-labelledby="up-follow-h"
		>
			<h2 id="up-follow-h" className="up-h2">
				<Hashes />
				Hear about the next one
			</h2>
			<ul className="up-follow">
				{FOLLOW.map(({ href, name, what, Icon }) => (
					<li key={href}>
						<a
							href={href}
							target="_blank"
							rel="noopener noreferrer"
							className="up-chip"
						>
							<Icon className="up-chip-icon" aria-hidden />
							<span className="min-w-0">
								<span className="up-name block">
									{name}
								</span>
								<span className="up-meta block">
									{what}
								</span>
							</span>
							<span className="up-chip-out" aria-hidden>
								↗
							</span>
							<span className="sr-only">
								{" "}
								(opens in a new tab)
							</span>
						</a>
					</li>
				))}
			</ul>
		</section>
	)
}

/**
 * What was on last: the latest few, each opening its line in the archive,
 * and the way to the rest. Only where the archive is not beside this window
 * (events.css), where its top rows are these.
 */
function Recent({ recent }: { recent: Array<HomeEvent> }) {
	if (recent.length === 0) return null
	return (
		<section
			className="up-sec up-recent"
			aria-labelledby="up-recent-h"
		>
			<h2 id="up-recent-h" className="up-h2">
				<Hashes />
				Last time
			</h2>
			<ol className="up-later">
				{recent.map((event) => {
					const start = dateParts(event.start)
					const place = shortLocation(event.location)
					return (
						<li key={event.id} className="up-later-row">
							<time
								dateTime={event.start}
								className="up-day-label tabular-nums"
							>
								{start.weekday.toLowerCase()} {start.day}{" "}
								{start.month.toLowerCase()}
							</time>
							<ArchiveLink
								id={event.id}
								year={Number(start.year)}
								className="up-later-link"
							>
								<span className="up-name">
									{event.title}
								</span>
								{place && (
									<span className="up-meta block">
										{place}
									</span>
								)}
							</ArchiveLink>
						</li>
					)
				})}
			</ol>
			<p className="up-archive">
				{/* A route, not a bare hash: shown by the shell in another
				    workspace it still leads here. */}
				<Link
					to="/events/"
					hash="archive"
					className="link-arrow"
				>
					Browse all {PAST_TOTAL} past events
				</Link>
			</p>
		</section>
	)
}

/**
 * The next event: the day in the margin, then what, when and where, and the
 * window's one primary action (its page, to join) with its calendar file.
 */
function NextEvent({ event }: { event: HomeEvent }) {
	const start = dateParts(event.start)
	const end = dateParts(event.end)
	const sameDay =
		start.day === end.day &&
		start.month === end.month &&
		start.year === end.year
	return (
		<article
			id={upId(event.id)}
			className="up-next"
			aria-labelledby={`${upId(event.id)}-name`}
		>
			<Day
				over={start.weekday.toLowerCase()}
				big={start.day}
				under={start.month.toLowerCase()}
				dateTime={event.start}
			/>
			<div className="min-w-0">
				<h2
					id={`${upId(event.id)}-name`}
					className="up-name"
				>
					{event.title}
				</h2>
				<p className="tabular-nums">
					{start.time}–{end.time}
					{!sameDay && <> (to {shortDate(event.end)})</>}
				</p>
				{event.location && (
					<p className="up-meta [overflow-wrap:anywhere]">
						{event.location}
					</p>
				)}
				<p className="up-go">
					<SlabLink
						href={event.url}
						target="_blank"
						rel="noopener noreferrer"
						className="up-join"
					>
						View and join
						<span className="sr-only">
							(opens in a new tab)
						</span>
					</SlabLink>
					<Out
						href={icalUrl(event.id)}
						className="up-route"
					>
						Add to calendar
					</Out>
				</p>
			</div>
		</article>
	)
}

/**
 * An event after the next: a line each, as home lists them (its name, which
 * opens its page, then when and where, looked up), its date in the margin.
 */
function LaterEvent({ event }: { event: HomeEvent }) {
	const start = dateParts(event.start)
	const place = shortLocation(event.location)
	return (
		<li id={upId(event.id)} className="up-later-row">
			<time
				dateTime={event.start}
				className="up-day-label tabular-nums"
			>
				{start.weekday.toLowerCase()} {start.day}{" "}
				{start.month.toLowerCase()}
			</time>
			<a
				href={event.url}
				target="_blank"
				rel="noopener noreferrer"
				className="up-later-link"
			>
				<span className="up-name">
					{event.title}
					<span className="sr-only">
						{" "}
						(societies calendar, opens in a new tab)
					</span>
				</span>
				<span className="up-meta block tabular-nums">
					{start.time}
					{place ? ` · ${place}` : ""}
				</span>
			</a>
		</li>
	)
}

/**
 * The prompt coming back one row under the last output: the window's height
 * under it is the terminal's unfilled scrollback. It takes no input, so its
 * cursor never blinks: solid while the window has focus, hollow otherwise.
 */
function UpBack() {
	const { focused } = useWindowState()
	return (
		<div className="up-back" aria-hidden>
			<Prompt cwd="~/events" className="up-prompt">
				<Cursor hollow={!focused} />
			</Prompt>
		</div>
	)
}

/**
 * A link to a past event's line in the archive: the archive window takes
 * focus with the line open (the year it is in, no search).
 */
function ArchiveLink({
	id,
	year,
	className,
	children,
	...rest
}: {
	id: number
	year: number
	className?: string
	children: ReactNode
	"aria-label"?: string
	"data-today"?: true
	"data-event"?: string
}) {
	return (
		<Link
			to="/events/"
			search={
				KNOWN_YEARS.has(year) ? { year } : { year: "all" }
			}
			hash={rowId(id)}
			onClick={() => openRow(rowId(id))}
			className={className}
			{...rest}
		>
			{children}
		</Link>
	)
}

// --- cal -----------------------------------------------------------------------------

/** A date on the Irish calendar. */
type Day = { y: number; m: number; d: number }

const irishDay = new Intl.DateTimeFormat("en-GB", {
	timeZone: "Europe/Dublin",
	year: "numeric",
	month: "numeric",
	day: "numeric",
})

function dayOf(instant: number | string): Day {
	const out: Record<string, number> = {}
	for (const part of irishDay.formatToParts(
		new Date(instant),
	)) {
		out[part.type] = Number(part.value)
	}
	return { y: out.year, m: out.month, d: out.day }
}

const keyOf = ({ y, m, d }: Day) => `${y}-${m}-${d}`

const MONTHS = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
]
/** "Nov" (as `dateParts` cuts it) to "November". */
const monthName = (short: string) =>
	MONTHS.find((month) => month.startsWith(short)) ?? short
const WEEKDAYS: Array<[string, string]> = [
	["Mo", "Monday"],
	["Tu", "Tuesday"],
	["We", "Wednesday"],
	["Th", "Thursday"],
	["Fr", "Friday"],
	["Sa", "Saturday"],
	["Su", "Sunday"],
]

/**
 * A month as `cal -m` prints it: the title centred over the 20 columns (an
 * odd space goes on the left, as util-linux does: `odd`, events.css), Mo–Su,
 * and always six week lines, blank where the month has ended.
 */
function monthGrid(y: number, m: number) {
	const title = `${MONTHS[m - 1]} ${y}`
	const offset =
		(new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7
	const length = new Date(Date.UTC(y, m, 0)).getUTCDate()
	const weeks = Array.from({ length: 6 }, (_, w) =>
		Array.from({ length: 7 }, (_, c) => {
			const d = w * 7 + c - offset + 1
			return d >= 1 && d <= length ? d : null
		}),
	)
	return { title, odd: title.length % 2 === 1, weeks }
}

const noSubscription = () => () => {}
/** To the minute, so the snapshot is the same value between renders. */
const clockNow = () =>
	Math.floor(Date.now() / 60_000) * 60_000
const builtNow = () => Date.parse(__HOME_EVENTS__.builtAt)

/**
 * The visitor's clock. Only the prerendered page and its hydration use the
 * build's time (so the markup matches); a workspace opened afterwards
 * starts from the real day and never shows the build's.
 */
function useNow() {
	return useSyncExternalStore(
		noSubscription,
		clockNow,
		builtNow,
	)
}

type Marked = {
	id: number
	title: string
	start: string
	end: string
	url: string
}

/**
 * `cal -m`: this month in Irish time, as `cal` prints it, today in reverse
 * video, the days something was or is on in the accent, each a link to it: a
 * past one opens its line in the archive, one still to come its entry above.
 * When the next event falls next month, that month too (`cal -m -n 2`), side
 * by side where the window is wide enough for both.
 *
 * The days come from the archive once it is read, from the build's few
 * recent and upcoming events before that (so the prerendered page has them).
 */
function Cal({
	listed: shown,
}: {
	listed: Array<HomeEvent>
}) {
	const now = useNow()
	const { events } = useEvents("all")
	const today = dayOf(now)

	const byDay = useMemo(() => {
		const map = new Map<string, Array<Marked>>()
		const source: Array<Marked> = events.length
			? events.map((event) => ({
					id: event.EventDetailsID,
					title: event.Title,
					start: event.StartDatetime,
					end: event.EndDatetime,
					url: event.EventURL,
				}))
			: [
					...__HOME_EVENTS__.recent,
					...__HOME_EVENTS__.upcoming,
				]
		for (const event of source) {
			const key = keyOf(dayOf(event.start))
			const list = map.get(key) ?? []
			if (!list.some((other) => other.id === event.id)) {
				list.push(event)
			}
			map.set(key, list)
		}
		return map
	}, [events])

	const listed = new Set(shown.map((event) => event.id))
	const thisMonth = today.y * 12 + today.m - 1
	const next = shown[0] ? dayOf(shown[0].start) : null
	const span =
		next && next.y * 12 + next.m - 1 === thisMonth + 1
			? 2
			: 1
	const months = Array.from(
		{ length: span },
		(_, shift) => ({
			y: Math.floor((thisMonth + shift) / 12),
			m: ((thisMonth + shift) % 12) + 1,
		}),
	)

	return (
		<div className="up-cal">
			<div>
				<Prompt cwd="~/events" className="up-prompt">
					cal -m{span > 1 && " -n 2"}
				</Prompt>
			</div>
			<div className="cal">
				{months.map(({ y, m }) => {
					const { title, odd, weeks } = monthGrid(y, m)
					return (
						<table key={`${y}-${m}`} className="cal-month">
							<caption data-odd={odd || undefined}>
								{title}
							</caption>
							<thead>
								<tr>
									{WEEKDAYS.map(([short, long]) => (
										<th key={short} scope="col" abbr={long}>
											{short}
										</th>
									))}
								</tr>
							</thead>
							<tbody>
								{weeks.map((week, w) => (
									// biome-ignore lint/suspicious/noArrayIndexKey: a month's six week lines, fixed.
									<tr key={w}>
										{week.map((d, c) => {
											const key = d
												? keyOf({ y, m, d })
												: ""
											const isToday =
												d !== null && key === keyOf(today)
											return (
												<td
													// biome-ignore lint/suspicious/noArrayIndexKey: a week's seven days, fixed.
													key={c}
													aria-current={
														isToday ? "date" : undefined
													}
												>
													{d === null ? (
														<span
															className="cal-day"
															aria-hidden
														>
															{"  "}
														</span>
													) : (
														<CalDay
															day={{ y, m, d }}
															weekday={WEEKDAYS[c][1]}
															today={isToday}
															marks={byDay.get(key)}
															now={now}
															listed={listed}
														/>
													)}
												</td>
											)
										})}
									</tr>
								))}
							</tbody>
						</table>
					)
				})}
			</div>
		</div>
	)
}

/** Opens an archive line if it is on screen (a link to it was followed). */
function openRow(id: string) {
	const row = document.getElementById(id)
	if (row instanceof HTMLDetailsElement) row.open = true
}

function CalDay({
	day,
	weekday,
	today,
	marks,
	now,
	listed,
}: {
	day: Day
	weekday: string
	today: boolean
	marks: Array<Marked> | undefined
	now: number
	listed: Set<number>
}) {
	const cell = day.d < 10 ? ` ${day.d}` : String(day.d)
	if (!marks?.length) {
		return (
			<span
				className="cal-day"
				data-today={today || undefined}
			>
				{cell}
			</span>
		)
	}
	const first = marks[0]
	const label = `${weekday} ${day.d} ${MONTHS[day.m - 1]}: ${marks
		.map((mark) => mark.title)
		.join(", ")}`
	const props = {
		className: "cal-day",
		"data-today": today || undefined,
		"data-event": "",
		"aria-label": label,
	} as const
	// Still to come and in Up next: its entry, in this window.
	if (
		Date.parse(first.end) >= now &&
		listed.has(first.id)
	) {
		return (
			<a href={`#${upId(first.id)}`} {...props}>
				{cell}
			</a>
		)
	}
	// Over: its line in the archive, opened.
	if (Date.parse(first.end) < now) {
		return (
			<ArchiveLink
				id={first.id}
				year={Number(dateParts(first.start).year)}
				{...props}
			>
				{cell}
			</ArchiveLink>
		)
	}
	// Scheduled further ahead than Up next lists: its page.
	return (
		<a
			href={first.url}
			target="_blank"
			rel="noopener noreferrer"
			{...props}
			aria-label={`${label} (societies calendar, opens in a new tab)`}
		>
			{cell}
		</a>
	)
}

// --- the archive ---------------------------------------------------------------------

/** A past event with everything the log needs worked out once. */
type Row = {
	event: EventType
	date: DateParts
	/** The title, lower-cased and without punctuation, to spot repeats. */
	kind: string
	haystack: string
}

/** Weekly fixtures: a title seen this often in the list is routine. */
const ROUTINE = 3

/**
 * A prerendered page has no search params (it is one static file), so the
 * first render, on the server and while hydrating, is always the default
 * view. This runs before that view is painted and, when the URL asks for
 * something else, hides the parts of it that depend on the URL until
 * hydration has rendered the real view. It adds a style sheet to <head>
 * rather than touching an element React hydrates (React skips unknown
 * nodes in <head>, but not unknown attributes).
 *
 * A filter in the address is about the archive, so such an address names
 * the archive's window too (`#archive`, unless it names something already):
 * the desktop comes up with the archive focused, as it does for
 * `/events/#archive`.
 */
const DEEP_LINK_STYLE = "events-deep-link"
const DEEP_LINK_GUARD = `(function(){var p=new URLSearchParams(location.search);if(!p.get("year")&&!p.get("q"))return;if(!location.hash)location.replace("#archive");var s=document.createElement("style");s.id="${DEEP_LINK_STYLE}";s.textContent=".archive-echo,.year-count,.year-fill{visibility:hidden!important}.year[data-on]{color:var(--muted-foreground)!important}.year[data-on] .year-label{font-weight:inherit!important}.archive-grep input::placeholder{color:transparent!important}";document.head.appendChild(s)})()`

/** The address's hash, as the router last rendered it, without the `#`. */
function useRouterHash() {
	return useRouterState({
		select: (state) =>
			state.location.hash.replace(/^#/, ""),
	})
}

/**
 * Everything we've run, as a log: one line per event, a year at a time. The
 * year rail doubles as a chart of how busy each year was, or, during a
 * search, of where the matches fall.
 */
function Archive() {
	const hydrating = useIsHydrating()
	const { search: live, navigate } =
		useRouteSearch<EventsSearch>(Route)
	const search: EventsSearch = hydrating ? {} : live
	const q = search.q ?? ""
	const { events, isLoading, isError, retry } =
		useEvents("all")
	const { focused } = useWindowState()
	const desktop = useDesktop()
	const hash = useRouterHash()

	useEffect(() => {
		if (!hydrating)
			document.getElementById(DEEP_LINK_STYLE)?.remove()
	}, [hydrating])

	// Arriving from another page with a filter but no window named (home's
	// year bars, its `ctf`) means the archive, as the page load's guard has
	// it: once the desktop has placed the workspace, focus moves there.
	// biome-ignore lint/correctness/useExhaustiveDependencies: once, on arrival.
	useEffect(() => {
		if (hydrating || location.hash) return
		if (live.year === undefined && !live.q) return
		const frame = requestAnimationFrame(() =>
			desktop.focus("archive"),
		)
		return () => cancelAnimationFrame(frame)
	}, [])

	const rows = useMemo(
		() =>
			splitEvents(events).past.map(
				(event): Row => ({
					event,
					date: dateParts(event.StartDatetime),
					kind: event.Title.toLowerCase()
						.replace(/[^a-z0-9]+/g, " ")
						.trim(),
					haystack: [
						event.Title,
						event.Location,
						event.DatetimeFormatted,
						event.Description,
					]
						.join("\n")
						.toLowerCase(),
				}),
			),
		[events],
	)

	const query = q.trim().toLowerCase()
	// A search looks through every year unless one is picked; without a
	// search the log opens on the latest year.
	const selected =
		search.year === undefined
			? query
				? "all"
				: LATEST_YEAR
			: String(search.year)

	// Matches of the search in every year: the rail charts these.
	const found = useMemo(
		() =>
			query
				? rows.filter((row) => row.haystack.includes(query))
				: rows,
		[rows, query],
	)
	const perYear = useMemo(() => {
		const counts = new Map<string, number>()
		for (const row of found) {
			counts.set(
				row.date.year,
				(counts.get(row.date.year) ?? 0) + 1,
			)
		}
		return counts
	}, [found])
	const matches = useMemo(
		() =>
			selected === "all"
				? found
				: found.filter((row) => row.date.year === selected),
		[found, selected],
	)
	const routine = useMemo(() => {
		const seen = new Map<string, number>()
		for (const row of matches) {
			seen.set(row.kind, (seen.get(row.kind) ?? 0) + 1)
		}
		return seen
	}, [matches])

	// Render the log a page at a time as the reader scrolls. The count resets
	// whenever the filter changes (the key no longer matches). A line the
	// address names is always rendered.
	const listKey = `${selected}:${query}`
	const named = hash.startsWith("e-")
		? matches.findIndex(
				(row) => rowId(row.event.EventDetailsID) === hash,
			)
		: -1
	const [page, setPage] = useState({
		key: listKey,
		count: PAGE_SIZE,
	})
	const visibleCount = Math.max(
		page.key === listKey ? page.count : PAGE_SIZE,
		Math.ceil((named + 1) / PAGE_SIZE) * PAGE_SIZE,
	)
	const visible = matches.slice(0, visibleCount)

	// A link to a line (the cal's days) opens it, and brings it into view
	// once it is there: after a navigation, or on a page load once the
	// archive has been read.
	const loaded = !isLoading && !isError
	const placedFor = useRef("")
	// biome-ignore lint/correctness/useExhaustiveDependencies: follows the hash once per line it names.
	useEffect(() => {
		// Leaving a line lets the same line be placed again (history back).
		if (!hash.startsWith("e-")) placedFor.current = ""
		if (
			!loaded ||
			named === -1 ||
			placedFor.current === hash
		)
			return
		placedFor.current = hash
		const row = document.getElementById(hash)
		if (!(row instanceof HTMLDetailsElement)) return
		row.open = true
		const win = row.closest<HTMLElement>(
			"[data-strip-window]",
		)
		if (!win) return
		// After the commit: the engine renders the focus synchronously.
		requestAnimationFrame(() => {
			if (desktop.focusedId !== "archive") {
				desktop.focus("archive", { instant: true })
			}
			// The line before it stays in view, whole, as context.
			const above =
				row.parentElement?.previousElementSibling ?? row
			win.scrollTo({
				top:
					above.getBoundingClientRect().top -
					win.getBoundingClientRect().top +
					win.scrollTop -
					16,
			})
		})
	}, [loaded, named, hash])

	// The archive's command at its prompt: true to the filter.
	const command =
		[
			selected !== "all"
				? `grep ^${selected} archive.log`
				: "",
			query
				? selected !== "all"
					? ` | grep -i "${q.trim()}"`
					: `grep -i "${q.trim()}" archive.log`
				: "",
		].join("") || "cat archive.log"

	const setSearch = (
		next: EventsSearch,
		{ replace = false } = {},
	) => {
		// The window stays focused and the address keeps naming it; a line
		// the new filter may hide gives way to the window itself.
		const kept = location.hash.replace(/^#/, "")
		navigate({
			search: (prev) => ({ ...prev, ...next }),
			hash:
				kept && !kept.startsWith("e-") ? kept : "archive",
			replace,
			resetScroll: false,
		})
	}

	const status = isError ? (
		<>
			<span aria-hidden>–</span>
			<span className="sr-only">couldn't read events</span>
		</>
	) : isLoading ? (
		<>
			<span aria-hidden>…</span>
			<span className="sr-only">loading events</span>
		</>
	) : (
		`${matches.length} found`
	)

	// A control that goes away when used hands focus on: the empty state's
	// buttons and Try again to the search, the pager to the first line it
	// added (once that line is there).
	const focusGrep = () =>
		requestAnimationFrame(() =>
			document.getElementById(GREP_ID)?.focus(),
		)
	const listRef = useRef<HTMLOListElement>(null)
	const focusLine = useRef<number | null>(null)
	useEffect(() => {
		const at = focusLine.current
		if (at === null || visible.length <= at) return
		focusLine.current = null
		const line = listRef.current?.children[at]
		const summary =
			line?.querySelector<HTMLElement>("summary")
		if (!line || !summary) return
		summary.focus()
	})

	return (
		<>
			{hydrating && (
				<script
					// biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string, no user input.
					dangerouslySetInnerHTML={{
						__html: DEEP_LINK_GUARD,
					}}
				/>
			)}
			<Prompt
				cwd="~/events"
				className="window-prompt archive-prompt"
			>
				<span className="archive-echo">{command}</span>
			</Prompt>
			<div className="archive-out">
				<h2 className="archive-h2">
					<Hashes />
					Archive
				</h2>

				<Grep
					value={q}
					status={status}
					onCommit={(value, { replace }) =>
						setSearch(
							{ q: value || undefined },
							{ replace },
						)
					}
				/>

				<YearRail
					selected={selected}
					counts={loaded ? perYear : null}
					all={loaded ? found.length : PAST_TOTAL}
					query={query}
					onPick={(year, replace) =>
						setSearch(
							{
								year: year === "all" ? "all" : Number(year),
							},
							{ replace },
						)
					}
				/>

				{isError ? (
					<p className="archive-note">
						<span className="text-foreground">
							ls: cannot read events.json
						</span>{" "}
						(no connection?).{" "}
						<button
							type="button"
							onClick={() => {
								retry()
								focusGrep()
							}}
							className="link archive-retry cursor-pointer"
						>
							Try again
						</button>{" "}
						or{" "}
						<Out href={SOCS_CALENDAR_URL}>
							open the societies calendar
						</Out>
					</p>
				) : isLoading ? (
					<>
						<p className="archive-loading archive-note">
							reading events.json…
						</p>
						<noscript>
							<p className="archive-note">
								The archive is read by JavaScript, which is
								off. Every event is also listed on{" "}
								<a
									href={SOCS_CALENDAR_URL}
									className="link"
									rel="noopener noreferrer"
								>
									the societies calendar
								</a>
								.
							</p>
						</noscript>
					</>
				) : matches.length === 0 ? (
					<p
						key={listKey}
						className="archive-empty archive-note"
					>
						{query ? (
							<>
								Nothing matches{" "}
								<span className="text-foreground">
									“{q.trim()}”
								</span>
								{selected !== "all" && <> in {selected}</>}.{" "}
							</>
						) : (
							<>No events in {selected}. </>
						)}
						{selected !== "all" ? (
							<button
								type="button"
								className="link cursor-pointer"
								onClick={() => {
									setSearch({ year: "all" })
									focusGrep()
								}}
							>
								{query
									? "Search every year"
									: "Show every year"}
							</button>
						) : (
							<button
								type="button"
								className="link cursor-pointer"
								onClick={() => {
									setSearch({
										q: undefined,
										year: undefined,
									})
									focusGrep()
								}}
							>
								Clear the search
							</button>
						)}
					</p>
				) : (
					<ol
						key={listKey}
						ref={listRef}
						className="log list-none"
					>
						{visible.map((row, index) => {
							const prev = visible[index - 1]
							return (
								<li
									key={`${row.event.EventID}-${row.event.EventDetailsID}`}
								>
									{(!prev ||
										prev.date.year !== row.date.year ||
										prev.date.month !== row.date.month) && (
										<h3 className="log-month">
											{monthName(row.date.month)}{" "}
											<span className="log-month-year tabular-nums">
												{row.date.year}
											</span>
										</h3>
									)}
									<LogRow
										row={row}
										routine={
											(routine.get(row.kind) ?? 0) >=
											ROUTINE
										}
									/>
								</li>
							)
						})}
					</ol>
				)}
				{loaded && matches.length > visibleCount && (
					<LoadMore
						key={`${listKey}:${visibleCount}`}
						shown={visibleCount}
						total={matches.length}
						className="archive-more"
						onLoad={(focused) => {
							if (focused) focusLine.current = visibleCount
							setPage({
								key: listKey,
								count: visibleCount + PAGE_SIZE,
							})
						}}
					/>
				)}
				{(isError ||
					(loaded && matches.length <= visibleCount)) && (
					<PromptBack
						key={`back:${listKey}`}
						focused={focused}
					/>
				)}
			</div>
		</>
	)
}

/**
 * The prompt coming back once the listing is out, straight under it: the
 * rest of the window is the terminal's empty scrollback. Its cursor is solid
 * while the window has focus, hollow otherwise (as kitty and foot draw an
 * unfocused terminal), and never blinks: this prompt takes no input.
 */
function PromptBack({ focused }: { focused: boolean }) {
	return (
		<div className="archive-back" aria-hidden>
			<Prompt cwd="~/events" className="archive-back-line">
				<Cursor hollow={!focused} />
			</Prompt>
		</div>
	)
}

/**
 * The year rail: one radio per year plus `all`, each drawn as a bar of that
 * year's events, or during a search of its matches (scaled to the busiest
 * year for the search, with every count printed). Arrow keys move between
 * years like any radio group; that replaces the history entry rather than
 * adding one per press.
 */
function YearRail({
	selected,
	counts,
	all,
	query,
	onPick,
}: {
	selected: string
	/** Matches per year once the archive has loaded, else null. */
	counts: Map<string, number> | null
	all: number
	query: string
	onPick: (year: string, replace: boolean) => void
}) {
	const scrollerRef = useRef<HTMLDivElement>(null)
	const byKeys = useRef(false)
	const placed = useRef(false)
	const selectedRef = useRef(selected)
	selectedRef.current = selected
	const searching = query !== ""
	// A search's bars wait for the archive: the build's totals would chart
	// the wrong thing.
	const plotted = !searching || counts !== null
	const scale = searching
		? Math.max(1, ...(counts?.values() ?? []))
		: BUSIEST

	/**
	 * On a narrow screen the rail is one row that scrolls: keep the selected
	 * year in view (once the rail has a width: a window not spawned yet has
	 * none), and fade the edge that has more beyond it.
	 */
	const center = (smooth: boolean) => {
		const scroller = scrollerRef.current
		const on = scroller?.querySelector<HTMLElement>(
			`[data-year="${selectedRef.current}"]`,
		)
		if (
			!scroller ||
			!on ||
			scroller.clientWidth === 0 ||
			scroller.scrollWidth <= scroller.clientWidth
		)
			return
		const box = scroller.getBoundingClientRect()
		const at = on.getBoundingClientRect()
		scroller.scrollBy({
			left:
				at.left + at.width / 2 - (box.left + box.width / 2),
			behavior:
				smooth && !prefersReducedMotion()
					? "smooth"
					: "auto",
		})
		placed.current = true
	}

	// biome-ignore lint/correctness/useExhaustiveDependencies: center reads refs only.
	useEffect(() => {
		const scroller = scrollerRef.current
		if (!scroller) return
		// Which edges have more beyond them, read from where the first and
		// last years sit: the sign of scrollLeft in a right-to-left
		// `row-reverse` scroller differs between engines (Chromium counts it
		// from the left).
		const mark = () => {
			const first = scroller.firstElementChild
			const last = scroller.lastElementChild
			if (!first || !last) return
			const box = scroller.getBoundingClientRect()
			scroller.toggleAttribute(
				"data-more-start",
				first.getBoundingClientRect().left < box.left - 1,
			)
			scroller.toggleAttribute(
				"data-more-end",
				last.getBoundingClientRect().right > box.right + 1,
			)
			scroller.dataset.measured = ""
		}
		mark()
		scroller.addEventListener("scroll", mark, {
			passive: true,
		})
		const observer = new ResizeObserver(() => {
			if (!placed.current) center(false)
			mark()
		})
		observer.observe(scroller)
		return () => {
			scroller.removeEventListener("scroll", mark)
			observer.disconnect()
		}
	}, [])

	// biome-ignore lint/correctness/useExhaustiveDependencies: center reads refs only.
	useEffect(() => {
		center(placed.current)
	}, [selected])

	const pick = (year: string) => {
		onPick(year, byKeys.current)
		byKeys.current = false
	}

	const control = (year: string, count: number) => {
		const on = selected === year
		const isAll = year === "all"
		return (
			<label
				key={year}
				data-year={year}
				data-on={on || undefined}
				data-hit={(searching && count > 0) || undefined}
				className="year"
				style={{ "--m": count / scale } as CSSProperties}
			>
				<input
					type="radio"
					name="archive-year"
					value={year}
					checked={on}
					onChange={() => pick(year)}
					className="sr-only"
				/>
				<span className="year-plot" aria-hidden>
					{!isAll && plotted && count > 0 && (
						<span className="year-fill" />
					)}
					{plotted && (
						<span className="year-count tabular-nums">
							{count}
						</span>
					)}
				</span>
				<span className="year-label tabular-nums">
					{year}
				</span>
				<span className="sr-only">
					, {count} {searching ? "matching " : ""}
					{count === 1 ? "event" : "events"}
				</span>
			</label>
		)
	}

	return (
		<fieldset
			className="year-rail"
			onKeyDown={(event) => {
				if (event.key.startsWith("Arrow"))
					byKeys.current = true
			}}
		>
			<legend className="sr-only">
				Show events from the year
			</legend>
			<div
				ref={scrollerRef}
				className="year-scroll"
				data-searching={searching || undefined}
				data-all={selected === "all" || undefined}
			>
				{YEARS.map(([year, total]) =>
					control(
						year,
						counts ? (counts.get(year) ?? 0) : total,
					),
				)}
				{control("all", all)}
			</div>
		</fieldset>
	)
}

/**
 * `grep -i`: the search box. What is typed settles into the URL after a
 * pause (one history entry per search, not per keystroke), and the log, the
 * prompt and the count all follow the URL, so they always agree.
 */
function Grep({
	value,
	status,
	onCommit,
}: {
	value: string
	status: ReactNode
	onCommit: (
		value: string,
		how: { replace: boolean },
	) => void
}) {
	const [text, setText] = useState(value)
	const committed = useRef(value)
	const inputRef = useRef<HTMLInputElement>(null)
	const tryRef = useRef<HTMLParagraphElement>(null)

	// On a phone the searches to try scroll sideways: which edges have more
	// beyond them, for the fade (events.css).
	useEffect(() => {
		const row = tryRef.current
		if (!row) return
		const mark = () => {
			const max = row.scrollWidth - row.clientWidth
			row.toggleAttribute(
				"data-more-start",
				row.scrollLeft > 1,
			)
			row.toggleAttribute(
				"data-more-end",
				row.scrollLeft < max - 1,
			)
		}
		mark()
		row.addEventListener("scroll", mark, { passive: true })
		const observer = new ResizeObserver(mark)
		observer.observe(row)
		return () => {
			row.removeEventListener("scroll", mark)
			observer.disconnect()
		}
	}, [])

	// The URL changed from outside (back/forward, a suggestion, a reset).
	useEffect(() => {
		if (value !== committed.current) {
			committed.current = value
			setText(value)
		}
	}, [value])

	const commit = (next: string, click = false) => {
		// A search that refines one already in the URL replaces it.
		const replace = committed.current !== "" && next !== ""
		committed.current = next
		onCommit(next, { replace: replace && !click })
	}

	// Typing settles into the URL after a short pause.
	// biome-ignore lint/correctness/useExhaustiveDependencies: commit is recreated every render.
	useEffect(() => {
		if (text === committed.current) return
		const timer = setTimeout(() => commit(text), 220)
		return () => clearTimeout(timer)
	}, [text])

	const now = (next: string, click = false) => {
		setText(next)
		commit(next, click)
	}
	const active = value.trim().toLowerCase()

	return (
		<div className="archive-grep">
			<div className="grep-line">
				<svg
					className="grep-icon"
					viewBox="0 0 20 20"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					aria-hidden="true"
				>
					<circle cx="8.5" cy="8.5" r="5.5" />
					<path d="m13 13 4.5 4.5" />
				</svg>
				<input
					ref={inputRef}
					id={GREP_ID}
					name="q"
					type="search"
					enterKeyHint="search"
					aria-label="Search the archive"
					value={text}
					onChange={(event) => setText(event.target.value)}
					onKeyDown={(event) => {
						if (event.key === "Escape" && text) {
							event.preventDefault()
							now("")
						}
						if (event.key === "Enter" && text !== value) {
							now(text)
						}
					}}
					placeholder="Search events"
					autoComplete="off"
					spellCheck={false}
					className="grep-input"
				/>
				{text && (
					<button
						type="button"
						aria-label="Clear the search"
						onClick={() => {
							now("", true)
							inputRef.current?.focus()
						}}
						className="grep-clear"
					>
						×
					</button>
				)}
				<p
					role="status"
					className="grep-status tabular-nums"
				>
					{status}
				</p>
			</div>
			<p ref={tryRef} className="grep-try">
				<span className="grep-try-label" aria-hidden>
					try
				</span>
				{SUGGESTIONS.map((term) => {
					const on = active === term
					return (
						<button
							key={term}
							type="button"
							aria-pressed={on}
							aria-label={`Search for ${term}`}
							onClick={() => now(on ? "" : term, true)}
							className="grep-try-term"
						>
							{term}
						</button>
					)
				})}
			</p>
		</div>
	)
}

/**
 * One past event: a line that opens to show the rest. What it opens to is
 * built only once it has opened (a line never opened is its summary alone), so a long
 * listing (`all`, 300 lines) costs a line per event. A click opens it in the
 * same commit as its body; a link that opens it from outside (`openRow`, a
 * deep link) is caught by `toggle`.
 */
function LogRow({
	row,
	routine,
}: {
	row: Row
	routine: boolean
}) {
	const { event, date } = row
	const place = shortLocation(event.Location)
	const [open, setOpen] = useState(false)
	// Once opened, the body stays (hidden while closed), so closing slides
	// it shut as opening slid it open (styles.css), instead of a snap.
	const [built, setBuilt] = useState(false)
	if (open && !built) setBuilt(true)
	return (
		<details
			id={rowId(event.EventDetailsID)}
			className="log-row"
			data-routine={routine || undefined}
			open={open}
			onToggle={(toggle) =>
				setOpen(toggle.currentTarget.open)
			}
		>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: a summary is the details' own button; the click opens it in one commit with its body. */}
			<summary
				className="log-line"
				onClick={(click) => {
					click.preventDefault()
					setOpen(!open)
				}}
			>
				<time
					dateTime={event.StartDatetime}
					className="log-date"
				>
					<span className="sr-only">
						{event.DatetimeFormatted}
					</span>
					<span aria-hidden className="tabular-nums">
						{date.weekday} {date.day}
					</span>
				</time>
				<span className="log-time tabular-nums" aria-hidden>
					{date.time}
				</span>
				<span className="log-title">{event.Title}</span>
				<span className="log-place">{place}</span>
				<span className="log-mark" aria-hidden />
			</summary>
			{built && <LogBody event={event} />}
		</details>
	)
}

/** An opened line: when and where in full, what it was, its page. */
function LogBody({ event }: { event: EventType }) {
	return (
		<div className="log-body">
			<dl className="kv">
				<dt>when</dt>
				<dd className="text-muted-foreground">
					{event.DatetimeFormatted}
				</dd>
				{event.Location && (
					<>
						<dt>where</dt>
						<dd className="text-muted-foreground [overflow-wrap:anywhere]">
							{placeOf(event.Location)}
						</dd>
					</>
				)}
			</dl>
			{event.Description.trim() && (
				<Description text={event.Description} />
			)}
			<p className="log-link">
				<Out href={event.EventURL} className="log-out">
					Event page on the societies site
				</Out>
			</p>
		</div>
	)
}

type Block =
	| { kind: "p"; lines: Array<string> }
	| { kind: "ul"; items: Array<string> }

const BULLET = /^\s*(?:[•·▪◦‣]|[-*](?=\s))\s*/
/** A `Key: value` line (`Date: …`, `Time: …`) always starts a new line. */
const LABELLED = /^[A-Z][\w ]{0,20}:\s/

/**
 * The calendar's descriptions as typed into it: paragraphs split on blank
 * lines, bullet lines (•, - or *) gathered into lists. Older descriptions
 * were hard-wrapped at about 70 columns, so a line that runs on into the next
 * (no closing punctuation, and long or followed by a lower-case word) is
 * joined to it; other line breaks are kept.
 */
function blocks(text: string): Array<Block> {
	const out: Array<Block> = []
	for (const para of text.trim().split(/\n\s*\n/)) {
		let lines: Array<string> = []
		let items: Array<string> = []
		// The previous line as typed, before any joining.
		let last = ""
		const flush = () => {
			if (lines.length) out.push({ kind: "p", lines })
			if (items.length) out.push({ kind: "ul", items })
			lines = []
			items = []
		}
		for (const raw of para.split("\n")) {
			const line = raw.trim()
			if (!line) continue
			if (BULLET.test(raw)) {
				if (lines.length) flush()
				items.push(line.replace(BULLET, ""))
				continue
			}
			if (items.length) flush()
			const prev = lines[lines.length - 1]
			if (
				prev !== undefined &&
				!/[.!?:)]$/.test(prev) &&
				!LABELLED.test(line) &&
				(last.length >= 60 || /^[a-z]/.test(line))
			) {
				lines[lines.length - 1] = `${prev} ${line}`
			} else {
				lines.push(line)
			}
			last = line
		}
		flush()
	}
	return out
}

/** A web address in a description. */
const URL_RE = /(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]])/

/** A line of a description with its web addresses as links. */
function Linked({ text }: { text: string }) {
	const parts = text.split(URL_RE)
	if (parts.length === 1) return text
	return parts.map((part, index) =>
		index % 2 === 1 ? (
			<a
				// biome-ignore lint/suspicious/noArrayIndexKey: static text.
				key={index}
				href={part}
				target="_blank"
				rel="noopener noreferrer"
				className="link [overflow-wrap:anywhere]"
			>
				{part}
				<span className="sr-only">
					{" "}
					(opens in a new tab)
				</span>
			</a>
		) : (
			part
		),
	)
}

/** An address without a part said twice in a row ("Dublin, Dublin, …"). */
const placeOf = (location: string) =>
	location
		.split(",")
		.map((part) => part.trim())
		.filter((part, i, all) => part && part !== all[i - 1])
		.join(", ")

function Description({ text }: { text: string }) {
	return (
		<div className="log-text">
			{blocks(text).map((block, index) =>
				block.kind === "p" ? (
					// biome-ignore lint/suspicious/noArrayIndexKey: static text, never reordered.
					<p key={index}>
						{block.lines.map((line, at) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: static text.
							<span key={at}>
								{at > 0 && <br />}
								<Linked text={line} />
							</span>
						))}
					</p>
				) : (
					// biome-ignore lint/suspicious/noArrayIndexKey: static text, never reordered.
					<ul key={index}>
						{block.items.map((item, at) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: static text.
							<li key={at}>
								<Linked text={item} />
							</li>
						))}
					</ul>
				),
			)}
		</div>
	)
}

import {
	type ReactNode,
	type SyntheticEvent,
	useEffect,
	useState,
} from "react"
import { eventDate } from "#/components/events/event-date"
import { useEvents } from "#/hooks/useEvents"
import { cn } from "#/lib/utils"
import type { EventType } from "#/services/events"

type ArchiveYear = (typeof __EVENT_ARCHIVE__.years)[number]
type ArchiveTitle = ArchiveYear["titles"][number]
type EventLike = (typeof __EVENT_ARCHIVE__.upcoming)[number]

/** Years shown before "Show all": enough to read as a record, short on a phone. */
const OPEN_YEARS = 3

// Read the define once: Vite inlines the whole JSON at every reference.
const { years, upcoming } = __EVENT_ARCHIVE__
const recent = years.slice(0, OPEN_YEARS)
const older = years.slice(OPEN_YEARS)
// Titles are deduplicated per year at build time; count them across years too.
const distinct = new Set(
	years.flatMap((y) =>
		y.titles.map((t) => t.title.toLowerCase()),
	),
).size
const first = years.at(-1)?.titles[0]

const longDate = new Intl.DateTimeFormat("en-IE", {
	timeZone: "Europe/Dublin",
	weekday: "long",
	day: "numeric",
	month: "long",
	year: "numeric",
})
const monthYear = new Intl.DateTimeFormat("en-IE", {
	timeZone: "Europe/Dublin",
	month: "short",
	year: "numeric",
})

/**
 * The society's whole event log as one flowing wall of titles, newest year
 * first. The recent years are open; the rest sit behind a fade and a button.
 */
export default function ArchiveSection() {
	const [expanded, setExpanded] = useState(false)
	const [active, setActive] = useState<{
		item: ArchiveTitle
		year: number
	} | null>(null)

	// One delegated handler for hover and focus: the readout follows whichever
	// title was pointed at or tabbed to last.
	const point = (event: SyntheticEvent) => {
		const link = (
			event.target as HTMLElement
		).closest<HTMLElement>("a[data-year]")
		if (!link) return
		const year = years.find(
			(y) => y.year === Number(link.dataset.year),
		)
		const item = year?.titles[Number(link.dataset.index)]
		if (year && item) setActive({ item, year: year.year })
	}

	return (
		<section
			aria-labelledby="archive-heading"
			className="mx-auto w-full max-w-6xl border-border border-t px-4 py-16 md:px-8 md:py-24"
		>
			<h2
				id="archive-heading"
				className="heading-2 max-w-3xl text-foreground-light"
			>
				Everything we&rsquo;ve run since{" "}
				{__EVENT_STATS__.since}
			</h2>
			<p className="label mt-4 max-w-2xl text-muted-foreground">
				{__EVENT_STATS__.total} events
				{first
					? ` on the societies calendar since ${monthYear.format(new Date(first.date))}`
					: ""}
				, {distinct} different titles. ×N marks a title run
				more than once that year.
			</p>

			<NextLine />

			{/* biome-ignore lint/a11y/noStaticElementInteractions: delegates hover/focus from the links inside to the readout; it is not itself interactive. */}
			<div
				className="mt-10 font-display font-medium text-[clamp(1.25rem,2.4vw,2rem)] text-muted-foreground leading-[1.5] tracking-[-0.01em] [font-stretch:106%] md:mt-14"
				onMouseOver={point}
				onFocus={point}
			>
				<div>
					{recent.map((year) => (
						<Year key={year.year} year={year} />
					))}
				</div>
				{older.length > 0 && (
					<div
						id="archive-older"
						inert={!expanded}
						aria-hidden={!expanded}
						className={cn(
							"mt-6",
							!expanded &&
								"max-h-[7.5em] select-none overflow-hidden [mask-image:linear-gradient(to_bottom,black,transparent)]",
						)}
					>
						{older.map((year) => (
							<Year key={year.year} year={year} />
						))}
					</div>
				)}
			</div>

			{older.length > 0 && (
				<div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
					<button
						type="button"
						aria-expanded={expanded}
						aria-controls="archive-older"
						onClick={() => setExpanded((v) => !v)}
						className="inline-flex h-11 cursor-pointer items-center justify-center rounded-md border-2 border-border px-5 font-semibold text-foreground-light text-sm outline-none transition-colors duration-300 hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none max-sm:w-full"
					>
						{expanded
							? "Show fewer"
							: `Show all ${__EVENT_STATS__.total} events`}
					</button>
					{!expanded && (
						<span className="label text-muted-foreground">
							{older.at(-1)?.year}–{older[0].year}:{" "}
							{older.reduce((sum, y) => sum + y.total, 0)}{" "}
							more
						</span>
					)}
				</div>
			)}

			<p
				aria-live="polite"
				className="label mt-8 border-border border-t bg-background py-3 text-muted-foreground max-md:sr-only md:sticky md:bottom-0"
			>
				{active ? (
					<Readout {...active} />
				) : (
					"Point at a title for its date and place."
				)}
			</p>
		</section>
	)
}

function Year({ year }: { year: ArchiveYear }) {
	return (
		<div className="inline [&:not(:first-child)>h3]:ml-[0.75em]">
			<h3 className="mr-2 inline-block font-mono font-normal text-foreground text-xs tracking-normal [font-stretch:100%] [vertical-align:0.45em]">
				{year.year}
				<span className="text-muted-foreground">
					{" "}
					· {year.total}
				</span>
				<span className="sr-only"> events</span>
			</h3>
			<ul className="inline">
				{year.titles.map((item, i) => (
					<li key={item.url} className="inline">
						<a
							href={item.url}
							target="_blank"
							rel="noopener noreferrer"
							data-year={year.year}
							data-index={i}
							className="-mx-1 rounded-sm px-1 py-1.5 outline-none transition-colors duration-200 [box-decoration-break:clone] hover:text-foreground-light focus-visible:text-foreground-light focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
						>
							{item.title}
							{item.count > 1 && (
								<>
									<sup
										aria-hidden="true"
										className="ml-0.5 font-mono font-normal text-[0.45em] text-muted-foreground [font-stretch:100%]"
									>
										×{item.count}
									</sup>
									<span className="sr-only">
										{" "}
										(ran {item.count} times)
									</span>
								</>
							)}
						</a>
						{i < year.titles.length - 1 && (
							<span
								aria-hidden="true"
								className="px-[0.4em] text-border"
							>
								/
							</span>
						)}
					</li>
				))}
			</ul>{" "}
		</div>
	)
}

function Readout({
	item,
	year,
}: {
	item: ArchiveTitle
	year: number
}) {
	return (
		<>
			<span className="text-foreground-light">
				{item.title}
			</span>{" "}
			— {item.count > 1 ? "first on " : ""}
			{longDate.format(new Date(item.date))}
			{item.location ? `, ${item.location}` : ""}
			{item.count > 1
				? ` · ran ${item.count} times in ${year}`
				: ""}
		</>
	)
}

/**
 * The next event, or when the calendar is empty, the last one. Which applies
 * depends on the clock, so nothing is decided until after hydration: the
 * prerendered HTML and the first client render both show the same
 * placeholder (with the line's height reserved), then the client fills it in.
 * Upcoming events come from the build and from the upcoming snapshot fetched
 * after mount, merged by URL.
 */
function NextLine() {
	const { events } = useEvents("upcoming")
	const [now, setNow] = useState<number | null>(null)
	useEffect(() => {
		setNow(Date.now())
		const id = setInterval(() => setNow(Date.now()), 60_000)
		return () => clearInterval(id)
	}, [])

	let content: ReactNode = (
		<span className="text-muted-foreground">
			Checking the calendar…
		</span>
	)
	if (now !== null) {
		const byUrl = new Map<string, EventLike>()
		for (const e of [...upcoming, ...events])
			byUrl.set(e.EventURL, e)
		const next = [...byUrl.values()]
			.filter((e) => Date.parse(e.EndDatetime) > now)
			.sort(
				(a, b) =>
					Date.parse(a.StartDatetime) -
					Date.parse(b.StartDatetime),
			)[0]
		const last = __EVENT_STATS__.latest.find(
			(e) => Date.parse(e.StartDatetime) <= now,
		)
		if (next) {
			const date = eventDate(next as EventType)
			const live = Date.parse(next.StartDatetime) <= now
			content = (
				<a
					href={next.EventURL}
					target="_blank"
					rel="noopener noreferrer"
					className="group -mx-1 inline-block rounded-sm px-1 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					<span className="label block text-accent">
						{live ? "On now" : "Next"}
					</span>
					<span className="heading-3 block text-accent transition-colors group-hover:text-border-accent motion-reduce:transition-none">
						{next.Title}
					</span>
					<span className="label block text-muted-foreground">
						{date.weekday} {date.day} {date.month}{" "}
						{date.year} · {date.time} · {next.Location}
					</span>
				</a>
			)
		} else if (last) {
			content = (
				<span className="text-muted-foreground">
					Nothing on the calendar right now. The last event
					was{" "}
					<a
						href={last.EventURL}
						target="_blank"
						rel="noopener noreferrer"
						className="-mx-0.5 inline-block rounded-sm px-0.5 py-2.5 text-accent outline-none transition-colors hover:text-border-accent focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
					>
						{last.Title}
					</a>
					, {longDate.format(new Date(last.StartDatetime))}.
				</span>
			)
		}
	}

	return (
		<div className="label mt-8 flex min-h-[4.75rem] items-center border-border border-y py-1 md:mt-10">
			<div>{content}</div>
		</div>
	)
}

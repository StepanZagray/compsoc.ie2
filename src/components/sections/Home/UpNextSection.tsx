import { Link } from "@tanstack/react-router"
import { ArrowUpRight } from "lucide-react"
import {
	type CSSProperties,
	useEffect,
	useRef,
	useState,
} from "react"
import { eventDate } from "#/components/events/event-date"
import { RollText } from "#/components/ui/roll-text"
import { useActiveSection } from "#/contexts/active-section"
import { useEvents } from "#/hooks/useEvents"
import { useWindowEnter } from "#/hooks/useWindowEnter"
import type { EventType } from "#/services/events"
import { SectionHead } from "./AboutSection"

const at = (i: number) => ({ "--i": i }) as CSSProperties

type EventLike = Pick<
	EventType,
	| "Title"
	| "StartDatetime"
	| "EndDatetime"
	| "Location"
	| "EventURL"
>

/**
 * What's on: the next event with a live countdown, like a launch page. When
 * nothing is scheduled (the calendar is often empty between terms) it shows
 * the most recent events from the build instead, so the section is never
 * blank. The upcoming snapshot is tiny (~1 KB), fetched after hydration.
 */
const UpNextSection = () => {
	const sectionRef = useRef<HTMLElement>(null)
	const { registerSection } = useActiveSection()
	useEffect(
		() => registerSection("upnext", sectionRef),
		[registerSection],
	)
	useWindowEnter(sectionRef, 0.12)

	const { events } = useEvents("upcoming")
	const [now, setNow] = useState<number | null>(null)
	useEffect(() => {
		setNow(Date.now())
		const id = setInterval(() => setNow(Date.now()), 1000)
		return () => clearInterval(id)
	}, [])

	const next =
		now === null
			? undefined
			: events
					.filter((e) => Date.parse(e.EndDatetime) > now)
					.sort(
						(a, b) =>
							Date.parse(a.StartDatetime) -
							Date.parse(b.StartDatetime),
					)[0]

	return (
		<section
			ref={sectionRef}
			className="reveal shell w-full pt-24 md:pt-40"
		>
			<SectionHead
				index="04"
				title={next ? "Up next" : "Lately"}
				command={next ? "at -l" : "tail -n 3 events.log"}
			/>
			{next && now !== null ? (
				<NextEvent event={next} now={now} />
			) : (
				<Recent />
			)}
		</section>
	)
}

function NextEvent({
	event,
	now,
}: {
	event: EventLike
	now: number
}) {
	const date = eventDate(event as EventType)
	const start = Date.parse(event.StartDatetime)
	const live = start <= now
	const left = Math.max(0, start - now)
	const units: Array<[number, string]> = [
		[Math.floor(left / 86_400_000), "days"],
		[Math.floor(left / 3_600_000) % 24, "hrs"],
		[Math.floor(left / 60_000) % 60, "min"],
		[Math.floor(left / 1000) % 60, "sec"],
	]
	return (
		<div className="mt-12 grid gap-10 md:mt-20 md:grid-cols-12 md:gap-6">
			<div className="md:col-span-3">
				<p className="label fade-up text-accent">
					{live ? "● Happening now" : "T-minus"}
				</p>
				{!live && (
					<dl className="fade-up mt-4 grid grid-cols-4 gap-3 md:grid-cols-2">
						{units.map(([value, unit]) => (
							<div
								key={unit}
								className="border-border border-t pt-2"
							>
								<dd className="display text-4xl text-foreground-light tabular-nums">
									{String(value).padStart(2, "0")}
								</dd>
								<dt className="label mt-1 text-muted-foreground">
									{unit}
								</dt>
							</div>
						))}
					</dl>
				)}
			</div>
			<div className="md:col-span-9">
				<h3 className="display text-[clamp(2.5rem,6vw,6rem)] text-foreground-light">
					<span className="line-mask rise">
						<span>{event.Title}</span>
					</span>
				</h3>
				<p
					className="label fade-up mt-6 text-muted-foreground"
					style={at(1)}
				>
					{date.weekday} {date.day} {date.month} {date.year}{" "}
					· {date.time} · {event.Location}
				</p>
				<div
					className="fade-up mt-8 flex flex-wrap gap-3"
					style={at(2)}
				>
					<a
						href={event.EventURL}
						target="_blank"
						rel="noopener noreferrer"
						className="group/roll inline-flex h-12 items-center gap-3 rounded-full bg-foreground-light pr-1.5 pl-5 font-medium text-background outline-none transition-colors duration-500 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
					>
						<RollText>Event details</RollText>
						<span className="flex size-9 items-center justify-center rounded-full bg-background text-foreground-light">
							<ArrowUpRight className="size-4 transition-transform duration-500 group-hover/roll:rotate-45" />
						</span>
					</a>
					<Link
						to="/events/"
						search={{ tab: "upcoming", q: "" }}
						className="group/roll inline-flex h-12 items-center rounded-full border border-border px-5 text-foreground transition-colors duration-500 hover:border-foreground-light hover:bg-foreground-light hover:text-background"
					>
						<RollText>All events</RollText>
					</Link>
				</div>
			</div>
		</div>
	)
}

/** The latest events from the build, as index rows. */
function Recent() {
	return (
		<div className="mt-12 md:mt-20">
			<ol>
				{__EVENT_STATS__.latest.map((event, i) => {
					const date = eventDate(event as EventType)
					return (
						<li
							key={event.EventURL}
							className="fade-up border-border border-b first:border-t"
							style={at(i)}
						>
							<a
								href={event.EventURL}
								target="_blank"
								rel="noopener noreferrer"
								className="group/row grid grid-cols-[4.5rem_1fr_auto] items-center gap-4 py-6 outline-none focus-visible:bg-muted/40 md:grid-cols-12 md:gap-6 md:py-8"
							>
								<span className="md:col-span-3">
									<span className="display block text-3xl text-foreground-light tabular-nums transition-colors duration-500 group-hover/row:text-accent md:text-5xl">
										{date.day}
									</span>
									<span className="label mt-1 block text-muted-foreground">
										{date.month} {date.year}
									</span>
								</span>
								<span className="min-w-0 md:col-span-7">
									<span className="heading-2 block truncate text-foreground-light transition-transform duration-700 ease-(--ease-out-expo) group-hover/row:translate-x-2 md:text-4xl">
										{event.Title}
									</span>
									<span className="label mt-2 block truncate text-muted-foreground">
										{date.time} · {event.Location}
									</span>
								</span>
								<span className="flex justify-end md:col-span-2">
									<span className="flex size-11 items-center justify-center rounded-full border border-border transition-colors duration-500 group-hover/row:border-foreground-light group-hover/row:bg-foreground-light group-hover/row:text-background">
										<ArrowUpRight className="size-4 transition-transform duration-500 group-hover/row:rotate-45" />
									</span>
								</span>
							</a>
						</li>
					)
				})}
			</ol>
			<div className="fade-up mt-10 flex flex-wrap items-center justify-between gap-4">
				<p className="max-w-md text-muted-foreground">
					Nothing on the calendar right now — new events
					land on{" "}
					<a
						href="https://discord.compsoc.ie/"
						target="_blank"
						rel="noopener noreferrer"
						className="text-foreground-light text-link"
					>
						Discord
					</a>{" "}
					first.
				</p>
				<Link
					to="/events/"
					search={{ tab: "past", q: "" }}
					className="group/roll inline-flex h-12 items-center rounded-full border border-border px-5 text-foreground transition-colors duration-500 hover:border-foreground-light hover:bg-foreground-light hover:text-background"
				>
					<RollText>{`All ${__EVENT_STATS__.total} events`}</RollText>
				</Link>
			</div>
		</div>
	)
}

export default UpNextSection

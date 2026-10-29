import { Link } from "@tanstack/react-router"
import {
	type CSSProperties,
	useEffect,
	useState,
} from "react"
import { eventDate } from "#/components/events/event-date"
import { Prompt, Window } from "#/components/ui/window"
import { useEvents } from "#/hooks/useEvents"
import { cn } from "#/lib/utils"
import type { EventType } from "#/services/events"

type EventLike = Pick<
	EventType,
	| "Title"
	| "StartDatetime"
	| "EndDatetime"
	| "Location"
	| "EventURL"
>

/**
 * The calendar window: the next event with a live countdown, or, when the
 * calendar is empty (often, between terms), the last three events from the
 * build, so it is never blank. The upcoming snapshot is ~1 KB, fetched after
 * hydration; until then (and in the prerendered page) it shows the recent list.
 */
export function UpNextWindow({
	className,
	style,
}: {
	className?: string
	style?: CSSProperties
}) {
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
		<Window
			title={
				next ? "calcurse — up next" : "calcurse — recent"
			}
			enter={false}
			className={className}
			style={style}
			bodyClassName="flex h-full flex-col p-5 font-mono text-sm md:p-6"
		>
			<Prompt
				command={
					next ? "calcurse --next" : "calcurse --recent 3"
				}
			/>
			{next && now !== null ? (
				<Next event={next} now={now} />
			) : (
				<Recent />
			)}
			<Link
				to="/events/"
				search={{ tab: next ? "upcoming" : "past", q: "" }}
				className="mt-auto pt-4 text-accent transition-colors hover:text-border-accent"
			>
				all {__EVENT_STATS__.total} events ❯
			</Link>
		</Window>
	)
}

function Next({
	event,
	now,
}: {
	event: EventLike
	now: number
}) {
	const date = eventDate(event as EventType)
	const start = Date.parse(event.StartDatetime)
	const left = Math.max(0, start - now)
	const live = start <= now
	const parts: Array<[number, string]> = [
		[Math.floor(left / 86_400_000), "d"],
		[Math.floor(left / 3_600_000) % 24, "h"],
		[Math.floor(left / 60_000) % 60, "m"],
		[Math.floor(left / 1000) % 60, "s"],
	]
	return (
		<a
			href={event.EventURL}
			target="_blank"
			rel="noopener noreferrer"
			className="group mt-4 block"
		>
			<p className="text-muted-foreground text-xs">
				{live ? (
					<span className="text-accent">● on now</span>
				) : (
					<>
						in{" "}
						<span className="text-foreground tabular-nums">
							{parts
								.map(
									([v, u]) =>
										`${String(v).padStart(2, "0")}${u}`,
								)
								.join(" ")}
						</span>
					</>
				)}
			</p>
			<p className="heading-2 mt-2 font-sans text-foreground-light transition-colors group-hover:text-accent">
				{event.Title}
			</p>
			<p className="mt-1 text-muted-foreground text-xs">
				{date.weekday} {date.day} {date.month} · {date.time}{" "}
				· {event.Location}
			</p>
		</a>
	)
}

function Recent() {
	return (
		<ol className="mt-4">
			{__EVENT_STATS__.latest.map((event, i) => {
				const date = eventDate(event as EventType)
				return (
					<li key={event.EventURL}>
						<a
							href={event.EventURL}
							target="_blank"
							rel="noopener noreferrer"
							className={cn(
								"group grid grid-cols-[3.25rem_1fr] gap-3 py-2.5",
								i > 0 && "border-border border-t",
							)}
						>
							<span className="text-muted-foreground text-xs leading-5">
								<span className="block text-foreground">
									{date.day} {date.month}
								</span>
								{date.year}
							</span>
							<span className="min-w-0">
								<span className="block truncate font-medium font-sans text-[0.9375rem] text-foreground-light transition-colors group-hover:text-accent">
									{event.Title}
								</span>
								<span className="block truncate text-muted-foreground text-xs">
									{date.time} · {event.Location}
								</span>
							</span>
						</a>
					</li>
				)
			})}
		</ol>
	)
}

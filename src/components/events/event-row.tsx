import { ArrowUpRight } from "lucide-react"
import { cn } from "#/lib/utils"
import type { EventType } from "#/services/events"
import { eventDate } from "./event-date"

/** Where an upcoming event stands right now, for the schedule's signal. */
export type EventStatus = "now" | "next" | null

/**
 * One line of the schedule. A mono date column (the day large, the month and
 * weekday small), then the title and a short description, then the time and
 * room in mono: beside the title on desktop, under it on phones.
 *
 * The title is the link and stretches over the whole row, so the row is the
 * tap target while screen readers hear one short link name. Nothing
 * important is truncated: titles and rooms wrap.
 *
 * An event that is on right now, or the next one coming up, is the one thing
 * on the page to look at, so its day and a short mono note carry the accent.
 */
export function EventRow({
	event,
	showYear = false,
	status = null,
}: {
	event: EventType
	/** Upcoming has no year headings, so its rows carry the year themselves. */
	showYear?: boolean
	status?: EventStatus
}) {
	const date = eventDate(event)
	const live = status !== null
	return (
		<li className="group/row relative">
			<div className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-4 py-5 md:grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,15rem)] md:gap-x-8 md:py-6">
				<time
					dateTime={date.iso}
					className="flex flex-col font-mono text-muted-foreground text-xs leading-5"
				>
					<span
						className={cn(
							"tabular-nums leading-none tracking-tight",
							// A multi-day range ("12–14") steps down a size
							// so it fits the narrow phone column.
							date.day.includes("–")
								? "text-base md:text-2xl"
								: "text-[1.625rem] md:text-[2rem]",
							live
								? "text-accent"
								: "text-foreground-light",
						)}
					>
						{date.day}
					</span>
					<span className="mt-1.5">
						{date.month}
						{showYear && ` ${date.year}`}
					</span>
					<span>{date.weekday}</span>
				</time>

				<div className="min-w-0">
					{live && (
						<p className="label mb-1 text-accent">
							{status === "now" ? "On now" : "Next up"}
						</p>
					)}
					<h3 className="font-semibold text-foreground-light text-lg leading-snug">
						<a
							href={event.EventURL}
							target="_blank"
							rel="noopener noreferrer"
							className="rounded-sm outline-none transition-colors duration-200 after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring group-hover/row:text-accent"
						>
							{event.Title}
							<ArrowUpRight
								aria-hidden
								className="ml-1 inline size-4 -translate-y-px text-muted-foreground transition-colors duration-200 group-hover/row:text-accent"
							/>
							<span className="sr-only">
								{" "}
								(opens in a new tab)
							</span>
						</a>
					</h3>
					{event.Description && (
						<p className="mt-1.5 line-clamp-2 max-w-[62ch] text-muted-foreground text-sm leading-relaxed">
							{event.Description}
						</p>
					)}
					<div className="mt-3 md:hidden">
						<WhenWhere
							date={date}
							location={event.Location}
						/>
					</div>
				</div>

				<div className="hidden md:block md:pt-1">
					<WhenWhere
						date={date}
						location={event.Location}
					/>
				</div>
			</div>
		</li>
	)
}

function WhenWhere({
	date,
	location,
}: {
	date: ReturnType<typeof eventDate>
	location?: string | null
}) {
	return (
		<dl className="label flex flex-col gap-0.5 text-muted-foreground">
			<div className="flex gap-2">
				<dt className="sr-only">When</dt>
				<dd className="text-foreground tabular-nums">
					{date.time}
					{date.span && (
						<span className="text-muted-foreground">
							{" "}
							· {date.span}
						</span>
					)}
				</dd>
			</div>
			{location && (
				<div className="flex gap-2">
					<dt className="sr-only">Where</dt>
					<dd className="min-w-0 break-words">
						{location}
					</dd>
				</div>
			)}
		</dl>
	)
}

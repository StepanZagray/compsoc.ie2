import { ArrowUpRight, Clock, MapPin } from "lucide-react"
import type { EventType } from "#/services/events"
import { eventDate } from "./event-date"

/**
 * One event in the listing: a mono date block on the left, the title in
 * Geist, then when and where. The title is the link; it stretches over the
 * whole row, so the row is the tap target while screen readers hear a single,
 * short link name. Nothing important is truncated: titles and rooms wrap.
 */
export function EventRow({
	event,
	showYear = false,
}: {
	event: EventType
	/** Upcoming has no year headings, so its rows carry the year themselves. */
	showYear?: boolean
}) {
	const date = eventDate(event)
	return (
		<li className="group/row relative transition-colors duration-200 hover:bg-muted/40">
			<div className="grid grid-cols-[3.25rem_1fr] gap-x-4 px-4 py-4 md:grid-cols-[4.5rem_1fr_minmax(0,16rem)] md:gap-x-6 md:px-6 md:py-5">
				<time
					dateTime={date.iso}
					className="flex flex-col items-start font-mono text-muted-foreground text-xs leading-4"
				>
					<span>
						{date.month}
						{showYear && ` ${date.year.slice(2)}`}
					</span>
					<span className="my-0.5 text-foreground-light text-xl tabular-nums leading-6">
						{date.day}
					</span>
					<span>{date.weekday}</span>
				</time>

				<div className="min-w-0">
					<h3 className="font-medium text-base text-foreground-light leading-snug">
						<a
							href={event.EventURL}
							target="_blank"
							rel="noopener noreferrer"
							className="rounded-sm outline-none transition-colors after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-sm focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset group-hover/row:text-accent"
						>
							{event.Title}
							<ArrowUpRight
								aria-hidden
								className="ml-1 inline size-4 -translate-y-px text-muted-foreground transition-colors group-hover/row:text-accent"
							/>
							<span className="sr-only">
								{" "}
								(opens in a new tab)
							</span>
						</a>
					</h3>
					{event.Description && (
						<p className="mt-1 line-clamp-2 max-w-[70ch] text-muted-foreground text-sm leading-relaxed">
							{event.Description}
						</p>
					)}
					<div className="mt-2 md:hidden">
						<WhenWhere
							date={date}
							location={event.Location}
						/>
					</div>
				</div>

				<div className="hidden md:block">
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
		<dl className="flex flex-col gap-1 font-mono text-muted-foreground text-xs leading-5">
			<div className="flex gap-2">
				<dt>
					<Clock
						aria-hidden
						className="mt-[0.2rem] size-3.5"
					/>
					<span className="sr-only">When</span>
				</dt>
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
					<dt>
						<MapPin
							aria-hidden
							className="mt-[0.2rem] size-3.5"
						/>
						<span className="sr-only">Where</span>
					</dt>
					<dd className="min-w-0 break-words">
						{location}
					</dd>
				</div>
			)}
		</dl>
	)
}

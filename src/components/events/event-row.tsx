import type { EventType } from "#/services/events"
import { eventDate } from "./event-date"

/**
 * One line of the listing, calcurse-style: the date in mono on the left, the
 * title in Geist, and when and where in mono on the right. The title is the
 * link; it stretches over the whole row, so the row is the hit area while
 * screen readers hear a single, short link name.
 */
export function EventRow({ event }: { event: EventType }) {
	const date = eventDate(event)
	return (
		<li className="group/row relative border-border border-t transition-colors duration-200 hover:bg-muted/40">
			<div className="grid grid-cols-[4.75rem_1fr] gap-x-4 px-5 py-3.5 md:grid-cols-[7.5rem_1fr_minmax(0,17rem)] md:gap-x-6 md:px-6">
				<time
					dateTime={date.iso}
					className="font-mono text-muted-foreground text-xs leading-5"
				>
					<span className="block text-foreground text-sm tabular-nums">
						{date.day} {date.month}
					</span>
					{date.weekday}
					<span className="hidden md:inline">
						{" "}
						{date.year}
					</span>
				</time>

				<div className="min-w-0">
					<h3 className="font-medium text-[0.9375rem] text-foreground-light leading-5 md:text-base">
						<a
							href={event.EventURL}
							target="_blank"
							rel="noopener noreferrer"
							className="rounded-sm outline-none transition-colors after:absolute after:inset-0 after:content-[''] focus-visible:ring-2 focus-visible:ring-ring group-hover/row:text-accent"
						>
							{event.Title}
						</a>
					</h3>
					{event.Description && (
						<p className="mt-1 line-clamp-1 max-w-[70ch] text-muted-foreground text-sm leading-relaxed">
							{event.Description}
						</p>
					)}
					<p className="mt-1 font-mono text-muted-foreground text-xs md:hidden">
						{date.time}
						{date.span && ` · ${date.span}`}
						{event.Location && ` · ${event.Location}`}
					</p>
				</div>

				<dl className="hidden content-start font-mono text-xs leading-5 md:block">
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
					{event.Location && (
						<>
							<dt className="sr-only">Where</dt>
							<dd className="truncate text-muted-foreground">
								{event.Location}
							</dd>
						</>
					)}
				</dl>
			</div>
		</li>
	)
}

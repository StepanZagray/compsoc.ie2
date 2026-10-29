import { ArrowUpRight } from "lucide-react"
import type { CSSProperties } from "react"
import type { EventType } from "#/services/events"
import { eventDate } from "./event-date"

/**
 * One line of the events index: the date set in mono on the left, the title
 * large, where and when as labels, and an arrow out to the societies page.
 * The title is the link; it stretches over the whole row, so the row is the
 * hit area while screen readers hear a single, short link name.
 */
export function EventRow({
	event,
	stagger,
}: {
	event: EventType
	/** Position in the batch it arrived with, for the fade-up stagger. */
	stagger: number
}) {
	const date = eventDate(event)
	return (
		<li
			className="fade-up group/row relative border-border border-b"
			style={{ "--i": stagger } as CSSProperties}
		>
			{/* An accent hairline that draws across the top of the row on hover. */}
			<span
				aria-hidden
				className="pointer-events-none absolute inset-x-0 -top-px h-px origin-left scale-x-0 bg-accent transition-transform duration-700 ease-(--ease-out-expo) group-hover/row:scale-x-100 motion-reduce:transition-none"
			/>
			<div className="grid grid-cols-[4.25rem_1fr] gap-x-4 gap-y-5 py-7 md:grid-cols-12 md:gap-x-6 md:py-9">
				<time
					dateTime={date.iso}
					className="flex flex-col gap-1.5 font-mono text-muted-foreground md:col-span-2"
				>
					<span className="text-[1.75rem] text-foreground-light tabular-nums leading-none tracking-[-0.04em] transition-colors duration-500 group-hover/row:text-accent md:text-[2.5rem]">
						{date.day}
					</span>
					<span className="label">
						{date.month} {date.year}
					</span>
					<span className="label hidden md:block">
						{date.weekday}
					</span>
				</time>

				<div className="min-w-0 md:col-span-6">
					<h3 className="text-balance pr-12 font-medium text-[clamp(1.375rem,2.4vw,2.25rem)] text-foreground-light leading-[1.05] tracking-[-0.03em] md:pr-0">
						<a
							href={event.EventURL}
							target="_blank"
							rel="noopener noreferrer"
							className="rounded-sm outline-none after:absolute after:inset-0 after:content-[''] focus-visible:ring-3 focus-visible:ring-ring/50"
						>
							{/* The nudge is on an inner span: a transform on the link or
							    heading would capture its stretched ::after. */}
							<span className="inline-block transition-transform duration-700 ease-(--ease-out-expo) group-hover/row:translate-x-2 motion-reduce:transition-none motion-reduce:group-hover/row:translate-x-0">
								{event.Title}
							</span>
						</a>
					</h3>
					{event.Description && (
						<p className="mt-3 line-clamp-2 max-w-[62ch] text-[0.9375rem] text-muted-foreground leading-relaxed">
							{event.Description}
						</p>
					)}
				</div>

				<dl className="col-start-2 grid grid-cols-[auto_1fr] content-start gap-x-4 gap-y-2 md:col-span-3 md:col-start-9 md:pt-2">
					<dt className="label text-muted-foreground/70">
						When
					</dt>
					<dd className="label text-foreground">
						<span className="md:hidden">
							{date.weekday} ·{" "}
						</span>
						{date.time}
						{date.span && ` · ${date.span}`}
					</dd>
					{event.Location && (
						<>
							<dt className="label text-muted-foreground/70">
								Where
							</dt>
							<dd className="label text-foreground">
								{event.Location}
							</dd>
						</>
					)}
				</dl>

				<span
					aria-hidden
					className="absolute top-7 right-0 flex size-9 items-center justify-center rounded-full border border-border text-foreground-light transition-colors duration-500 group-hover/row:border-foreground-light group-hover/row:bg-foreground-light group-hover/row:text-background md:static md:col-span-1 md:size-12 md:justify-self-end"
				>
					<ArrowUpRight className="size-4 transition-transform duration-500 ease-(--ease-out-expo) group-hover/row:rotate-45 motion-reduce:transition-none" />
				</span>
			</div>
		</li>
	)
}

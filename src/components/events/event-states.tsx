import type { ReactNode } from "react"
import { DiscordIcon } from "#/components/icons/DiscordIcon"
import { InstagramIcon } from "#/components/icons/InstagramIcon"
import { cn } from "#/lib/utils"

const DISCORD_URL = "https://discord.compsoc.ie/"
const INSTAGRAM_URL = "https://instagram.com/compsocgalway/"
const SOCS_CALENDAR_URL =
	"https://socs.universityofgalway.ie/calendar.php?ownerID=MzA="

const primary =
	"inline-flex h-10 items-center gap-2 rounded-md bg-accent px-4 font-mono font-semibold text-background text-sm outline-none transition-colors duration-300 hover:bg-border-accent focus-visible:ring-2 focus-visible:ring-ring"
const secondary =
	"inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border-2 border-border px-4 font-mono text-foreground text-sm outline-none transition-colors duration-300 hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-ring"

/**
 * What the listing prints when it has nothing to list: one line of output,
 * a sentence on why, and the next places to go.
 */
function StateMessage({
	line,
	children,
	actions,
}: {
	line: ReactNode
	children: ReactNode
	actions?: ReactNode
}) {
	return (
		<div className="border-border border-t px-5 py-6 md:px-6 md:py-8">
			<p className="font-mono text-foreground-light text-sm">
				{line}
			</p>
			<p className="mt-2 max-w-xl text-[0.9375rem] text-muted-foreground leading-relaxed">
				{children}
			</p>
			{actions && (
				<div className="mt-5 flex flex-wrap items-center gap-2">
					{actions}
				</div>
			)}
		</div>
	)
}

function ExternalLink({
	href,
	className,
	children,
}: {
	href: string
	className: string
	children: ReactNode
}) {
	return (
		<a
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			className={className}
		>
			{children}
		</a>
	)
}

export function UpcomingEmpty({
	pastCount,
	onShowPast,
}: {
	pastCount?: number
	onShowPast: () => void
}) {
	return (
		<StateMessage
			line="0 upcoming events."
			actions={
				<>
					<ExternalLink
						href={DISCORD_URL}
						className={primary}
					>
						<DiscordIcon className="size-4" />
						Ask on Discord
					</ExternalLink>
					<ExternalLink
						href={INSTAGRAM_URL}
						className={secondary}
					>
						<InstagramIcon className="size-4" />
						Instagram
					</ExternalLink>
					<button
						type="button"
						onClick={onShowPast}
						className={secondary}
					>
						browse past
						{pastCount !== undefined && ` (${pastCount})`}
					</button>
				</>
			}
		>
			Nothing is scheduled yet. New events are announced on
			Discord and Instagram first, and show up here as soon
			as they're booked.
		</StateMessage>
	)
}

export function SearchEmpty({
	query,
	onClear,
}: {
	query: string
	onClear: () => void
}) {
	return (
		<StateMessage
			line={
				<>
					grep: no match for{" "}
					<span className="text-accent">“{query}”</span>
				</>
			}
			actions={
				<button
					type="button"
					onClick={onClear}
					className={secondary}
				>
					clear search
				</button>
			}
		>
			Try a single word from the title, a room, or a year
			range like 2019–2022.
		</StateMessage>
	)
}

export function PastEmpty() {
	return (
		<StateMessage line="0 past events.">
			There are no past events to show right now.
		</StateMessage>
	)
}

export function EventsError() {
	return (
		<StateMessage
			line="error: couldn't reach the events feed."
			actions={
				<ExternalLink
					href={SOCS_CALENDAR_URL}
					className={primary}
				>
					Societies calendar
				</ExternalLink>
			}
		>
			Events are temporarily unavailable here. The
			University Societies calendar has the same listings.
		</StateMessage>
	)
}

/** Placeholder rows while the snapshot loads, with a blinking cursor. */
export function EventsLoading() {
	return (
		<div aria-busy="true">
			<p
				className="border-border border-t px-5 py-3.5 font-mono text-muted-foreground text-sm md:px-6"
				role="status"
			>
				loading events
				<span
					aria-hidden
					className="ml-1 inline-block h-[1.1em] w-[0.6em] translate-y-[0.2em] cursor-blink bg-accent"
				/>
			</p>
			<ul aria-hidden>
				{[0, 1, 2].map((i) => (
					<li
						key={i}
						className={cn(
							"grid grid-cols-[4.75rem_1fr] gap-x-4 border-border border-t px-5 py-4 md:grid-cols-[7.5rem_1fr] md:gap-x-6 md:px-6",
						)}
						style={{ opacity: 1 - i * 0.3 }}
					>
						<span className="h-9 w-14 rounded-sm bg-muted" />
						<span className="flex flex-col gap-2">
							<span className="h-5 w-3/4 max-w-md rounded-sm bg-muted" />
							<span className="h-3.5 w-full max-w-lg rounded-sm bg-muted/60" />
						</span>
					</li>
				))}
			</ul>
		</div>
	)
}

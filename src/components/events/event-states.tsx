import type { ReactNode } from "react"
import { DiscordIcon } from "#/components/icons/DiscordIcon"
import { InstagramIcon } from "#/components/icons/InstagramIcon"
import { cn } from "#/lib/utils"

const DISCORD_URL = "https://discord.compsoc.ie/"
const INSTAGRAM_URL = "https://instagram.com/compsocgalway/"
const SOCS_CALENDAR_URL =
	"https://socs.universityofgalway.ie/calendar.php?ownerID=MzA="

const button =
	"inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 font-semibold text-sm outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-ring max-sm:w-full"
const primary = cn(
	button,
	"bg-accent text-background hover:bg-border-accent",
)
const secondary = cn(
	button,
	"cursor-pointer border-2 border-border text-foreground-light hover:border-accent hover:text-accent",
)

/**
 * What the listing shows when it has nothing to list: a short heading, a
 * sentence on why, and the next places to go. Buttons stack full width on
 * phones.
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
		<div className="rounded-(--radius) border-2 border-border bg-card px-5 py-6 md:px-8 md:py-8">
			<h2 className="heading-3 text-foreground-light">
				{line}
			</h2>
			<p className="mt-2 max-w-xl text-muted-foreground leading-relaxed">
				{children}
			</p>
			{actions && (
				<div className="mt-6 flex flex-wrap items-center gap-3">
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
			line="Nothing scheduled yet"
			actions={
				<>
					<ExternalLink
						href={DISCORD_URL}
						className={primary}
					>
						<DiscordIcon className="size-4" />
						Join the Discord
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
						Browse past events
						{pastCount !== undefined && (
							<span className="font-mono text-muted-foreground text-xs tabular-nums">
								{pastCount}
							</span>
						)}
					</button>
				</>
			}
		>
			New events are announced on Discord and Instagram
			first, and appear here as soon as they're booked.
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
					No past events match{" "}
					<span className="break-all font-mono text-accent">
						“{query}”
					</span>
				</>
			}
			actions={
				<button
					type="button"
					onClick={onClear}
					className={secondary}
				>
					Clear search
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
		<StateMessage line="No past events">
			There are no past events to show right now.
		</StateMessage>
	)
}

export function EventsError() {
	return (
		<StateMessage
			line="Couldn't load events"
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
		<div
			aria-busy="true"
			className="overflow-hidden rounded-(--radius) border-2 border-border bg-card"
		>
			<p
				className="px-4 py-3.5 font-mono text-muted-foreground text-sm md:px-6"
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
							"grid grid-cols-[3.25rem_1fr] gap-x-4 border-border border-t px-4 py-4 md:grid-cols-[4.5rem_1fr] md:gap-x-6 md:px-6 md:py-5",
						)}
						style={{ opacity: 1 - i * 0.3 }}
					>
						<span className="h-14 w-10 rounded-sm bg-muted" />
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

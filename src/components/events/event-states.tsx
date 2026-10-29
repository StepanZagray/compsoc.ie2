import type { ReactNode } from "react"
import { DiscordIcon } from "#/components/icons/DiscordIcon"
import { InstagramIcon } from "#/components/icons/InstagramIcon"
import { cn } from "#/lib/utils"

const DISCORD_URL = "https://discord.compsoc.ie/"
const INSTAGRAM_URL = "https://instagram.com/compsocgalway/"
const SOCS_CALENDAR_URL =
	"https://socs.universityofgalway.ie/calendar.php?ownerID=MzA="

const button =
	"inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 font-semibold text-sm outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring max-sm:w-full"
const primary = cn(
	button,
	"bg-accent text-background hover:bg-border-accent",
)
const secondary = cn(
	button,
	"cursor-pointer border border-border text-foreground-light hover:border-accent hover:text-accent",
)

/**
 * What the listing shows when it has nothing to list: set between two
 * hairlines like an empty row of the schedule, with a short heading, a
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
		<div className="border-border border-y py-8 md:py-10">
			<h2 className="heading-3 text-foreground-light">
				{line}
			</h2>
			<p className="mt-2 max-w-[60ch] text-muted-foreground leading-relaxed">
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
							<span className="font-mono font-normal text-muted-foreground text-xs tabular-nums">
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
					<span className="break-all font-mono font-normal">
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

/** Placeholder schedule rows while the snapshot loads. */
export function EventsLoading() {
	return (
		<div aria-busy="true">
			<p
				className="label pb-3 text-muted-foreground"
				role="status"
			>
				Loading events…
			</p>
			<ul
				aria-hidden
				className="divide-y divide-border border-border border-y"
			>
				{[0, 1, 2].map((i) => (
					<li
						key={i}
						className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-4 py-5 md:grid-cols-[6.5rem_minmax(0,1fr)] md:gap-x-8 md:py-6"
						style={{ opacity: 1 - i * 0.3 }}
					>
						<span className="flex flex-col gap-2">
							<span className="h-7 w-9 rounded-sm bg-muted" />
							<span className="h-3 w-8 rounded-sm bg-muted/60" />
						</span>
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

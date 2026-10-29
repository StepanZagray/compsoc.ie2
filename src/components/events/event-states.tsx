import { ArrowRight, ArrowUpRight } from "lucide-react"
import type { CSSProperties, ReactNode } from "react"
import { DiscordIcon } from "#/components/icons/DiscordIcon"
import { InstagramIcon } from "#/components/icons/InstagramIcon"
import { RollText } from "#/components/ui/roll-text"
import { cn } from "#/lib/utils"

const DISCORD_URL = "https://discord.compsoc.ie/"
const INSTAGRAM_URL = "https://instagram.com/compsocgalway/"
const SOCS_CALENDAR_URL =
	"https://socs.universityofgalway.ie/calendar.php?ownerID=MzA="

/**
 * A quiet moment in the index: a mono prompt, one large serif-italic line,
 * a sentence of explanation and somewhere to go next.
 */
function StatePanel({
	prompt,
	line,
	children,
	actions,
}: {
	prompt: string
	line: ReactNode
	children: ReactNode
	actions?: ReactNode
}) {
	return (
		<div className="page-enter grid gap-10 border-border border-y py-16 md:grid-cols-12 md:gap-6 md:py-24">
			<p className="label fade-up text-muted-foreground md:col-span-3">
				<span className="text-accent">~ ❯</span> {prompt}
			</p>
			<div className="md:col-span-9">
				<p className="display text-[clamp(2.75rem,7vw,7rem)] text-foreground-light leading-[0.95]">
					{line}
				</p>
				<div className="fade-up mt-10 grid gap-8 md:mt-14 md:grid-cols-9 md:gap-6">
					<p className="max-w-md text-lg text-muted-foreground leading-relaxed md:col-span-4">
						{children}
					</p>
					{actions && (
						<div className="flex flex-wrap items-center gap-3 md:col-span-5 md:justify-end md:self-end">
							{actions}
						</div>
					)}
				</div>
			</div>
		</div>
	)
}

/** One line of the big statement, rising out of its mask. */
function Line({
	children,
	i,
	className,
}: {
	children: ReactNode
	i: number
	className?: string
}) {
	return (
		<span className="line-mask rise">
			<span
				className={className}
				style={{ "--i": i } as CSSProperties}
			>
				{children}
			</span>
		</span>
	)
}

export function UpcomingEmpty({
	onShowPast,
}: {
	onShowPast: () => void
}) {
	return (
		<StatePanel
			prompt="ls ./events --upcoming · 0 results"
			line={
				<>
					<Line i={0}>Nothing on the</Line>
					<Line i={1}>
						calendar{" "}
						<span className="display-accent text-accent">
							— yet.
						</span>
					</Line>
				</>
			}
			actions={
				<>
					<PillLink
						href={DISCORD_URL}
						icon={<DiscordIcon className="size-4" />}
					>
						Ask on Discord
					</PillLink>
					<OutlineLink
						href={INSTAGRAM_URL}
						label="CompSoc on Instagram"
					>
						<InstagramIcon className="size-[1.125rem]" />
					</OutlineLink>
				</>
			}
		>
			New events are announced on Discord and Instagram
			first, and land here as soon as they're booked. Until
			then,{" "}
			<button
				type="button"
				onClick={onShowPast}
				className="cursor-pointer text-foreground-light text-link outline-none hover:text-accent focus-visible:ring-3 focus-visible:ring-ring/50"
			>
				browse a decade of past events
			</button>
			.
		</StatePanel>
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
		<StatePanel
			prompt={`grep "${query}" · 0 results`}
			line={
				<>
					<Line i={0}>No match for</Line>
					<Line
						i={1}
						className="display-accent text-accent"
					>
						“{query}”
					</Line>
				</>
			}
			actions={
				<OutlineButton onClick={onClear}>
					Clear search
				</OutlineButton>
			}
		>
			Try a single word from the title, a room, or a year
			range like 2019–2022.
		</StatePanel>
	)
}

export function PastEmpty() {
	return (
		<StatePanel
			prompt="ls ./events --past · 0 results"
			line={
				<Line i={0}>
					The archive is{" "}
					<span className="display-accent text-accent">
						empty.
					</span>
				</Line>
			}
		>
			There are no past events to show right now.
		</StatePanel>
	)
}

export function EventsError() {
	return (
		<StatePanel
			prompt="ls ./events · connection lost"
			line={
				<>
					<Line i={0}>The calendar</Line>
					<Line i={1}>
						went{" "}
						<span className="display-accent text-accent">
							quiet.
						</span>
					</Line>
				</>
			}
			actions={
				<PillLink href={SOCS_CALENDAR_URL}>
					Societies calendar
				</PillLink>
			}
		>
			Events are temporarily unavailable here. The
			University Societies calendar has the same listings.
		</StatePanel>
	)
}

/** Placeholder rows while the snapshot loads, with a blinking cursor. */
export function EventsLoading() {
	return (
		<div aria-busy="true">
			<p
				className="label py-6 text-muted-foreground"
				role="status"
			>
				<span className="text-accent">~ ❯</span> loading
				events
				<span
					aria-hidden
					className="ml-1 inline-block h-[1.1em] w-[0.6em] translate-y-[0.2em] cursor-blink bg-accent"
				/>
			</p>
			<ul aria-hidden className="border-border border-t">
				{[0, 1, 2].map((i) => (
					<li
						key={i}
						className="grid grid-cols-[4.25rem_1fr] gap-x-4 border-border border-b py-9 md:grid-cols-12 md:gap-x-6"
						style={{ opacity: 1 - i * 0.3 }}
					>
						<span className="h-8 w-12 rounded-sm bg-muted md:col-span-2 md:h-10 md:w-14" />
						<span className="flex flex-col gap-3 md:col-span-6">
							<span className="h-7 w-3/4 rounded-sm bg-muted md:h-9" />
							<span className="h-3.5 w-full max-w-md rounded-sm bg-muted/60" />
						</span>
					</li>
				))}
			</ul>
		</div>
	)
}

function PillLink({
	href,
	icon,
	children,
}: {
	href: string
	icon?: ReactNode
	children: string
}) {
	return (
		<a
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			className="group/roll inline-flex h-12 items-center gap-3 whitespace-nowrap rounded-full bg-foreground-light pr-1.5 pl-5 font-medium text-background outline-none transition-colors duration-500 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
		>
			{icon}
			<RollText>{children}</RollText>
			<span className="flex size-9 items-center justify-center rounded-full bg-background text-foreground-light">
				<ArrowUpRight className="size-4 transition-transform duration-500 ease-(--ease-out-expo) group-hover/roll:rotate-45 motion-reduce:transition-none" />
			</span>
		</a>
	)
}

const outline =
	"inline-flex h-12 items-center justify-center rounded-full border border-border text-foreground-light outline-none transition-colors duration-500 hover:border-foreground-light hover:bg-foreground-light hover:text-background focus-visible:ring-3 focus-visible:ring-ring/50"

function OutlineLink({
	href,
	label,
	children,
}: {
	href: string
	label: string
	children: ReactNode
}) {
	return (
		<a
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			aria-label={label}
			className={cn(outline, "w-12")}
		>
			{children}
		</a>
	)
}

function OutlineButton({
	onClick,
	children,
}: {
	onClick: () => void
	children: string
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			className={cn(
				outline,
				"group/roll cursor-pointer gap-3 pr-1.5 pl-5 font-medium",
			)}
		>
			<RollText>{children}</RollText>
			<span className="flex size-9 items-center justify-center rounded-full border border-border">
				<ArrowRight className="size-4" />
			</span>
		</button>
	)
}

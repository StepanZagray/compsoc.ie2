import { cn } from "#/lib/utils"

export type EventsTab = "upcoming" | "past"

const LABELS: Record<EventsTab, string> = {
	upcoming: "Upcoming",
	past: "Past",
}

/**
 * The Upcoming / Past switch: two plain text tabs on a hairline, the chosen
 * one underlined. On phones each takes half the width, so both are easy
 * thumb targets. Counts ride along in mono once they are known.
 */
export function EventTabs({
	active,
	counts,
	onSelect,
	className,
}: {
	active: EventsTab
	counts: Partial<Record<EventsTab, number>>
	onSelect: (tab: EventsTab) => void
	className?: string
}) {
	return (
		<fieldset
			className={cn(
				"m-0 grid min-w-0 grid-cols-2 p-0 md:flex md:gap-8",
				className,
			)}
		>
			<legend className="sr-only">
				Which events to show
			</legend>
			{(["upcoming", "past"] as const).map((tab) => {
				const selected = tab === active
				const count = counts[tab]
				return (
					<button
						key={tab}
						type="button"
						onClick={() => onSelect(tab)}
						aria-pressed={selected}
						className={cn(
							"-mb-px inline-flex min-h-12 items-baseline justify-center gap-2 border-b-2 pt-3 pb-2.5 font-semibold text-base outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring md:justify-start",
							selected
								? "cursor-default border-accent text-foreground-light"
								: "cursor-pointer border-transparent text-muted-foreground hover:text-foreground-light",
						)}
					>
						{LABELS[tab]}
						{count !== undefined && (
							<span className="font-mono font-normal text-muted-foreground text-xs tabular-nums">
								{count}
							</span>
						)}
					</button>
				)
			})}
		</fieldset>
	)
}

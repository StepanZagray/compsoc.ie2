import { cn } from "#/lib/utils"

export type EventsTab = "upcoming" | "past"

const LABELS: Record<EventsTab, string> = {
	upcoming: "Upcoming",
	past: "Past",
}

/**
 * The Upcoming / Past switch: a two-part segmented control, full width on
 * phones so each half is an easy thumb target. Counts ride along in mono and
 * are left out until they are known.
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
				"m-0 grid min-w-0 grid-cols-2 gap-1 rounded-(--radius) border-2 border-border bg-card p-1",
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
							"inline-flex h-11 items-center justify-center gap-2 rounded-md px-4 font-medium text-[0.9375rem] outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring",
							selected
								? "cursor-default bg-accent text-background"
								: "cursor-pointer text-muted-foreground hover:bg-muted hover:text-foreground-light",
						)}
					>
						{LABELS[tab]}
						{count !== undefined && (
							<span
								className={cn(
									"font-mono text-xs tabular-nums",
									selected
										? "text-background/75"
										: "text-muted-foreground",
								)}
							>
								{count}
							</span>
						)}
					</button>
				)
			})}
		</fieldset>
	)
}

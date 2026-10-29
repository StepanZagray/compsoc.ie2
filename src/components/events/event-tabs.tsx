import { cn } from "#/lib/utils"

export type EventsTab = "upcoming" | "past"

/**
 * The upcoming/past switch, set like the bar's workspace modules: the current
 * tab is the solid accent one, the other is quiet until hovered. Counts ride
 * along in mono, and are left out until they are known.
 */
export function EventTabs({
	active,
	counts,
	onSelect,
}: {
	active: EventsTab
	counts: Partial<Record<EventsTab, number>>
	onSelect: (tab: EventsTab) => void
}) {
	return (
		<div className="flex flex-wrap gap-1 font-mono text-sm">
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
							"inline-flex h-9 items-center gap-2 rounded-md px-3 outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-ring",
							selected
								? "cursor-default bg-accent font-semibold text-background"
								: "cursor-pointer text-muted-foreground hover:bg-muted hover:text-foreground",
						)}
					>
						{tab}
						{count !== undefined && (
							<span
								className={cn(
									"tabular-nums",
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
		</div>
	)
}

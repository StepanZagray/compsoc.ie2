import { cn } from "#/lib/utils"

export type EventsTab = "upcoming" | "past"

/**
 * The upcoming/past switch, set as two large words rather than a boxed bar.
 * The current one is in full paper with an accent dot; the other is dimmed
 * and brightens under the pointer. Counts ride along in mono.
 */
export function EventTabs({
	active,
	counts,
	onSelect,
}: {
	active: EventsTab
	/** A count is left out while it isn't known yet. */
	counts: Partial<Record<EventsTab, number>>
	onSelect: (tab: EventsTab) => void
}) {
	return (
		<div className="flex flex-wrap items-end gap-x-8 gap-y-3 md:gap-x-12">
			<Tab
				label="Upcoming"
				count={counts.upcoming}
				selected={active === "upcoming"}
				onSelect={() => onSelect("upcoming")}
			/>
			<Tab
				label="Past"
				count={counts.past}
				selected={active === "past"}
				onSelect={() => onSelect("past")}
			/>
		</div>
	)
}

function Tab({
	label,
	count,
	selected,
	onSelect,
}: {
	label: string
	count?: number
	selected: boolean
	onSelect: () => void
}) {
	return (
		<button
			type="button"
			onClick={onSelect}
			aria-pressed={selected}
			className={cn(
				"group/tab relative flex items-start gap-2 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
				selected ? "cursor-default" : "cursor-pointer",
			)}
		>
			<span
				className={cn(
					"display text-[clamp(2.75rem,4.6vw,4.25rem)] transition-colors duration-500",
					selected
						? "text-foreground-light"
						: "text-muted-foreground/45 group-hover/tab:text-foreground",
				)}
			>
				{label}
			</span>
			{count !== undefined && (
				<span
					className={cn(
						"label mt-[0.35em] tabular-nums transition-colors duration-500",
						selected
							? "text-accent"
							: "text-muted-foreground/60 group-hover/tab:text-muted-foreground",
					)}
				>
					({String(count).padStart(2, "0")})
				</span>
			)}
			{/* The underline for the current tab draws in from the left. */}
			<span
				aria-hidden
				className={cn(
					"absolute inset-x-0 -bottom-3 h-px origin-left bg-foreground-light transition-transform duration-700 ease-(--ease-out-expo) motion-reduce:transition-none",
					selected
						? "scale-x-100"
						: "scale-x-0 bg-muted-foreground group-hover/tab:scale-x-100",
				)}
			/>
		</button>
	)
}

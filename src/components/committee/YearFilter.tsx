import { cn } from "#/lib/utils"
import { formatYear, fullYear } from "./year"

/**
 * The year switch: a row of mono labels, not buttons in boxes. The current
 * choice is set brighter with an accent dot under it.
 */
export function YearFilter({
	years,
	selected,
	onSelectAll,
	onSelect,
	summary,
}: {
	years: string[]
	/** `null` means every year. */
	selected: string | null
	onSelectAll: () => void
	onSelect: (year: string) => void
	/** What the selection holds, shown on the right ("18 members"). */
	summary: string
}) {
	return (
		<div className="flex flex-col gap-4 border-border border-t pt-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8">
			<div className="flex flex-col gap-3 min-[480px]:flex-row min-[480px]:items-baseline min-[480px]:gap-5">
				<span className="label shrink-0 text-muted-foreground">
					Year
				</span>
				<ul
					aria-label="Filter by committee year"
					className="flex flex-wrap gap-x-6 gap-y-4"
				>
					<li>
						<Toggle
							active={selected === null}
							onClick={onSelectAll}
						>
							All
						</Toggle>
					</li>
					{years.map((year) => (
						<li key={year}>
							<Toggle
								active={selected === year}
								onClick={() => onSelect(year)}
								label={`Committee ${fullYear(year)}`}
							>
								{formatYear(year)}
							</Toggle>
						</li>
					))}
				</ul>
			</div>
			<p
				className="label shrink-0 text-muted-foreground tabular-nums"
				aria-live="polite"
			>
				{summary}
			</p>
		</div>
	)
}

function Toggle({
	active,
	onClick,
	label,
	children,
}: {
	active: boolean
	onClick: () => void
	label?: string
	children: string
}) {
	return (
		<button
			type="button"
			aria-pressed={active}
			aria-label={label}
			onClick={onClick}
			className={cn(
				"label relative inline-flex cursor-pointer items-center rounded-sm py-1 outline-none transition-colors duration-300 focus-visible:ring-3 focus-visible:ring-ring/50",
				active
					? "text-foreground-light"
					: "text-muted-foreground hover:text-foreground-light",
			)}
		>
			<span
				aria-hidden
				className={cn(
					"absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-accent transition-[scale,opacity] duration-500 ease-(--ease-out-expo) motion-reduce:transition-none",
					active
						? "scale-100 opacity-100"
						: "scale-0 opacity-0",
				)}
			/>
			<span className="tabular-nums">{children}</span>
		</button>
	)
}

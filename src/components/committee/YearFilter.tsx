import { cn } from "#/lib/utils"
import { fullYear } from "./year"

/**
 * The year switch: a row of chips, one per committee year plus "All". On
 * phones the row scrolls sideways instead of wrapping; the chosen chip is
 * filled with the accent.
 */
export function YearFilter({
	years,
	selected,
	onSelectAll,
	onSelect,
}: {
	years: string[]
	/** `null` means every year. */
	selected: string | null
	onSelectAll: () => void
	onSelect: (year: string) => void
}) {
	return (
		<nav
			aria-label="Committee years"
			className="-mt-4 md:-mt-6"
		>
			<ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0 [&::-webkit-scrollbar]:hidden">
				<li className="shrink-0">
					<Chip
						active={selected === null}
						onClick={onSelectAll}
						label="All years"
					>
						All
					</Chip>
				</li>
				{years.map((year) => (
					<li key={year} className="shrink-0">
						<Chip
							active={selected === year}
							onClick={() => onSelect(year)}
							label={`Committee ${fullYear(year)}`}
						>
							{fullYear(year)}
						</Chip>
					</li>
				))}
			</ul>
		</nav>
	)
}

function Chip({
	active,
	onClick,
	label,
	children,
}: {
	active: boolean
	onClick: () => void
	label: string
	children: string
}) {
	return (
		<button
			type="button"
			aria-pressed={active}
			aria-label={label}
			onClick={onClick}
			className={cn(
				"flex h-11 cursor-pointer items-center whitespace-nowrap rounded-md border-2 px-4 font-mono text-sm tabular-nums outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-ring",
				active
					? "border-accent bg-accent font-semibold text-background"
					: "border-border text-muted-foreground hover:border-accent hover:text-foreground-light",
			)}
		>
			{children}
		</button>
	)
}

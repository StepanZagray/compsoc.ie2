import { cn } from "#/lib/utils"
import { fullYear } from "./year"

/**
 * The year switch: a row of small mono buttons, one per committee year plus
 * "All". The row wraps rather than scrolling sideways, so every year is in
 * view on a phone; the chosen one is outlined in the accent.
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
			className="-mt-2 md:-mt-4"
		>
			<ul className="flex flex-wrap gap-2">
				<li>
					<Chip
						active={selected === null}
						onClick={onSelectAll}
						label="All years"
					>
						All
					</Chip>
				</li>
				{years.map((year) => (
					<li key={year}>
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
				"flex h-11 cursor-pointer items-center whitespace-nowrap rounded-md border px-3.5 font-mono text-sm tabular-nums outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring",
				active
					? "border-accent text-accent"
					: "border-border text-muted-foreground hover:border-muted-foreground/60 hover:text-foreground-light",
			)}
		>
			{children}
		</button>
	)
}

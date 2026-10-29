import { Prompt, Window } from "#/components/ui/window"
import { cn } from "#/lib/utils"
import { formatYear, fullYear } from "./year"

/**
 * The year switch, as a terminal's tab row: one tab per committee year, the
 * chosen one filled like the bar's active workspace, and what the selection
 * holds on the right.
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
		<Window
			title="kitty — committee years"
			enter={false}
			aria-label="Committee years"
			className="z-10 md:sticky md:top-[calc(var(--bar-h)+var(--gap-out)+var(--gap-in))]"
			bodyClassName="flex flex-wrap items-center gap-x-4 gap-y-2 p-3 md:px-4"
		>
			<Prompt
				path="~/committee"
				command="ls"
				className="shrink-0 pl-1"
			/>
			<ul
				aria-label="Filter by committee year"
				className="order-last flex w-full flex-wrap gap-1 sm:order-none sm:w-auto"
			>
				<li>
					<Tab
						active={selected === null}
						onClick={onSelectAll}
					>
						all
					</Tab>
				</li>
				{years.map((year) => (
					<li key={year}>
						<Tab
							active={selected === year}
							onClick={() => onSelect(year)}
							label={`Committee ${fullYear(year)}`}
						>
							{formatYear(year)}
						</Tab>
					</li>
				))}
			</ul>
			<p
				className="ml-auto shrink-0 pr-1 font-mono text-muted-foreground text-sm tabular-nums"
				aria-live="polite"
			>
				{summary}
			</p>
		</Window>
	)
}

function Tab({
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
				"flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-[calc(var(--radius)-4px)] px-2.5 font-mono text-sm tabular-nums outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-ring",
				active
					? "bg-accent font-semibold text-background"
					: "text-muted-foreground hover:bg-muted hover:text-foreground-light",
			)}
		>
			{children}
		</button>
	)
}

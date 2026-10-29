import { Search, X } from "lucide-react"
import { useId } from "react"

/**
 * The archive search: an ordinary search field (the placeholder is the one
 * `grep` nod). Searching always looks through Past.
 */
export function EventSearch({
	value,
	onChange,
	className,
}: {
	value: string
	onChange: (value: string) => void
	className?: string
}) {
	const id = useId()
	const hintId = useId()
	return (
		<div className={className}>
			<label htmlFor={id} className="sr-only">
				Search past events
			</label>
			<div className="flex h-12 items-center gap-2 rounded-(--radius) border-2 border-border bg-card pl-3 transition-colors duration-200 focus-within:border-accent md:h-14">
				<Search
					aria-hidden
					className="size-4 shrink-0 text-muted-foreground"
				/>
				<input
					id={id}
					type="search"
					value={value}
					onChange={(e) => onChange(e.target.value)}
					placeholder="grep past events…"
					aria-describedby={hintId}
					autoComplete="off"
					spellCheck={false}
					enterKeyHint="search"
					className="h-full min-w-0 flex-1 bg-transparent text-base text-foreground-light caret-accent outline-none placeholder:font-mono placeholder:text-muted-foreground placeholder:text-sm [&::-webkit-search-cancel-button]:hidden"
				/>
				{value && (
					<button
						type="button"
						onClick={() => onChange("")}
						aria-label="Clear search"
						className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:text-accent focus-visible:ring-2 focus-visible:ring-ring"
					>
						<X aria-hidden className="size-4" />
					</button>
				)}
			</div>
			<p
				id={hintId}
				className="mt-2 text-muted-foreground text-sm"
			>
				By title, room, date, or a year range like
				2019–2022.
			</p>
		</div>
	)
}

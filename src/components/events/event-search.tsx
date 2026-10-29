import { X } from "lucide-react"
import { useId } from "react"

/**
 * The archive filter, set as a shell prompt over a hairline: `~ ❯ grep`
 * and then whatever you type. The rule turns accent while focused.
 */
export function EventSearch({
	value,
	onChange,
}: {
	value: string
	onChange: (value: string) => void
}) {
	const id = useId()
	return (
		<div className="group/search relative flex items-center gap-3 border-border border-b pb-3 transition-colors duration-500 focus-within:border-accent">
			<label
				htmlFor={id}
				className="label shrink-0 text-muted-foreground"
			>
				<span className="text-accent">~ ❯</span> grep
			</label>
			<input
				id={id}
				type="search"
				value={value}
				onChange={(e) => onChange(e.target.value)}
				placeholder="title, room, year or 2019–2022"
				aria-label="Search past events by title, location, date or year range"
				autoComplete="off"
				spellCheck={false}
				className="min-w-0 flex-1 bg-transparent font-mono text-[0.9375rem] text-foreground-light caret-accent outline-none placeholder:text-muted-foreground/50 [&::-webkit-search-cancel-button]:hidden"
			/>
			{value && (
				<button
					type="button"
					onClick={() => onChange("")}
					aria-label="Clear search"
					className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border text-muted-foreground outline-none transition-colors hover:border-foreground-light hover:text-foreground-light focus-visible:ring-3 focus-visible:ring-ring/50"
				>
					<X className="size-3.5" />
				</button>
			)}
		</div>
	)
}

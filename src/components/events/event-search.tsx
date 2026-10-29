import { useId } from "react"

/**
 * The archive filter as a shell prompt: `~/events ❯ grep` and then whatever
 * you type, with a block caret. Searching always looks in Past.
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
		<div className="flex h-10 items-center gap-2 rounded-md border-2 border-border px-3 font-mono text-sm transition-colors duration-300 focus-within:border-accent">
			<label
				htmlFor={id}
				className="shrink-0 text-muted-foreground"
			>
				<span className="text-accent">~/events ❯</span>{" "}
				<span className="text-foreground">grep</span>
			</label>
			<input
				id={id}
				type="search"
				value={value}
				onChange={(e) => onChange(e.target.value)}
				placeholder="title, room or year"
				aria-label="Search past events by title, location, date or year range"
				autoComplete="off"
				spellCheck={false}
				className="min-w-0 flex-1 bg-transparent text-foreground-light caret-accent outline-none placeholder:text-muted-foreground/60 [&::-webkit-search-cancel-button]:hidden"
			/>
			{value && (
				<button
					type="button"
					onClick={() => onChange("")}
					aria-label="Clear search"
					className="shrink-0 cursor-pointer rounded-sm px-1 text-muted-foreground outline-none transition-colors hover:text-accent focus-visible:ring-2 focus-visible:ring-ring"
				>
					clear
				</button>
			)}
		</div>
	)
}

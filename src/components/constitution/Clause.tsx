import type { ReactNode } from "react"
import { cn } from "#/lib/utils"

/**
 * One numbered paragraph of the constitution. The number hangs in its own
 * mono column so the text keeps a clean left edge; a `head` clause (a
 * number and a short title, like "5.5.1 Auditor") is set as a subheading.
 */
export function Clause({
	n,
	head,
	children,
}: {
	n: string
	head?: boolean
	children: ReactNode
}) {
	// Roman sub-items, "(i)", "(ii)", nest under the clause before them.
	const sub = n.startsWith("(")
	return (
		<p
			className={cn(
				"clause grid",
				sub
					? "grid-cols-[2.75rem_1fr] gap-x-2 pl-[4.5rem] sm:pl-24"
					: "grid-cols-[3.75rem_1fr] gap-x-3 sm:grid-cols-[5rem_1fr] sm:gap-x-4",
				head &&
					"mt-10! font-medium text-foreground-light tracking-[-0.01em]",
			)}
		>
			<span
				className={cn(
					"label pt-[0.3em] normal-case tabular-nums",
					head ? "text-accent" : "text-muted-foreground/80",
				)}
			>
				{n}
			</span>
			<span>{children}</span>
		</p>
	)
}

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
				"clause grid items-baseline",
				sub
					? "grid-cols-[2.75rem_1fr] gap-x-2 pl-[4.5rem] sm:pl-[5.5rem]"
					: "grid-cols-[3.75rem_1fr] gap-x-3 sm:grid-cols-[4.5rem_1fr] sm:gap-x-4",
				head && "mt-8! font-semibold text-foreground-light",
			)}
		>
			<span
				className={cn(
					"font-mono text-[0.8125rem] tabular-nums",
					head
						? "text-foreground-light"
						: "text-muted-foreground",
				)}
			>
				{n}
			</span>
			<span>{children}</span>
		</p>
	)
}

import type { ReactNode } from "react"
import { cn } from "#/lib/utils"

/** Wrapper for inner pages: clears the fixed bar and sets the site gutter. */
export function PageLayout({
	children,
	className,
}: {
	children: ReactNode
	className?: string
}) {
	return (
		<main
			className={cn(
				"shell flex flex-col gap-12 pt-28 text-foreground md:gap-16 md:pt-36",
				className,
			)}
		>
			{children}
		</main>
	)
}

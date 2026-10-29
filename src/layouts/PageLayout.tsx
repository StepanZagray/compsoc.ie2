import type { ReactNode } from "react"
import { cn } from "#/lib/utils"

/** An inner page: one readable column with the site's side padding. */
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
				"mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pb-16 text-foreground md:gap-14 md:px-8 md:pb-24",
				className,
			)}
		>
			{children}
		</main>
	)
}

import type { ReactNode } from "react"
import { cn } from "#/lib/utils"

/** An inner page's workspace: its windows, tiled with the rice's gaps. */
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
				"mx-auto flex w-full max-w-[110rem] flex-col gap-(--gap-in) px-(--gap-out) text-foreground",
				className,
			)}
		>
			{children}
		</main>
	)
}

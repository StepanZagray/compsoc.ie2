import type { ReactNode } from "react"
import { useWorkspace } from "#/components/desktop/desktop"
import { cn } from "#/lib/utils"

/**
 * A page that is not a strip of windows yet: its windows stacked down the
 * workspace with the desktop's gap and gutter, scrolling vertically inside
 * the workspace (`main`), under the bar. Inside a `<Workspace>` it adds
 * nothing: the strip lays the windows out.
 */
export function PageLayout({
	children,
	className,
}: {
	children: ReactNode
	className?: string
}) {
	const workspace = useWorkspace()
	if (workspace) return <>{children}</>
	return (
		<div
			className={cn(
				"flex w-full flex-col gap-(--gap) p-(--gutter) text-foreground",
				className,
			)}
		>
			{children}
		</div>
	)
}

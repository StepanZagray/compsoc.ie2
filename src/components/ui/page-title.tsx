import type { ReactNode } from "react"
import { cn } from "#/lib/utils"
import { Prompt } from "./window"

/**
 * An inner page's heading: a small prompt line (the page's one shell nod),
 * the title, and a sentence saying what's here. `accent` and `index` are
 * accepted for older call sites and not shown.
 */
export function PageTitle({
	title,
	subtitle,
	command,
	aside,
	className,
}: {
	title: string
	accent?: string
	subtitle?: ReactNode
	index?: string
	command?: string
	aside?: ReactNode
	className?: string
}) {
	return (
		<header className={cn("pt-4 md:pt-10", className)}>
			{command && (
				<Prompt
					path={`~/${title.toLowerCase()}`}
					command={command}
				/>
			)}
			<h1 className="heading-1 mt-3 text-foreground-light md:mt-4">
				{title}
			</h1>
			{subtitle && (
				<p className="mt-4 max-w-2xl text-lg text-muted-foreground leading-relaxed">
					{subtitle}
				</p>
			)}
			{aside && <div className="mt-6">{aside}</div>}
		</header>
	)
}

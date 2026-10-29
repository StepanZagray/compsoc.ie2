import type { ReactNode } from "react"
import { cn } from "#/lib/utils"
import { Prompt, Window } from "./window"

/**
 * The window every inner page opens with: a terminal that has just run the
 * page's command, the page's name, and a line saying what's here.
 * `accent` and `index` are accepted for older call sites and not shown.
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
		<Window
			as="header"
			title={`kitty — ${command ?? title.toLowerCase()}`}
			enter={false}
			className={cn("intro-page", className)}
			bodyClassName="p-5 md:p-8"
		>
			<Prompt
				path={`~/${title.toLowerCase()}`}
				command={command}
			/>
			<h1 className="heading-1 mt-6 text-foreground-light md:mt-8">
				{title}
			</h1>
			{subtitle && (
				<p className="mt-4 max-w-2xl text-muted-foreground leading-relaxed md:text-lg">
					{subtitle}
				</p>
			)}
			{aside && <div className="mt-6">{aside}</div>}
		</Window>
	)
}

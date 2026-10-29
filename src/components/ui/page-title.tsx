import type { ReactNode } from "react"
import { cn } from "#/lib/utils"

/**
 * An inner page's heading, set like the front of a datasheet: a big wide
 * headline, a standfirst in plain prose, and optionally one mono line of real
 * data about the page (a count, a date, a place). A hairline closes it off.
 *
 * `accent`, `index` and `command` are accepted for older call sites and not
 * shown: inner pages have no prompt eyebrow.
 */
export function PageTitle({
	title,
	subtitle,
	meta,
	aside,
	className,
}: {
	title: ReactNode
	accent?: string
	subtitle?: ReactNode
	/** One short mono line of real data, e.g. "412 events since 2014". */
	meta?: ReactNode
	index?: string
	command?: string
	aside?: ReactNode
	className?: string
}) {
	return (
		<header
			className={cn(
				"border-border border-b pt-6 pb-8 md:pt-14 md:pb-12",
				className,
			)}
		>
			<h1 className="heading-1 max-w-[20ch] text-foreground-light">
				{title}
			</h1>
			{(subtitle || meta) && (
				<div className="mt-5 flex flex-col gap-4 md:mt-8 md:flex-row md:items-end md:justify-between md:gap-10">
					{subtitle && (
						<p className="max-w-[60ch] text-lg text-muted-foreground leading-relaxed md:text-xl">
							{subtitle}
						</p>
					)}
					{meta && (
						<p className="label shrink-0 text-muted-foreground tabular-nums md:pb-1 md:text-right">
							{meta}
						</p>
					)}
				</div>
			)}
			{aside && <div className="mt-6">{aside}</div>}
		</header>
	)
}

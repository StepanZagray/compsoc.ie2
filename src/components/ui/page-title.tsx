import type { CSSProperties, ReactNode } from "react"
import { cn } from "#/lib/utils"

/**
 * The editorial page header every inner page opens with: a row of terminal
 * metadata over a poster-sized title that rises out of its mask, with the
 * standfirst set in the right-hand columns. Plays each time a page mounts
 * (.page-enter in styles.css), so client-side navigation gets it too.
 *
 * `accent` is set after the title in the serif italic, on its own line.
 */
export function PageTitle({
	title,
	accent,
	subtitle,
	index,
	command,
	aside,
	className,
}: {
	title: string
	accent?: string
	subtitle?: ReactNode
	/** Section number shown in the metadata row, e.g. "02". */
	index?: string
	/** The shell command this page "ran", e.g. "ls ./events". */
	command?: string
	/** Optional extra content beside the standfirst (filters, counts). */
	aside?: ReactNode
	className?: string
}) {
	return (
		<header
			className={cn(
				"page-enter w-full border-border border-b pb-10 md:pb-14",
				className,
			)}
		>
			<div className="label fade-up flex items-center justify-between gap-4 border-border border-b pb-4 text-muted-foreground">
				<span>
					{index ? `(${index})` : null}{" "}
					<span className="text-foreground">{title}</span>
				</span>
				{command && (
					<span className="truncate">
						<span className="text-accent">~ ❯</span>{" "}
						{command}
					</span>
				)}
			</div>
			<h1 className="display mt-10 text-[clamp(3.5rem,12vw,12.5rem)] text-foreground-light md:mt-14">
				<span className="line-mask rise">
					<span>{title}</span>
				</span>
				{accent && (
					<span className="line-mask rise">
						<span
							className="display-accent text-balance text-accent"
							style={{ "--i": 1 } as CSSProperties}
						>
							{accent}
						</span>
					</span>
				)}
			</h1>
			{(subtitle || aside) && (
				<div className="fade-up mt-10 grid gap-6 md:mt-14 md:grid-cols-12">
					{subtitle && (
						<p className="max-w-xl text-lg text-muted-foreground leading-relaxed md:col-span-6 md:col-start-7 md:text-xl">
							{subtitle}
						</p>
					)}
					{aside && (
						<div className="md:col-span-6 md:col-start-7">
							{aside}
						</div>
					)}
				</div>
			)}
		</header>
	)
}

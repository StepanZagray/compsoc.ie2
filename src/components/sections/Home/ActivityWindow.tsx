import type { CSSProperties } from "react"
import { Prompt, Window } from "#/components/ui/window"
import { cn } from "#/lib/utils"

/**
 * btop for the society: events hosted each calendar year, as bars. Real
 * numbers from the events snapshot at build time. The current year is still
 * running, so its bar is drawn hollow.
 */
export function ActivityWindow({
	className,
	style,
}: {
	className?: string
	style?: CSSProperties
}) {
	const years = __EVENT_STATS__.perYear
	const max = Math.max(...years.map((y) => y.count))
	const busiest = years.reduce((a, b) =>
		b.count > a.count ? b : a,
	)
	return (
		<Window
			title="btop — events per year"
			enter={false}
			className={className}
			style={style}
			bodyClassName="flex h-full flex-col p-5 font-mono text-sm md:p-6"
		>
			<Prompt command="btop --events" />
			<div className="mt-4 flex items-baseline justify-between text-muted-foreground text-xs">
				<span>events / year</span>
				<span>
					peak{" "}
					<span className="text-foreground">
						{busiest.count}
					</span>{" "}
					in {busiest.year}
				</span>
			</div>
			<figure className="mt-3 flex min-h-32 flex-1 flex-col">
				<div
					className="flex flex-1 items-end gap-1"
					role="img"
					aria-label={`Events per year: ${years.map((y) => `${y.year}: ${y.count}`).join(", ")}`}
				>
					{years.map(({ year, count }) => (
						<div
							key={year}
							title={`${year}: ${count} events`}
							className={cn(
								"flex-1 rounded-t-[3px]",
								year === __BUILD_YEAR__
									? "border-2 border-accent/70 border-b-0"
									: "bg-accent",
							)}
							style={{ height: `${(count / max) * 100}%` }}
						/>
					))}
				</div>
				<figcaption className="mt-1.5 flex gap-1 border-border border-t pt-1.5 text-[0.625rem] text-muted-foreground">
					{years.map(({ year }) => (
						<span key={year} className="flex-1 text-center">
							’{String(year).slice(2)}
						</span>
					))}
				</figcaption>
			</figure>
		</Window>
	)
}

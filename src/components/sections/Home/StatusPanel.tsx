import type { CSSProperties } from "react"
import { NumberOfCommitteeMembers } from "#/services/committee-size"

const format = new Intl.NumberFormat("en-IE")

/** Eight block heights, lowest to highest, like `spark`. */
const BLOCKS = "▁▂▃▄▅▆▇█"

const rows: Array<[string, string]> = [
	["uptime", `${__BUILD_YEAR__ - 1977} years`],
	["members", format.format(1388)],
	["committee", NumberOfCommitteeMembers],
	[
		"events",
		`${__EVENT_STATS__.total} since ${__EVENT_STATS__.since}`,
	],
	["host", "Áras na Mac Léinn"],
]

/**
 * The hero's readout: fastfetch-style key/value rows, then the events hosted
 * each year as a block-glyph sparkline. Real numbers, from the build.
 * The current year is partial, so it's drawn dimmer.
 */
export function StatusPanel({
	className,
	style,
}: {
	className?: string
	style?: CSSProperties
}) {
	const years = __EVENT_STATS__.perYear
	const max = Math.max(...years.map((y) => y.count))
	return (
		<div
			className={`font-mono text-[0.75rem] leading-[1.75] ${className ?? ""}`}
			style={style}
		>
			<p className="flex items-center justify-between border-border border-b pb-2 text-muted-foreground">
				<span>
					<span className="text-accent">compsoc</span>
					@galway
				</span>
				<span className="flex items-center gap-1.5">
					<span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px] shadow-emerald-400/70" />
					online
				</span>
			</p>
			<dl className="mt-2 grid grid-cols-[6.5rem_1fr]">
				{rows.map(([key, value]) => (
					<div key={key} className="contents">
						<dt className="text-accent">{key}</dt>
						<dd className="truncate text-foreground">
							{value}
						</dd>
					</div>
				))}
			</dl>
			<figure className="mt-3 border-border border-t pt-3">
				<figcaption className="flex justify-between text-muted-foreground">
					<span>events / year</span>
					<span>
						{years[0]?.year}–{years.at(-1)?.year}
					</span>
				</figcaption>
				<div
					className="mt-1 flex text-[1.5rem] leading-none tracking-[0.06em]"
					role="img"
					aria-label={`Events per year: ${years.map((y) => `${y.year}: ${y.count}`).join(", ")}`}
				>
					{years.map(({ year, count }, i) => (
						<span
							key={year}
							title={`${year}: ${count}`}
							className={
								year === __BUILD_YEAR__
									? "text-accent/45"
									: "text-accent"
							}
							style={{ "--row": 4 + i } as CSSProperties}
						>
							<span className="intro-print">
								{
									BLOCKS[
										Math.max(
											0,
											Math.round(
												(count / max) * (BLOCKS.length - 1),
											),
										)
									]
								}
							</span>
						</span>
					))}
				</div>
			</figure>
		</div>
	)
}

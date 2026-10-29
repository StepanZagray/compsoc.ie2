import {
	type CSSProperties,
	useEffect,
	useRef,
} from "react"
import { CountUp } from "#/components/ui/count-up"
import { useActiveSection } from "#/contexts/active-section"
import { useWindowEnter } from "#/hooks/useWindowEnter"
import { NumberOfCommitteeMembers } from "#/services/committee-size"
import { SectionHead } from "./AboutSection"

const metrics = [
	{
		value: __BUILD_YEAR__ - 1977,
		label: "Years running",
		note: "Since 1977",
	},
	{ value: 1388, label: "Members", note: "And counting" },
	{
		value: Number(NumberOfCommitteeMembers),
		label: "Committee",
		note: "All volunteers",
	},
	{
		value: __EVENT_STATS__.total,
		label: "Events",
		note: `Since ${__EVENT_STATS__.since}`,
	},
]

const at = (i: number) => ({ "--i": i }) as CSSProperties

/**
 * The society in numbers, set big, each hanging off a hairline; then the
 * award, as a feature row.
 */
const InfographicSection = () => {
	const sectionRef = useRef<HTMLElement>(null)
	const { registerSection } = useActiveSection()

	useEffect(
		() => registerSection("stats", sectionRef),
		[registerSection],
	)
	useWindowEnter(sectionRef, 0.12)

	return (
		<section
			ref={sectionRef}
			className="reveal shell w-full pt-24 md:pt-40"
		>
			<SectionHead
				index="03"
				title="In numbers"
				command="compsoc --stats"
			/>

			<dl className="mt-12 grid grid-cols-2 md:mt-20 lg:grid-cols-4">
				{metrics.map(({ value, label, note }, i) => (
					<div
						key={label}
						className="fade-up flex flex-col border-border border-l py-2 pr-4 pl-4 md:pl-6 max-lg:[&:nth-child(n+3)]:mt-10"
						style={at(i)}
					>
						<dt className="label text-muted-foreground">
							{label}
						</dt>
						<dd className="display mt-6 text-[clamp(3rem,7vw,7.5rem)] text-foreground-light tabular-nums tracking-[-0.06em] md:mt-10">
							<CountUp value={value} />
						</dd>
						<dd className="label mt-4 text-muted-foreground">
							{note}
						</dd>
					</div>
				))}
			</dl>

			<div className="mt-20 grid gap-8 border-border border-t pt-8 md:mt-28 md:grid-cols-12 md:gap-6">
				<p className="label fade-up text-accent md:col-span-3">
					★ BICS National Awards 2025
				</p>
				<h3 className="display text-[clamp(2.5rem,5.5vw,5.5rem)] text-foreground-light md:col-span-5">
					<span className="line-mask rise">
						<span>Best</span>
					</span>
					<span className="line-mask rise">
						<span
							className="display-accent text-accent"
							style={at(1)}
						>
							Intervarsity
						</span>
					</span>
				</h3>
				<p
					className="fade-up max-w-sm self-end text-muted-foreground leading-relaxed md:col-span-4"
					style={at(2)}
				>
					Awarded for the Capture the Flag intervarsity we
					hosted: a hacking competition between college
					teams, with every challenge written by our
					committee.
				</p>
			</div>
		</section>
	)
}

export default InfographicSection

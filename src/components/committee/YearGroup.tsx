import { type CSSProperties, useRef } from "react"
import { SectionHead } from "#/components/sections/Home/AboutSection"
import { useWindowEnter } from "#/hooks/useWindowEnter"
import { cn } from "#/lib/utils"
import type { CommitteeYear } from "#/services/committee"
import { MemberCard } from "./MemberCard"
import { formatYear, fullYear } from "./year"

const at = (i: number) => ({ "--i": i }) as CSSProperties

/**
 * One committee year: a running head, the year set large in the left column
 * (sticky on wide screens), and the members as a portrait grid on the right.
 * Years where members wrote bios get wider columns so the text can breathe.
 */
export function YearGroup({
	year,
	index,
	current,
	defaultPhoto,
}: {
	year: CommitteeYear
	/** Position in the archive, for the running head. */
	index: number
	/** Whether this is the sitting committee. */
	current: boolean
	defaultPhoto: string
}) {
	const headRef = useRef<HTMLDivElement>(null)
	const yearRef = useRef<HTMLDivElement>(null)
	useWindowEnter(headRef, 0.2)
	useWindowEnter(yearRef, 0.2)

	const members = year.committee ?? []
	const hasBios = members.some((person) =>
		person.bio?.trim(),
	)
	const columns = hasBios ? 3 : 4

	return (
		<section
			aria-label={`Committee ${fullYear(year.year)}`}
			className="flex flex-col"
		>
			<div ref={headRef} className="reveal">
				<SectionHead
					index={String(index).padStart(2, "0")}
					title={`Committee ${formatYear(year.year)}`}
					command={`ls ./committee/${year.year}`}
				/>
			</div>

			<div className="mt-10 grid gap-10 md:mt-14 md:grid-cols-12 md:gap-6">
				<div className="md:col-span-3">
					<div
						ref={yearRef}
						className="reveal md:sticky md:top-28"
					>
						<p className="display text-[clamp(3.5rem,7vw,7rem)] text-foreground-light tabular-nums tracking-[-0.06em]">
							<span className="line-mask rise">
								<span style={at(0)}>
									{formatYear(year.year)}
								</span>
							</span>
						</p>
						<p
							className="label fade-up mt-5 text-muted-foreground"
							style={at(1)}
						>
							{current ? (
								<span className="text-accent">
									● Sitting committee
								</span>
							) : (
								"Past committee"
							)}
							<br />
							{String(members.length).padStart(2, "0")}{" "}
							members
						</p>
					</div>
				</div>

				<div
					className={cn(
						"grid grid-cols-2 gap-x-4 gap-y-12 sm:grid-cols-3 md:col-span-9 md:gap-x-5 md:gap-y-16",
						columns === 4 && "lg:grid-cols-4",
					)}
				>
					{members.map((person, i) => (
						<MemberCard
							key={`${person.name}-${person.position}`}
							person={person}
							index={i + 1}
							defaultPhoto={defaultPhoto}
							stagger={i % columns}
						/>
					))}
				</div>
			</div>
		</section>
	)
}

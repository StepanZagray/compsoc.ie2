import { cn } from "#/lib/utils"
import type { CommitteeYear } from "#/services/committee"
import { MemberCard } from "./MemberCard"
import { fullYear } from "./year"

/**
 * One committee year: a heading with the member count, then the members as
 * cards. Years where members wrote bios get fewer, wider columns so the text
 * can breathe.
 */
export function YearGroup({
	year,
	current,
	defaultPhoto,
}: {
	year: CommitteeYear
	/** Whether this is the sitting committee. */
	current: boolean
	defaultPhoto: string
}) {
	const members = year.committee ?? []
	const hasBios = members.some((person) =>
		person.bio?.trim(),
	)
	const headingId = `committee-${year.year}`

	return (
		<section
			aria-labelledby={headingId}
			className="flex flex-col gap-5 md:gap-6"
		>
			<div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-border border-b-2 pb-3">
				<h2
					id={headingId}
					className="heading-2 text-foreground-light"
				>
					Committee {fullYear(year.year)}
				</h2>
				<p className="font-mono text-muted-foreground text-sm tabular-nums">
					{current && (
						<span className="text-accent">current · </span>
					)}
					{members.length} members
				</p>
			</div>

			<ul
				className={cn(
					"grid gap-3 md:gap-4",
					hasBios
						? "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
						: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
				)}
			>
				{members.map((person) => (
					<MemberCard
						key={`${person.name}-${person.position}`}
						person={person}
						defaultPhoto={defaultPhoto}
						wide={hasBios}
					/>
				))}
			</ul>
		</section>
	)
}

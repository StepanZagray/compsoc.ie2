import { cn } from "#/lib/utils"
import type { CommitteeYear } from "#/services/committee"
import { MemberCard } from "./MemberCard"
import { fullYear } from "./year"

/**
 * One committee year: the year as a wide heading on a hairline, with the
 * member count in mono, then the members in a plain grid. Years where
 * members wrote bios get fewer, wider columns so the text can breathe.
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
			className="flex flex-col gap-6 md:gap-8"
		>
			<div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-border border-b pb-4">
				<h2
					id={headingId}
					className="heading-2 text-foreground-light tabular-nums"
				>
					<span className="sr-only">Committee </span>
					{fullYear(year.year)}
				</h2>
				<p className="label text-muted-foreground tabular-nums">
					{current && (
						<span className="text-accent">
							Sitting committee ·{" "}
						</span>
					)}
					{members.length} members
				</p>
			</div>

			<ul
				className={cn(
					"grid gap-x-4 gap-y-8 md:gap-x-6 md:gap-y-10",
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

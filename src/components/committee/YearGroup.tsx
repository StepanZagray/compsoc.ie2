import { Prompt, Window } from "#/components/ui/window"
import { cn } from "#/lib/utils"
import type { CommitteeYear } from "#/services/committee"
import { MemberCard } from "./MemberCard"
import { fullYear } from "./year"

/**
 * One committee year: a header terminal that has just listed the year, then
 * the members tiled under it as small viewer windows. Years where members
 * wrote bios get fewer, wider columns so the text can breathe.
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
	const withPhotos = members.filter(
		(person) =>
			(person.photo?.trim() || defaultPhoto) !==
			defaultPhoto,
	).length

	return (
		<section
			aria-label={`Committee ${fullYear(year.year)}`}
			className="flex flex-col gap-(--gap-in)"
		>
			<Window
				title={`kitty — ls ./committee/${year.year}`}
				bodyClassName="flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between md:px-6"
			>
				<div>
					<Prompt
						path="~/committee"
						command={`ls ./${year.year}`}
					/>
					<h2 className="heading-2 mt-4 text-foreground-light">
						Committee {fullYear(year.year)}
					</h2>
				</div>
				<dl className="grid grid-cols-[auto_auto] justify-start gap-x-4 font-mono text-sm sm:justify-end">
					<dt className="text-muted-foreground">status</dt>
					<dd className="text-foreground">
						{current
							? "sitting committee"
							: "past committee"}
					</dd>
					<dt className="text-muted-foreground">members</dt>
					<dd className="text-foreground tabular-nums">
						{members.length}
						<span className="text-muted-foreground">
							{" "}
							· {withPhotos} with photos
						</span>
					</dd>
				</dl>
			</Window>

			<ul
				className={cn(
					"grid grid-cols-2 gap-(--gap-in) sm:grid-cols-3",
					hasBios
						? "lg:grid-cols-3 xl:grid-cols-4"
						: "md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
				)}
			>
				{members.map((person) => (
					<MemberCard
						key={`${person.name}-${person.position}`}
						person={person}
						defaultPhoto={defaultPhoto}
					/>
				))}
			</ul>
		</section>
	)
}

import { cn } from "#/lib/utils"
import type {
	Person,
	SocialLink,
} from "#/services/committee"
import { resolvePhoto } from "#/services/committee-photos"

/**
 * One committee member as a plain card: a square portrait, then name and
 * role. Members who wrote a bio get it under their name, and their links as
 * small mono links.
 *
 * Most members never sent a photo; for them the square shows their initials
 * on the muted fill, so a wall of them still reads calmly.
 *
 * In a year with bios the card is `wide`: on phones it lies on its side,
 * portrait to the left, so the bio gets a readable line length.
 */
export function MemberCard({
	person,
	defaultPhoto,
	wide = false,
}: {
	person: Person
	defaultPhoto: string
	wide?: boolean
}) {
	const photoPath = person.photo?.trim() || defaultPhoto
	const hasPhoto = photoPath !== defaultPhoto
	const bio = person.bio?.trim()
	const links = person.social_links ?? []

	return (
		<li
			className={cn(
				"flex flex-col overflow-hidden rounded-(--radius) border-2 border-border bg-card",
				wide && "max-sm:flex-row",
			)}
		>
			<div
				className={cn(
					"aspect-square overflow-hidden bg-muted/60",
					wide &&
						"max-sm:w-28 max-sm:shrink-0 max-sm:self-start max-sm:rounded-br-md max-sm:border-border max-sm:border-r-2 max-sm:border-b-2",
				)}
			>
				{hasPhoto ? (
					<img
						src={resolvePhoto(photoPath)}
						alt={person.name}
						width={400}
						height={500}
						loading="lazy"
						decoding="async"
						className="h-full w-full object-cover object-[center_25%]"
					/>
				) : (
					<div
						role="img"
						aria-label={`${person.name} (no photo)`}
						className="flex h-full items-center justify-center"
					>
						<span
							aria-hidden
							className="font-mono text-2xl text-muted-foreground/70 md:text-3xl"
						>
							{initials(person.name)}
						</span>
					</div>
				)}
			</div>

			<div
				className={cn(
					"flex min-w-0 flex-1 flex-col border-border border-t-2 p-3 md:p-4",
					wide && "max-sm:border-t-0",
				)}
			>
				<h3 className="font-medium text-[0.9375rem] text-foreground-light leading-snug">
					{person.name}
				</h3>
				<p className="mt-1 text-muted-foreground text-sm leading-snug">
					{person.position}
				</p>
				{bio && (
					<p className="mt-3 whitespace-pre-line text-muted-foreground text-sm leading-relaxed">
						{bio}
					</p>
				)}
				{links.length > 0 && (
					<ul className="mt-auto flex flex-wrap gap-x-4 pt-2 font-mono text-xs">
						{links.map((link) => (
							<SocialItem key={linkKey(link)} link={link} />
						))}
					</ul>
				)}
			</div>
		</li>
	)
}

function linkKey(link: SocialLink) {
	const icon = Object.keys(link)[0]
	return `${icon}-${link[icon]}`
}

function SocialItem({ link }: { link: SocialLink }) {
	const icon = Object.keys(link)[0]
	const url = link[icon]
	const kind = icon.toLowerCase()
	const label = kind.includes("github")
		? "github"
		: kind.includes("linkedin")
			? "linkedin"
			: "website"
	return (
		<li>
			<a
				href={url}
				target="_blank"
				rel="noopener noreferrer"
				className="inline-flex min-h-11 items-center text-foreground underline decoration-border underline-offset-4 outline-none transition-colors duration-300 hover:text-accent hover:decoration-accent focus-visible:ring-2 focus-visible:ring-ring"
			>
				{label}
			</a>
		</li>
	)
}

/** "Seán Kelly" -> "SK". */
function initials(name: string) {
	const parts = name.split(/\s+/).filter(Boolean)
	const first = parts[0]?.[0] ?? ""
	const last =
		parts.length > 1 ? parts[parts.length - 1][0] : ""
	return (first + last).toUpperCase()
}

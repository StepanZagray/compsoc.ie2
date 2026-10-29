import { Window } from "#/components/ui/window"
import type {
	Person,
	SocialLink,
} from "#/services/committee"
import { resolvePhoto } from "#/services/committee-photos"

/**
 * One committee member as a small image-viewer window: the 4:5 portrait,
 * then the name and, in the terminal voice, the role. Members who wrote a
 * bio get it under their name, and their links as plain mono rows.
 *
 * Most members never sent a photo; for them the frame shows their initials
 * and home directory on the muted fill, the way a viewer shows a file it
 * has nothing to render for, so a wall of them still reads as one system.
 */
export function MemberCard({
	person,
	defaultPhoto,
}: {
	person: Person
	defaultPhoto: string
}) {
	const photoPath = person.photo?.trim() || defaultPhoto
	const hasPhoto = photoPath !== defaultPhoto
	const bio = person.bio?.trim()
	const links = person.social_links ?? []
	const user = handle(person.name)

	return (
		<Window
			as="li"
			title={
				hasPhoto
					? `imv — ${user}.jpg`
					: `kitty — finger ${user}`
			}
			className="group/member"
			bodyClassName="flex flex-col"
		>
			<div className="relative aspect-4/5 overflow-hidden rounded-t-[calc(var(--radius)-2px)] bg-muted/60">
				{hasPhoto ? (
					<img
						src={resolvePhoto(photoPath)}
						alt={person.name}
						width={400}
						height={500}
						loading="lazy"
						decoding="async"
						className="h-full w-full object-cover transition-transform duration-700 ease-(--ease-quint) group-hover/member:scale-[1.03] motion-reduce:transition-none"
					/>
				) : (
					<div
						role="img"
						aria-label={`${person.name} (no photo)`}
						className="flex h-full flex-col items-center justify-center gap-2 font-mono"
					>
						<span
							aria-hidden
							className="text-3xl text-muted-foreground/70 tracking-wide transition-colors duration-300 group-hover/member:text-foreground md:text-4xl"
						>
							{initials(person.name)}
						</span>
					</div>
				)}
				<span
					aria-hidden
					className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate rounded-sm bg-background/85 px-1.5 py-0.5 font-mono text-[0.6875rem] text-muted-foreground backdrop-blur-sm"
				>
					{hasPhoto ? `${user}.jpg` : `~/${user}`}
				</span>
			</div>

			<div className="flex flex-1 flex-col border-border border-t-2 p-3 md:p-3.5">
				<h3 className="font-medium text-[0.9375rem] text-foreground-light leading-snug tracking-[-0.01em]">
					{person.name}
				</h3>
				<p className="mt-1 font-mono text-muted-foreground text-xs leading-snug">
					{person.position}
				</p>
				{bio && (
					<p className="mt-3 whitespace-pre-line text-[0.8125rem] text-muted-foreground leading-relaxed md:text-sm">
						{bio}
					</p>
				)}
				{links.length > 0 && (
					<ul className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-3 font-mono text-xs">
						{links.map((link) => (
							<SocialItem key={linkKey(link)} link={link} />
						))}
					</ul>
				)}
			</div>
		</Window>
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
				className="text-foreground underline decoration-border underline-offset-4 outline-none transition-colors duration-300 hover:text-accent hover:decoration-accent focus-visible:ring-2 focus-visible:ring-ring"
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

/** "Seán Kelly" -> "skelly". */
function handle(name: string) {
	const ascii = name
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.toLowerCase()
		.replace(/[^a-z\s-]/g, "")
	const parts = ascii.split(/[\s-]+/).filter(Boolean)
	if (parts.length === 0) return "member"
	const surname =
		parts.length > 1 ? parts[parts.length - 1] : ""
	return `${parts[0][0]}${surname}`
}

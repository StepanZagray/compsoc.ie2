import { type CSSProperties, useRef } from "react"
import { useWindowEnter } from "#/hooks/useWindowEnter"
import type {
	Person,
	SocialLink,
} from "#/services/committee"
import { resolvePhoto } from "#/services/committee-photos"

/**
 * One committee member as a figure: a 4:5 portrait that opens like a shutter
 * when it scrolls in, then the name, the role in the terminal voice, and the
 * bio when the member wrote one.
 *
 * Most members never sent a photo; for them the frame becomes a monogram
 * tile on a dotted ground with a home-directory caption, so a wall of them
 * reads as a deliberate system rather than a row of missing images.
 */
export function MemberCard({
	person,
	index,
	defaultPhoto,
	stagger,
}: {
	person: Person
	/** 1-based position in the year, shown as the figure number. */
	index: number
	defaultPhoto: string
	/** Delay step for the shutter, so a row opens left to right. */
	stagger: number
}) {
	const ref = useRef<HTMLElement>(null)
	useWindowEnter(ref, 0.2)

	const photoPath = person.photo?.trim() || defaultPhoto
	const hasPhoto = photoPath !== defaultPhoto
	const bio = person.bio?.trim()
	const links = person.social_links ?? []

	return (
		<article
			ref={ref}
			className="reveal group/member flex flex-col"
		>
			<div
				className="shutter relative aspect-[4/5] overflow-hidden rounded-sm bg-muted"
				style={{ "--i": stagger } as CSSProperties}
			>
				{hasPhoto ? (
					<img
						src={resolvePhoto(photoPath)}
						alt={person.name}
						width={400}
						height={500}
						loading="lazy"
						decoding="async"
						className="h-full w-full object-cover contrast-[1.05] grayscale-[0.85] transition-[filter,scale] duration-1000 ease-(--ease-out-expo) group-hover/member:scale-[1.03] group-hover/member:grayscale-0 motion-reduce:transition-none"
					/>
				) : (
					<Monogram name={person.name} />
				)}
				<span className="label absolute top-2.5 left-2.5 rounded-xs bg-background/75 px-1.5 py-0.5 text-foreground-light/85">
					{String(index).padStart(2, "0")}
				</span>
			</div>

			<h3 className="mt-4 font-medium text-[1.0625rem] text-foreground-light leading-tight tracking-[-0.015em]">
				{person.name}
			</h3>
			<p className="label mt-2 text-muted-foreground">
				{person.position}
			</p>
			{bio && (
				<p className="mt-4 whitespace-pre-line text-muted-foreground text-sm leading-relaxed">
					{bio}
				</p>
			)}
			{links.length > 0 && (
				<ul className="label mt-4 flex flex-wrap gap-x-4 gap-y-2">
					{links.map((link) => (
						<SocialItem key={linkKey(link)} link={link} />
					))}
				</ul>
			)}
		</article>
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
		? "GitHub"
		: kind.includes("linkedin")
			? "LinkedIn"
			: "Website"
	return (
		<li>
			<a
				href={url}
				target="_blank"
				rel="noopener noreferrer"
				className="text-foreground text-link transition-colors duration-300 hover:text-accent"
			>
				{label} ↗
			</a>
		</li>
	)
}

/** "Seán Kelly" -> "SK"; "Seán Kelly" -> "~/skelly". */
function initials(name: string) {
	const parts = name.split(/\s+/).filter(Boolean)
	const first = parts[0]?.[0] ?? ""
	const last =
		parts.length > 1 ? parts[parts.length - 1][0] : ""
	return (first + last).toUpperCase()
}

function handle(name: string) {
	const ascii = name
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.toLowerCase()
		.replace(/[^a-z\s-]/g, "")
	const parts = ascii.split(/[\s-]+/).filter(Boolean)
	if (parts.length === 0) return "~/member"
	const surname =
		parts.length > 1 ? parts[parts.length - 1] : ""
	return `~/${parts[0][0]}${surname}`
}

const DOTS: CSSProperties = {
	backgroundImage:
		"radial-gradient(circle at center, color-mix(in oklab, var(--foreground) 14%, transparent) 0.75px, transparent 1.25px)",
	backgroundSize: "9px 9px",
	backgroundPosition: "4px 4px",
}

/** The stand-in portrait: initials set large on a dotted ground. */
function Monogram({ name }: { name: string }) {
	return (
		<div
			role="img"
			aria-label={`${name} (no photo)`}
			className="absolute inset-0 flex items-center justify-center"
		>
			<div
				aria-hidden
				className="absolute inset-0 opacity-70 transition-opacity duration-700 group-hover/member:opacity-100"
				style={DOTS}
			/>
			<span
				aria-hidden
				className="display relative text-[clamp(3.25rem,6vw,5.5rem)] text-foreground/20 tracking-[-0.06em] transition-colors duration-500 group-hover/member:text-foreground-light"
			>
				{initials(name)}
			</span>
			<span
				aria-hidden
				className="label absolute bottom-3 left-3 text-muted-foreground/70 normal-case tracking-normal"
			>
				{handle(name)}
			</span>
		</div>
	)
}

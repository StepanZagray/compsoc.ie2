import { Fragment } from "react"

const topics = [
	"Linux workshops",
	"Capture the Flag",
	"Programming",
	"Hardware",
	"Sysadmin",
	"Self-hosted services",
	"Intervarsities",
	"Talks",
]

/**
 * A ticker of what we do, between the hero and About. Two copies of the list
 * sit in the track, which slides by one copy and loops; hovering pauses it.
 */
const MarqueeSection = () => {
	const items = topics.map((topic) => (
		<Fragment key={topic}>
			<span className="display whitespace-nowrap text-[clamp(2rem,4.8vw,4.5rem)] text-foreground-light">
				{topic}
			</span>
			<Asterisk className="mx-[0.4em] size-[clamp(1.25rem,2.6vw,2.5rem)] shrink-0 text-accent" />
		</Fragment>
	))
	return (
		<section
			className="marquee w-full overflow-hidden border-border border-y py-5 md:py-7"
			aria-label="What we do"
		>
			<p className="sr-only">{topics.join(", ")}</p>
			<div
				className="marquee-track flex w-max items-center"
				aria-hidden
			>
				<div className="flex items-center">{items}</div>
				<div className="flex items-center">{items}</div>
			</div>
		</section>
	)
}

export default MarqueeSection

/** A six-armed asterisk, drawn: the glyph falls back to a colour emoji on some systems. */
function Asterisk({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 24 24"
			className={className}
			aria-hidden
			fill="none"
			stroke="currentColor"
			strokeWidth="2.25"
			strokeLinecap="round"
		>
			<path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7" />
		</svg>
	)
}

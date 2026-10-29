import { Fragment } from "react"
import { Sparkle } from "#/components/ui/sparkle"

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
			<Sparkle className="mx-[0.5em] size-[clamp(1.25rem,2.4vw,2.25rem)] text-accent" />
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

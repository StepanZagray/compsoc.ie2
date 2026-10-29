import { Link } from "@tanstack/react-router"
import type { ReactNode } from "react"
import uog from "#/assets/img/university/UoG.jpg?format=webp&w=640;1024;1600&as=img"
import uog2 from "#/assets/img/university/UoG2.jpg?format=webp&w=640;1024;1600&as=img"
import uog3 from "#/assets/img/university/UoG3.jpg?format=webp&w=480;768;1000&as=img"
import uog4 from "#/assets/img/university/UoG4.jpg?format=webp&w=480;768;1000&as=img"
import { Prompt, Window } from "#/components/ui/window"
import { cn } from "#/lib/utils"

type Picture = {
	src: string
	srcset?: string
	w: number
	h: number
}

const WIDE =
	"(min-width: 1024px) 66vw, (min-width: 768px) 50vw, 100vw"
const NARROW =
	"(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"

/**
 * About is a workspace of small terminals `cat`-ing each part of the story,
 * tiled with image-viewer windows of the campus.
 */
const AboutSection = () => (
	<div
		id="about"
		className="mx-auto mt-(--gap-in) grid w-full max-w-[110rem] scroll-mt-20 grid-cols-1 gap-(--gap-in) px-(--gap-out) md:grid-cols-2 lg:grid-cols-3"
	>
		<Terminal file="who-we-are.md" title="Who we are">
			CompSoc is University of Galway's Computer and
			Networking Society. We host events for everything
			computing related, from setting up your own blog to
			system administration and programming tutorials, and
			run a number of services on our own servers for our
			members. Formally established in 1977, when the
			University was still UCG, it's the oldest
			computer-related society in Ireland, though many
			alumni believe it goes back further still.
		</Terminal>
		<Viewer
			picture={uog2}
			name="campus-aerial.jpg"
			sizes={WIDE}
			alt="University of Galway campus from the air"
			className="lg:col-span-2"
		/>

		<Viewer
			picture={uog3}
			name="blossom.jpg"
			sizes={NARROW}
			alt="Cherry blossom on campus at night"
			className="hidden lg:block"
		/>
		<Terminal file="mission.md" title="Our mission">
			To foster a love of all things technology at
			University of Galway, through workshops on Linux,
			hardware, programming and more. In the words of our
			aims: to "promote and increase awareness of electronic
			communication and related computer systems, a forum to
			discuss and gain experience in computer networking and
			systems and to help educate people in the usage of
			Internet utilities and resources".
		</Terminal>
		<Viewer
			picture={uog4}
			name="grounds.jpg"
			sizes={NARROW}
			alt="University of Galway grounds"
		/>

		<Viewer
			picture={uog}
			name="quadrangle.jpg"
			sizes={WIDE}
			alt="The Quadrangle, University of Galway"
			className="max-md:order-last lg:col-span-2"
		/>
		<Terminal
			file="constitution.md"
			title="Our constitution"
		>
			Everything we do is set down in{" "}
			<Link
				className="text-accent underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent"
				to="/constitution/"
			>
				the CompSoc constitution
			</Link>
			, as ratified by the USCG (the University Societies
			Coordination Group) on 27th May, 2022.
		</Terminal>
	</div>
)

/** A terminal that has just run `cat <file>`, rendered the way glow shows markdown. */
function Terminal({
	file,
	title,
	children,
}: {
	file: string
	title: string
	children: ReactNode
}) {
	return (
		<Window
			title={`kitty — cat ${file}`}
			as="article"
			bodyClassName="p-5 md:p-6"
		>
			<Prompt command={`cat ${file}`} />
			<h2 className="heading-2 mt-5 text-foreground-light">
				<span className="font-mono text-accent" aria-hidden>
					##{" "}
				</span>
				{title}
			</h2>
			<p className="mt-3 text-[0.9375rem] text-muted-foreground leading-relaxed">
				{children}
			</p>
		</Window>
	)
}

/** An image viewer window (imv): the picture, and its file name in a corner. */
export function Viewer({
	picture,
	name,
	sizes,
	alt,
	className,
}: {
	picture: Picture
	name: string
	sizes: string
	alt: string
	className?: string
}) {
	return (
		<Window
			title={`imv — ${name}`}
			as="figure"
			className={cn(
				"group/image aspect-4/3 md:aspect-auto md:min-h-72",
				className,
			)}
			bodyClassName="relative overflow-hidden rounded-[calc(var(--radius)-2px)]"
		>
			<img
				src={picture.src}
				srcSet={picture.srcset}
				sizes={sizes}
				width={picture.w}
				height={picture.h}
				alt={alt}
				loading="lazy"
				decoding="async"
				className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-(--ease-quint) group-hover/image:scale-[1.03] motion-reduce:transition-none"
			/>
			<figcaption
				className="absolute bottom-3 left-3 rounded-sm bg-background/85 px-2 py-0.5 font-mono text-muted-foreground text-xs backdrop-blur-sm"
				aria-hidden
			>
				{name}
			</figcaption>
		</Window>
	)
}

export default AboutSection

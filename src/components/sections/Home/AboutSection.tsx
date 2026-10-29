import { Link } from "@tanstack/react-router"
import {
	type CSSProperties,
	type ReactNode,
	useEffect,
	useRef,
} from "react"
import uog from "#/assets/img/university/UoG.jpg?format=webp&w=640;1024;1600&as=img"
import uog2 from "#/assets/img/university/UoG2.jpg?format=webp&w=640;1024;1600&as=img"
import uog3 from "#/assets/img/university/UoG3.jpg?format=webp&w=480;768;1000&as=img"
import uog4 from "#/assets/img/university/UoG4.jpg?format=webp&w=480;768;1000&as=img"
import {
	type SectionId,
	useActiveSection,
} from "#/contexts/active-section"
import { useWindowEnter } from "#/hooks/useWindowEnter"
import { cn } from "#/lib/utils"

type Picture = {
	src: string
	srcset?: string
	w: number
	h: number
}

const at = (i: number) => ({ "--i": i }) as CSSProperties

/** Registers a block with the active-section logic and arms its reveal. */
function useSection(id: SectionId) {
	const ref = useRef<HTMLElement>(null)
	const { registerSection } = useActiveSection()
	useEffect(
		() => registerSection(id, ref),
		[registerSection, id],
	)
	useWindowEnter(ref, 0.12)
	return ref
}

/** A section's running head: number and name, and the command it "ran". */
export function SectionHead({
	index,
	title,
	command,
}: {
	index: string
	title: string
	command: string
}) {
	return (
		<div className="label fade-up flex items-center justify-between gap-4 border-border border-b pb-4 text-muted-foreground">
			<span>
				({index}){" "}
				<span className="text-foreground">{title}</span>
			</span>
			<span className="truncate">
				<span className="text-accent">~ ❯</span> {command}
			</span>
		</div>
	)
}

/**
 * Words that rise out of their own masks one after another. Pass a string;
 * `*word*` sets that word in the serif italic accent.
 */
function RisingWords({
	text,
	start = 0,
}: {
	text: string
	start?: number
}) {
	return text.split(" ").map((token, i) => {
		const accent = token.startsWith("*")
		const word = token.replaceAll("*", "")
		return (
			<span
				// biome-ignore lint/suspicious/noArrayIndexKey: static copy
				key={i}
				className="line-mask rise inline-block! align-baseline"
			>
				<span
					className={cn(
						accent && "display-accent text-accent",
					)}
					style={at(start + i * 0.35)}
				>
					{word}
					{" "}
				</span>
			</span>
		)
	})
}

const entries: Array<{
	n: string
	title: string
	body: ReactNode
}> = [
	{
		n: "01",
		title: "Who we are",
		body: (
			<>
				CompSoc is University of Galway's Computer and
				Networking Society. We host events for everything
				computing related, from setting up your own blog to
				system administration and programming tutorials, and
				run a number of services on our own servers for our
				members. Formally established in 1977, when the
				University was still UCG, it's the oldest
				computer-related society in Ireland, though many
				alumni believe it goes back further still.
			</>
		),
	},
	{
		n: "02",
		title: "Our mission",
		body: (
			<>
				To foster a love of all things technology at
				University of Galway, through workshops on Linux,
				hardware and programming and much more. In the words
				of our aims: to "promote and increase awareness of
				electronic communication and related computer
				systems, a forum to discuss and gain experience in
				computer networking and systems and to help educate
				people in the usage of Internet utilities and
				resources".
			</>
		),
	},
	{
		n: "03",
		title: "Our constitution",
		body: (
			<>
				Everything we do is set down in{" "}
				<Link
					className="text-foreground-light text-link transition-colors hover:text-accent"
					to="/constitution/"
				>
					the CompSoc constitution
				</Link>
				, as ratified by the USCG (the University Societies
				Coordination Group) on 27th May, 2022.
			</>
		),
	},
]

/**
 * About: a statement set large, the three things to know in numbered
 * columns, and the campus in a loose, asymmetric gallery.
 */
const AboutSection = () => {
	const statementRef = useSection("about-who")
	const entriesRef = useSection("about-mission")
	const galleryRef = useSection("about-constitution")

	return (
		<div id="about" className="w-full scroll-mt-16">
			<section
				ref={statementRef}
				className="reveal shell pt-24 md:pt-40"
			>
				<SectionHead
					index="02"
					title="About"
					command="cat who-we-are.md"
				/>
				<p className="display mt-12 max-w-[22ch] text-[clamp(2.25rem,5.4vw,5.75rem)] text-foreground-light leading-[0.98] md:mt-20">
					<RisingWords text="Since 1977, the place in Galway where the *curious* come to break things, build things, and learn how computers *really* work." />
				</p>
			</section>

			<section
				ref={entriesRef}
				className="reveal shell mt-20 md:mt-32"
			>
				<div className="grid gap-12 md:grid-cols-12 md:gap-6">
					<p
						className="label fade-up text-muted-foreground md:col-span-3"
						style={at(0)}
					>
						Est. 1977 · UCG
						<br />
						Galway, Ireland
					</p>
					{entries.map((entry, i) => (
						<article
							key={entry.n}
							className="fade-up border-border border-t pt-5 md:col-span-3"
							style={at(i + 1)}
						>
							<p className="label text-accent">{entry.n}</p>
							<h3 className="heading-2 mt-6 text-foreground-light">
								{entry.title}
							</h3>
							<p className="mt-4 text-[0.9375rem] text-muted-foreground leading-relaxed">
								{entry.body}
							</p>
						</article>
					))}
				</div>
			</section>

			<section
				ref={galleryRef}
				className="reveal shell mt-24 md:mt-40"
				aria-label="Campus"
			>
				<div className="grid grid-cols-2 gap-3 md:grid-cols-12 md:gap-5">
					<Photo
						picture={uog2}
						alt="University of Galway campus from the air"
						caption="Campus, from the air"
						fig="01"
						sizes="(min-width: 768px) 58vw, 100vw"
						className="col-span-2 aspect-[4/3] md:col-span-7"
						i={0}
					/>
					<Photo
						picture={uog3}
						alt="Cherry blossom on campus at night"
						caption="Blossom, by night"
						fig="02"
						sizes="(min-width: 768px) 33vw, 50vw"
						className="aspect-[3/4] md:col-span-4 md:col-start-9 md:mt-32"
						i={1}
					/>
					<Photo
						picture={uog4}
						alt="University of Galway grounds"
						caption="The grounds"
						fig="03"
						sizes="(min-width: 768px) 25vw, 50vw"
						className="aspect-[3/4] md:col-span-3 md:col-start-2 md:-mt-10"
						i={2}
					/>
					<Photo
						picture={uog}
						alt="The Quadrangle, University of Galway"
						caption="The Quadrangle"
						fig="04"
						sizes="(min-width: 768px) 58vw, 100vw"
						className="col-span-2 aspect-[16/10] md:col-span-7 md:col-start-6 md:mt-24"
						i={3}
					/>
				</div>
			</section>
		</div>
	)
}

/** A photo that opens like a shutter, drifts with the scroll, and is captioned like a figure. */
function Photo({
	picture,
	alt,
	caption,
	fig,
	sizes,
	className,
	i,
}: {
	picture: Picture
	alt: string
	caption: string
	fig: string
	sizes: string
	className?: string
	i: number
}) {
	return (
		<figure
			className={cn("group/photo flex flex-col", className)}
		>
			<div
				className="shutter relative min-h-0 flex-1 overflow-hidden rounded-sm bg-muted"
				style={at(i)}
			>
				<div className="parallax absolute inset-x-0 -inset-y-[8%]">
					<img
						src={picture.src}
						srcSet={picture.srcset}
						sizes={sizes}
						width={picture.w}
						height={picture.h}
						alt={alt}
						loading="lazy"
						decoding="async"
						className="h-full w-full object-cover grayscale-[0.35] transition-[filter,scale] duration-1000 ease-(--ease-out-expo) group-hover/photo:scale-[1.03] group-hover/photo:grayscale-0 motion-reduce:transition-none"
					/>
				</div>
			</div>
			<figcaption className="label mt-3 flex justify-between text-muted-foreground">
				<span>{caption}</span>
				<span>fig. {fig}</span>
			</figcaption>
		</figure>
	)
}

export default AboutSection

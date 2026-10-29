import { Link } from "@tanstack/react-router"
import type { ReactNode } from "react"
import uog2 from "#/assets/img/university/UoG2.jpg?format=webp&w=640;1024;1600&as=img"
import uog3 from "#/assets/img/university/UoG3.jpg?format=webp&w=480;768;1000&as=img"
import uog4 from "#/assets/img/university/UoG4.jpg?format=webp&w=480;768;1000&as=img"

type Picture = {
	src: string
	srcset?: string
	w: number
	h: number
}

/** A few plain facts, set like the spec block on a datasheet. */
const facts: { key: string; value: ReactNode }[] = [
	{
		key: "est.",
		value: "1977, when the university was still UCG",
	},
	{
		key: "oldest",
		value: "Computer-related society in Ireland",
	},
	{
		key: "constitution",
		value: "Ratified by the USCG, 27 May 2022",
	},
]

/**
 * About: one large statement, the facts in a mono column, the prose in a
 * narrow measure, then three campus photos as captioned figures.
 */
const AboutSection = () => (
	<section
		id="about"
		aria-labelledby="about-heading"
		className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-16 md:px-8 md:py-24"
	>
		<h2
			id="about-heading"
			className="heading-1 max-w-5xl text-foreground-light"
		>
			Founded in 1977. Some alumni say it was earlier.
		</h2>

		<div className="mt-10 grid gap-10 md:mt-14 md:grid-cols-12 md:gap-8">
			<dl className="border-border border-t md:col-span-4">
				{facts.map(({ key, value }) => (
					<div
						key={key}
						className="grid grid-cols-[7.5rem_1fr] gap-3 border-border border-b py-3 md:grid-cols-1 md:gap-1"
					>
						<dt className="label text-muted-foreground">
							{key}
						</dt>
						<dd className="text-foreground text-sm leading-snug">
							{value}
						</dd>
					</div>
				))}
			</dl>

			<div className="flex max-w-prose flex-col md:col-span-7 md:col-start-6">
				<Block title="Who we are">
					CompSoc is University of Galway's Computer and
					Networking Society. We host events for everything
					computing related, from setting up your own blog
					to system administration and programming
					tutorials, and run a number of services on our own
					servers for our members. Formally established in
					1977, when the University was still UCG, it's the
					oldest computer-related society in Ireland, though
					many alumni believe it goes back further still.
				</Block>
				<Block title="Our mission">
					To foster a love of all things technology at
					University of Galway, through workshops on Linux,
					hardware, programming and more. In the words of
					our aims: to "promote and increase awareness of
					electronic communication and related computer
					systems, a forum to discuss and gain experience in
					computer networking and systems and to help
					educate people in the usage of Internet utilities
					and resources".
				</Block>
				<Block title="Our constitution">
					Everything we do is set down in{" "}
					<Link
						className="text-accent underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent"
						to="/constitution/"
					>
						the CompSoc constitution
					</Link>
					, as ratified by the USCG (the University
					Societies Coordination Group) on 27th May, 2022.
				</Block>
			</div>
		</div>

		<div className="mt-14 grid grid-cols-2 gap-x-3 gap-y-8 md:mt-20 md:grid-cols-12 md:gap-x-8">
			<Figure
				picture={uog2}
				alt="University of Galway campus from the air"
				caption="Fig. 2 — University of Galway campus, from the air."
				sizes="(min-width: 768px) 60vw, 100vw"
				className="col-span-2 md:col-span-8"
				imageClassName="aspect-16/10"
			/>
			<div className="col-span-2 grid grid-cols-2 gap-x-3 gap-y-8 md:col-span-4 md:grid-cols-1 md:content-start">
				<Figure
					picture={uog3}
					alt="Cherry blossom on campus at night"
					caption="Fig. 3 — Cherry blossom on campus, at night."
					sizes="(min-width: 768px) 30vw, 50vw"
					imageClassName="aspect-square md:aspect-4/3"
				/>
				<Figure
					picture={uog4}
					alt="University of Galway grounds"
					caption="Fig. 4 — The university grounds."
					sizes="(min-width: 768px) 30vw, 50vw"
					imageClassName="aspect-square md:aspect-4/3"
				/>
			</div>
		</div>
	</section>
)

function Block({
	title,
	children,
}: {
	title: string
	children: ReactNode
}) {
	return (
		<div className="border-border border-t py-5 first:pt-3 md:py-6 md:first:pt-3">
			<h3 className="heading-3 text-foreground-light">
				{title}
			</h3>
			<p className="mt-2 text-muted-foreground leading-relaxed">
				{children}
			</p>
		</div>
	)
}

function Figure({
	picture,
	alt,
	caption,
	sizes,
	className,
	imageClassName,
}: {
	picture: Picture
	alt: string
	caption: string
	sizes: string
	className?: string
	imageClassName?: string
}) {
	return (
		<figure className={className}>
			<img
				src={picture.src}
				srcSet={picture.srcset}
				sizes={sizes}
				width={picture.w}
				height={picture.h}
				alt={alt}
				loading="lazy"
				decoding="async"
				className={`w-full rounded-sm object-cover ${imageClassName ?? ""}`}
			/>
			<figcaption className="label mt-2 border-border border-t pt-2 text-muted-foreground">
				{caption}
			</figcaption>
		</figure>
	)
}

export default AboutSection

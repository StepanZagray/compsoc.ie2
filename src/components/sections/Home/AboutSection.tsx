import { Link } from "@tanstack/react-router"
import type { ReactNode } from "react"
import uog2 from "#/assets/img/university/UoG2.jpg?format=webp&w=640;1024;1600&as=img"
import uog3 from "#/assets/img/university/UoG3.jpg?format=webp&w=480;768;1000&as=img"
import uog4 from "#/assets/img/university/UoG4.jpg?format=webp&w=480;768;1000&as=img"
import { SectionHead } from "#/components/ui/section-head"

type Picture = {
	src: string
	srcset?: string
	w: number
	h: number
}

/**
 * About: who we are, what we're for, and where it's written down, beside a
 * few photos of campus.
 */
const AboutSection = () => (
	<section
		id="about"
		className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-16 md:px-8 md:py-24"
	>
		<SectionHead
			title="About CompSoc"
			command="cat about.md"
		/>
		<div className="mt-8 grid gap-10 md:mt-10 lg:grid-cols-12 lg:gap-12">
			<div className="flex flex-col gap-8 lg:col-span-7">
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
			<div className="grid grid-cols-2 gap-3 lg:col-span-5">
				<Photo
					picture={uog2}
					alt="University of Galway campus from the air"
					className="col-span-2 aspect-16/10"
				/>
				<Photo
					picture={uog3}
					alt="Cherry blossom on campus at night"
					className="aspect-square"
				/>
				<Photo
					picture={uog4}
					alt="University of Galway grounds"
					className="aspect-square"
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
		<div>
			<h3 className="heading-3 text-foreground-light">
				{title}
			</h3>
			<p className="mt-2 max-w-prose text-muted-foreground leading-relaxed">
				{children}
			</p>
		</div>
	)
}

function Photo({
	picture,
	alt,
	className,
}: {
	picture: Picture
	alt: string
	className?: string
}) {
	return (
		<img
			src={picture.src}
			srcSet={picture.srcset}
			sizes="(min-width: 1024px) 40vw, 100vw"
			width={picture.w}
			height={picture.h}
			alt={alt}
			loading="lazy"
			decoding="async"
			className={`h-full w-full rounded-(--radius) border-2 border-border object-cover ${className ?? ""}`}
		/>
	)
}

export default AboutSection

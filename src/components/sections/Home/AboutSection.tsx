import { Link } from "@tanstack/react-router"
import quad from "#/assets/img/university/UoG.jpg?format=webp&w=360;640;960&quality=70&as=img"
import aerial from "#/assets/img/university/UoG2.jpg?format=webp&w=360;640;960&quality=70&as=img"
import lawn from "#/assets/img/university/UoG4.jpg?format=webp&w=360;640;960&quality=70&as=img"
import { Pane } from "#/components/ui/window"
import { NumberOfCommitteeMembers } from "#/services/committee-size"
import { Heading, Output, PromptBack } from "./tiles"

/** The campus, as the file's three images. */
const PHOTOS = [
	{
		img: quad,
		alt: "The Quadrangle at University of Galway, ivy on its stone walls",
	},
	{
		img: aerial,
		alt: "The campus and the River Corrib from the air, Galway Bay beyond",
	},
	{
		img: lawn,
		alt: "A lawn on campus in spring, trees in blossom",
	},
]

/**
 * Who we are: the society in two paragraphs, the campus in three photos,
 * who runs it (the committee and how it is chosen, from the constitution:
 * Articles 5.3, 7.1 and 9.1), and the way on to what the other pages hold.
 */
const AboutSection = () => (
	<Pane id="about" command="cat about.md">
		<Output>
			<Heading id="about-title">Who we are</Heading>
			<p className="max-w-[68ch] text-muted-foreground">
				CompSoc is University of Galway's Computer and
				Networking Society, and the oldest computer society
				in Ireland. It was formally established in 1977,
				when the university was still UCG, though plenty of
				alumni will tell you it started earlier.
			</p>
			<p className="max-w-[68ch] text-muted-foreground">
				Most weeks of term there's a hack night; through the
				year, talks, workshops, game jams, trips and an
				annual Capture the Flag intervarsity. It also runs
				its own servers, and every member gets an account on
				them.
			</p>

			<ul className="about-photos">
				{PHOTOS.map(({ img, alt }) => (
					<li key={img.src}>
						<img
							src={img.src}
							srcSet={img.srcset}
							sizes="(width < 48rem) 90vw, 22vw"
							width={img.w}
							height={img.h}
							alt={alt}
							loading="lazy"
							decoding="async"
						/>
					</li>
				))}
			</ul>

			<Heading>Who runs it</Heading>
			<p className="max-w-[68ch] text-muted-foreground">
				A committee of{" "}
				<span className="tabular-nums">
					{NumberOfCommitteeMembers}
				</span>
				, elected by the members at the Annual General
				Meeting in the second semester. Any full member can
				stand.
			</p>

			<ul className="flex list-none flex-wrap gap-x-[3ch]">
				<li>
					<Link
						to="/events/"
						className="link-arrow home-link"
					>
						What's on
					</Link>
				</li>
				<li>
					<Link
						to="/account/"
						className="link-arrow home-link"
					>
						Get an account
					</Link>
				</li>
				<li>
					<Link
						to="/committee/"
						className="link-arrow home-link"
					>
						Meet the committee
					</Link>
				</li>
				<li>
					<Link
						to="/constitution/"
						className="link-arrow home-link"
					>
						Read the constitution
					</Link>
				</li>
			</ul>
			<PromptBack />
		</Output>
	</Pane>
)

export default AboutSection

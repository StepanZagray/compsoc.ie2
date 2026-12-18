import { Link } from "@tanstack/react-router"
import quad from "#/assets/img/university/UoG.jpg?format=webp&w=360;640;960&quality=70&as=img"
import aerial from "#/assets/img/university/UoG2.jpg?format=webp&w=360;640;960&quality=70&as=img"
import { Pane } from "#/components/ui/window"
import { NumberOfCommitteeMembers } from "#/services/committee-size"
import { Heading, Output, PromptBack } from "./tiles"

/**
 * The campus, as the file's two figures. Each has a job, said in its
 * caption: where the university began, and where it is. (A photo that only
 * decorates is skipped by the eye: NN/g, "Photos as Web Content".)
 */
const FIGURES = [
	{
		img: quad,
		alt: "The Quadrangle at University of Galway, ivy on its stone walls",
		caption:
			"The Quadrangle, 1849: where the university began.",
		// Not on a phone: it is the light theme's wallpaper already.
		wideOnly: true,
	},
	{
		img: aerial,
		alt: "The campus and the River Corrib from the air, Galway Bay beyond",
		caption: "The campus on the Corrib, Galway Bay beyond.",
		wideOnly: false,
	},
]

/**
 * Who we are: the society in two paragraphs, the campus in two captioned
 * figures in the margin beside them (where the window is narrow, one under
 * them: the campus from the air, whole), who runs it (the committee and how it is chosen, from the constitution:
 * Articles 5.3, 7.1 and 9.1), and the way on to what the other pages hold.
 */
const AboutSection = () => (
	<Pane id="about" command="cat about.md">
		<Output>
			<div className="about">
				<div className="home-text about-who">
					<Heading id="about-title">Who we are</Heading>
					<p className="max-w-[68ch] text-prose">
						CompSoc is University of Galway's Computer and
						Networking Society, and the oldest computer
						society in Ireland. It was formally established
						in 1977, when the university was still UCG,
						though plenty of alumni will tell you it started
						earlier.
					</p>
					<p className="max-w-[68ch] text-prose">
						Most weeks of term there's a hack night; through
						the year, talks, workshops, game jams, trips and
						an annual Capture the Flag intervarsity. It also
						runs its own servers, and every member gets an
						account on them.
					</p>
				</div>

				<div className="about-figs">
					{FIGURES.map(
						({ img, alt, caption, wideOnly }) => (
							<figure
								key={img.src}
								data-wide-only={wideOnly || undefined}
							>
								<img
									src={img.src}
									srcSet={img.srcset}
									sizes="(width < 48rem) 92vw, 20rem"
									width={img.w}
									height={img.h}
									alt={alt}
									loading="lazy"
									decoding="async"
								/>
								<figcaption className="home-meta">
									<b>fig. </b> {caption}
								</figcaption>
							</figure>
						),
					)}
				</div>

				<div className="home-text about-runs">
					<Heading>Who runs it</Heading>
					<p className="max-w-[68ch] text-prose">
						A committee of{" "}
						<span className="tabular-nums">
							{NumberOfCommitteeMembers}
						</span>
						, elected by the members at the Annual General
						Meeting in the second semester. Any full member
						can stand.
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
				</div>
			</div>
			<PromptBack />
		</Output>
	</Pane>
)

export default AboutSection

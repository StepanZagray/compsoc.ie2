/**
 * The society's latest national recognition, with a CTF poster as a
 * captioned figure. The poster is from the 2024 competition; the award is
 * from 2025. Keep the two dates apart.
 */
const InfographicSection = () => (
	<section
		aria-labelledby="award-heading"
		className="mx-auto w-full max-w-6xl px-4 py-16 md:px-8 md:py-24"
	>
		<div className="grid gap-10 border-border border-t pt-8 md:grid-cols-12 md:gap-8 md:pt-10">
			<div className="md:col-span-7">
				<p className="label text-muted-foreground">
					BICS National Awards 2025
				</p>
				<h2
					id="award-heading"
					className="heading-1 mt-3 text-foreground-light"
				>
					Best Intervarsity
				</h2>
				<p className="mt-6 max-w-prose text-lg text-muted-foreground leading-relaxed">
					Awarded for the Capture the Flag intervarsity we
					hosted: a hacking competition between college
					teams, with every challenge written by our
					committee.
				</p>
			</div>

			<figure className="max-w-xs md:col-span-4 md:col-start-9 md:max-w-none">
				<img
					src="/assets/img/compsoc/ctf_poster.png"
					alt="Poster for CompSoc ZeroDays CTF, 17th February 2024, Portershed, Galway"
					width={495}
					height={700}
					loading="lazy"
					decoding="async"
					className="h-auto w-full rounded-sm"
				/>
				<figcaption className="label mt-2 border-border border-t pt-2 text-muted-foreground">
					Fig. 5 — ZeroDays CTF poster, 17 Feb 2024,
					Portershed, Galway.
				</figcaption>
			</figure>
		</div>
	</section>
)

export default InfographicSection

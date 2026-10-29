import { Trophy } from "lucide-react"

/** The society's latest national recognition, beside a CTF poster. */
const InfographicSection = () => (
	<section className="mx-auto w-full max-w-6xl px-4 pb-16 md:px-8 md:pb-24">
		<div className="grid overflow-hidden rounded-(--radius) border-2 border-border bg-card md:grid-cols-12">
			<div className="flex flex-col justify-center gap-5 p-6 md:col-span-8 md:p-10">
				<div className="flex size-12 items-center justify-center rounded-md border-2 border-accent/50 text-accent">
					<Trophy className="size-6" aria-hidden />
				</div>
				<div>
					<p className="font-mono text-muted-foreground text-sm">
						BICS National Awards 2025
					</p>
					<h2 className="heading-1 mt-2 text-foreground-light">
						Best Intervarsity
					</h2>
				</div>
				<p className="max-w-xl text-lg text-muted-foreground leading-relaxed">
					Awarded for the Capture the Flag intervarsity we
					hosted: a hacking competition between college
					teams, with every challenge written by our
					committee.
				</p>
			</div>
			<div className="border-border bg-foreground-light max-md:border-t md:col-span-4 md:border-l">
				<img
					src="/assets/img/compsoc/ctf_poster.png"
					alt="Poster for CompSoc ZeroDays CTF, 17th February 2024, Portershed, Galway"
					width={495}
					height={700}
					loading="lazy"
					decoding="async"
					className="mx-auto h-full max-h-80 w-full object-contain md:max-h-[28rem]"
				/>
			</div>
		</div>
	</section>
)

export default InfographicSection

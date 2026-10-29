import { Trophy } from "lucide-react"
import { Prompt, Window } from "#/components/ui/window"

/**
 * The award, as the desktop notification it deserves, tiled beside the
 * poster for the CTF that won it.
 */
const InfographicSection = () => (
	<div className="mx-auto mt-(--gap-in) grid w-full max-w-[110rem] gap-(--gap-in) px-(--gap-out) md:grid-cols-12">
		<Window
			title="swaync — BICS National Awards 2025"
			className="md:col-span-8 lg:col-span-9"
			bodyClassName="flex h-full flex-col justify-between gap-10 p-5 md:p-8"
		>
			<Prompt command="notify-send" />
			<div className="flex items-start gap-4 md:gap-6">
				<div className="flex size-12 shrink-0 items-center justify-center rounded-md border-2 border-accent/50 text-accent md:size-14">
					<Trophy
						className="size-6 md:size-7"
						aria-hidden
					/>
				</div>
				<div>
					<p className="font-mono text-muted-foreground text-sm">
						BICS National Awards 2025
					</p>
					<h2 className="heading-1 mt-2 text-foreground-light">
						Best Intervarsity
					</h2>
					<p className="mt-4 max-w-xl text-muted-foreground leading-relaxed md:text-lg">
						Awarded for the Capture the Flag intervarsity we
						hosted: a hacking competition between college
						teams, with every challenge written by our
						committee.
					</p>
				</div>
			</div>
			<p className="font-mono text-muted-foreground text-xs">
				<span className="text-accent">●</span> CompSoc ·
				just now-ish
			</p>
		</Window>
		<Window
			title="imv — zerodays-ctf-2024.png"
			as="figure"
			className="md:col-span-4 lg:col-span-3"
			bodyClassName="relative overflow-hidden rounded-[calc(var(--radius)-2px)] bg-foreground-light"
		>
			<img
				src="/assets/img/compsoc/ctf_poster.png"
				alt="Poster for CompSoc ZeroDays CTF, 17th February 2024, Portershed, Galway"
				width={495}
				height={700}
				loading="lazy"
				decoding="async"
				className="h-full max-h-[26rem] w-full object-contain"
			/>
			<figcaption
				className="absolute bottom-3 left-3 rounded-sm bg-background/85 px-2 py-0.5 font-mono text-muted-foreground text-xs backdrop-blur-sm"
				aria-hidden
			>
				zerodays-ctf-2024.png
			</figcaption>
		</Window>
	</div>
)

export default InfographicSection

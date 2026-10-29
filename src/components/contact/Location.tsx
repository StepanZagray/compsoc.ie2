import { ArrowUpRight } from "lucide-react"

const MAP_EMBED =
	"https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1192.8049748746676!2d-9.060928941645427!3d53.27860804875015!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x485b96f199468d6b%3A0x38d894c0eee8ab25!2sNUI%20Galway%20Computer%20Society!5e0!3m2!1sen!2sie!4v1600623742256!5m2!1sen!2sie"

const MAPS_URL =
	"https://maps.google.com/?q=University+of+Galway"

/**
 * Where to find us: the address as a short spec block and a link out to
 * Maps, beside the map itself as a captioned figure. The map rests muted in
 * the theme's greys and comes back to its own colours when you reach for it.
 */
export function Location({
	className,
}: {
	className?: string
}) {
	return (
		<section
			aria-labelledby="contact-location"
			className={className}
		>
			<h2
				id="contact-location"
				className="heading-2 text-foreground-light"
			>
				Find us
			</h2>
			<div className="mt-6 grid gap-8 md:mt-8 lg:grid-cols-12 lg:gap-10">
				<div className="flex flex-col lg:col-span-4">
					<address className="border-border border-t pt-5 not-italic">
						<span className="block font-semibold text-foreground-light text-lg">
							Áras na Mac Léinn
						</span>
						<span className="mt-1 block text-muted-foreground leading-relaxed">
							University of Galway
							<br />
							Galway, Ireland
						</span>
					</address>
					<a
						href={MAPS_URL}
						target="_blank"
						rel="noopener noreferrer"
						className="mt-6 inline-flex h-11 items-center justify-center gap-2 self-start rounded-md border border-border px-5 font-semibold text-foreground-light text-sm outline-none transition-colors duration-200 hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-ring max-sm:self-stretch"
					>
						Open in Maps
						<ArrowUpRight aria-hidden className="size-4" />
						<span className="sr-only">
							{" "}
							(opens in a new tab)
						</span>
					</a>
				</div>
				<figure className="lg:col-span-8">
					<div className="group/map relative aspect-4/3 overflow-hidden rounded-sm border border-border bg-muted sm:aspect-16/9">
						<iframe
							title="Map: Áras na Mac Léinn, University of Galway"
							src={MAP_EMBED}
							className="absolute inset-0 h-full w-full border-0 opacity-85 transition-[filter,opacity] duration-450 ease-(--ease-quint) [filter:grayscale(1)_invert(0.92)_contrast(0.9)] group-focus-within/map:opacity-100 group-hover/map:opacity-100 motion-reduce:transition-none group-focus-within/map:[filter:none] group-hover/map:[filter:none]"
							allowFullScreen
							loading="lazy"
							referrerPolicy="no-referrer-when-downgrade"
						/>
					</div>
					<figcaption className="label mt-3 text-muted-foreground">
						Map — Áras na Mac Léinn, University of Galway,
						53.2786° N 9.0609° W
					</figcaption>
				</figure>
			</div>
		</section>
	)
}

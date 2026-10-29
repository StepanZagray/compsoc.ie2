import { ArrowUpRight } from "lucide-react"
import type { CSSProperties } from "react"
import { RollText } from "#/components/ui/roll-text"

const MAP_EMBED =
	"https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1192.8049748746676!2d-9.060928941645427!3d53.27860804875015!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x485b96f199468d6b%3A0x38d894c0eee8ab25!2sNUI%20Galway%20Computer%20Society!5e0!3m2!1sen!2sie!4v1600623742256!5m2!1sen!2sie"

const at = (i: number) => ({ "--i": i }) as CSSProperties

/** Where to find us: the address set large beside a map printed in ink. */
export function Location() {
	return (
		<div className="grid gap-10 md:grid-cols-12 md:gap-6">
			<div className="flex flex-col md:col-span-4">
				<h2
					id="contact-location"
					className="display text-[clamp(2.5rem,4.6vw,4.75rem)] text-foreground-light"
				>
					{/* Extra headroom so the mask doesn't clip the Á's accent. */}
					<span className="line-mask rise -mt-[0.14em] pt-[0.14em]">
						<span>Áras na</span>
					</span>
					<span className="line-mask rise">
						<span style={at(1)}>Mac Léinn,</span>
					</span>
					<span className="line-mask rise">
						<span
							className="display-accent text-accent"
							style={at(2)}
						>
							University of Galway
						</span>
					</span>
				</h2>

				<dl
					className="fade-up label mt-10 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-border border-t pt-5 text-muted-foreground md:mt-auto"
					style={at(1)}
				>
					<dt>Lat</dt>
					<dd className="text-foreground">53.2786° N</dd>
					<dt>Long</dt>
					<dd className="text-foreground">9.0609° W</dd>
					<dt>City</dt>
					<dd className="text-foreground">
						Galway, Ireland
					</dd>
				</dl>

				<a
					href="https://maps.google.com/?q=University+of+Galway"
					target="_blank"
					rel="noopener noreferrer"
					className="fade-up group/roll mt-8 inline-flex h-12 items-center gap-3 self-start rounded-full border border-border pr-1.5 pl-5 font-medium text-foreground-light outline-none transition-colors duration-500 hover:border-foreground-light hover:bg-foreground-light hover:text-background focus-visible:ring-3 focus-visible:ring-ring/50"
					style={at(2)}
				>
					<RollText>View on Maps</RollText>
					<span className="flex size-9 items-center justify-center rounded-full border border-border transition-colors duration-500 group-hover/roll:border-background">
						<ArrowUpRight className="size-4 transition-transform duration-500 ease-(--ease-out-expo) group-hover/roll:rotate-45 motion-reduce:transition-none" />
					</span>
					<span className="sr-only">
						(opens in a new tab)
					</span>
				</a>
			</div>

			<figure className="md:col-span-8">
				{/* The map is inverted into the ink palette and comes back
				    to its own colours when you reach for it. */}
				<div
					className="shutter group/map relative aspect-[4/5] overflow-hidden rounded-sm border border-border bg-muted sm:aspect-[16/10]"
					style={at(1)}
				>
					<iframe
						title="Our location"
						src={MAP_EMBED}
						className="absolute inset-0 h-full w-full border-0 opacity-90 transition-[filter,opacity] duration-700 ease-(--ease-out-expo) [filter:grayscale(1)_invert(0.92)_contrast(0.9)_brightness(0.95)] group-focus-within/map:opacity-100 group-hover/map:opacity-100 motion-reduce:transition-none group-focus-within/map:[filter:none] group-hover/map:[filter:none]"
						allowFullScreen
						loading="lazy"
						referrerPolicy="no-referrer-when-downgrade"
					/>
					<CornerMarks />
				</div>
				<figcaption className="label mt-3 flex justify-between gap-4 text-muted-foreground">
					<span>Áras na Mac Léinn</span>
					<span>fig. 01 — Hover for colour</span>
				</figcaption>
			</figure>
		</div>
	)
}

/** Registration marks at the frame's corners, like a print proof. */
function CornerMarks() {
	const corners = [
		"top-3 left-3 border-t border-l",
		"top-3 right-3 border-t border-r",
		"bottom-3 left-3 border-b border-l",
		"bottom-3 right-3 border-b border-r",
	]
	return (
		<span
			aria-hidden
			className="pointer-events-none absolute inset-0 transition-opacity duration-500 group-hover/map:opacity-0"
		>
			{corners.map((c) => (
				<span
					key={c}
					className={`absolute size-4 border-foreground-light/60 ${c}`}
				/>
			))}
		</span>
	)
}

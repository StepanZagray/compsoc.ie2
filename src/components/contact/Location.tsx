import { Prompt, Window } from "#/components/ui/window"
import { cn } from "#/lib/utils"

const MAP_EMBED =
	"https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1192.8049748746676!2d-9.060928941645427!3d53.27860804875015!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x485b96f199468d6b%3A0x38d894c0eee8ab25!2sNUI%20Galway%20Computer%20Society!5e0!3m2!1sen!2sie!4v1600623742256!5m2!1sen!2sie"

const MAPS_URL =
	"https://maps.google.com/?q=University+of+Galway"

const facts: Array<[string, string]> = [
	["lat", "53.2786° N"],
	["long", "9.0609° W"],
	["city", "Galway, Ireland"],
]

/** Where to find us: a terminal that has just run `whereis`. */
export function Location({
	className,
}: {
	className?: string
}) {
	return (
		<Window
			title="kitty — whereis compsoc"
			aria-label="Location"
			className={className}
			bodyClassName="flex flex-col p-5 md:p-6"
		>
			<Prompt command="whereis compsoc" />
			<h2
				id="contact-location"
				className="heading-2 mt-5 text-foreground-light"
			>
				Áras na Mac Léinn
			</h2>
			<p className="mt-1 text-muted-foreground">
				University of Galway
			</p>
			<dl className="mt-5 grid grid-cols-[4.5rem_1fr] gap-y-0.5 font-mono text-sm">
				{facts.map(([key, value]) => (
					<div key={key} className="contents">
						<dt className="text-accent">{key}</dt>
						<dd className="text-foreground">{value}</dd>
					</div>
				))}
			</dl>
			<a
				href={MAPS_URL}
				target="_blank"
				rel="noopener noreferrer"
				className="mt-6 inline-flex h-10 items-center self-start rounded-md border-2 border-border px-4 font-mono font-semibold text-foreground text-sm outline-none transition-colors duration-300 hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-ring"
			>
				View on Maps
				<span className="sr-only">
					{" "}
					(opens in a new tab)
				</span>
			</a>
		</Window>
	)
}

/**
 * The map in a browser window. It rests muted in the theme's greys and comes
 * back to its own colours when you reach for it.
 */
export function MapWindow({
	className,
}: {
	className?: string
}) {
	return (
		<Window
			title="firefox — maps.google.com"
			as="figure"
			className={cn(
				"group/map aspect-square sm:aspect-16/10 lg:aspect-auto lg:min-h-[32rem]",
				className,
			)}
			bodyClassName="relative overflow-hidden rounded-[calc(var(--radius)-2px)] bg-muted"
		>
			<iframe
				title="Map: Áras na Mac Léinn, University of Galway"
				src={MAP_EMBED}
				className="absolute inset-0 h-full w-full border-0 opacity-85 transition-[filter,opacity] duration-450 ease-(--ease-quint) [filter:grayscale(1)_invert(0.92)_contrast(0.9)] group-focus-within/map:opacity-100 group-hover/map:opacity-100 motion-reduce:transition-none group-focus-within/map:[filter:none] group-hover/map:[filter:none]"
				allowFullScreen
				loading="lazy"
				referrerPolicy="no-referrer-when-downgrade"
			/>
			<figcaption
				className="pointer-events-none absolute bottom-3 left-3 rounded-sm bg-background/85 px-2 py-0.5 font-mono text-muted-foreground text-xs backdrop-blur-sm"
				aria-hidden
			>
				53.2786, -9.0609
			</figcaption>
		</Window>
	)
}

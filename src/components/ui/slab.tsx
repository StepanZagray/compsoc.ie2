import type { ComponentProps } from "react"
import { cn } from "#/lib/utils"

/**
 * The slab's shape: a block skewed like an italic cursor, 0.75rem wider than
 * the button on each side so its slanted edges clear the corners.
 */
const SLAB =
	"absolute inset-y-0 -right-3 -left-3 skew-x-[-20deg] bg-primary"

/**
 * The hover sweep: the slab rests just off the button's left edge and slides
 * across on hover or keyboard focus, at the site's standard 300ms on CSS
 * `ease`, and back the same way.
 */
const SWEEP =
	"transition-transform duration-300 motion-reduce:transition-none"

/**
 * The primary action: an accent block that a skewed slab sweeps across, on
 * hover or focus, the way a terminal shows a selection in reverse video.
 *
 * - `tone="frame"`: a secondary control beside a primary one (the hero's
 *   Instagram and Discord): a framed block on the window. Under the slab its
 *   label is drawn again in the background colour, so the colour changes
 *   exactly at the slab's edge rather than fading.
 * - `square`: icon only, as wide as it is tall. Give it an `aria-label`.
 * - `size`: `md` (3rem tall, the hero) or `sm` (2.5rem, inside windows).
 */
export function SlabLink({
	className,
	children,
	size = "md",
	tone = "accent",
	square = false,
	...props
}: ComponentProps<"a"> & {
	size?: "sm" | "md"
	tone?: "accent" | "frame"
	square?: boolean
}) {
	// Where the label sits in the button; the reverse-video copy repeats it.
	const place = cn(
		"items-center",
		square
			? "justify-center"
			: size === "sm"
				? "px-4"
				: "px-5",
	)
	const box = square
		? size === "sm"
			? "size-10"
			: "size-12"
		: size === "sm"
			? "h-10"
			: "h-12"
	const label = (
		<span className="slab-label relative inline-flex items-center gap-2">
			{children}
		</span>
	)
	return (
		<a
			// Stable hooks (`slab`, `data-tone`, `data-square`, `slab-*` on its
			// layers) for the lab's variants (styles/lab.css).
			data-tone={tone}
			data-square={square || undefined}
			className={cn(
				"slab group/slab relative inline-flex w-fit shrink-0 overflow-hidden whitespace-nowrap rounded-md font-bold outline-none",
				"focus-visible:outline-2 focus-visible:outline-border-accent focus-visible:outline-solid focus-visible:outline-offset-2",
				tone === "accent"
					? "bg-accent text-background"
					: "text-foreground",
				place,
				box,
				className,
			)}
			{...props}
		>
			{tone === "frame" && (
				// A layer, not the link's own border, so the slab covers it too.
				<span
					aria-hidden
					className="slab-frame absolute inset-0 rounded-md border-2 border-input bg-background/80 backdrop-blur-sm"
				/>
			)}
			{tone === "accent" && (
				// Under the label: dark text reads on the accent and on the slab.
				<span
					aria-hidden
					className={cn(
						"slab-fill",
						SLAB,
						SWEEP,
						"-translate-x-full group-hover/slab:translate-x-0 group-focus-visible/slab:translate-x-0",
					)}
				/>
			)}
			{label}
			{tone === "frame" && (
				// Over the label, carrying a copy of it in the background colour,
				// clipped to the slab. The copy undoes the slab's skew and travel
				// (the same transition in reverse), so it stays put while the
				// slab's edge passes over it.
				<span
					aria-hidden
					className={cn(
						"slab-cover",
						SLAB,
						SWEEP,
						"-translate-x-full overflow-hidden group-hover/slab:translate-x-0 group-focus-visible/slab:translate-x-0",
					)}
				>
					<span
						className={cn(
							"slab-copy absolute inset-x-3 inset-y-0 flex skew-x-[20deg] text-background",
							SWEEP,
							"translate-x-[calc(100%+1.5rem)] group-hover/slab:translate-x-0 group-focus-visible/slab:translate-x-0",
							place,
						)}
					>
						{label}
					</span>
				</span>
			)}
		</a>
	)
}

import type { CSSProperties } from "react"
import { cn } from "#/lib/utils"

/**
 * The four-point sparkle from CompSoc's posters. `twinkle` makes it pulse
 * (off under reduced motion); `delay` staggers a cluster.
 */
export function Sparkle({
	className,
	twinkle = false,
	delay = 0,
}: {
	className?: string
	twinkle?: boolean
	delay?: number
}) {
	return (
		<svg
			viewBox="0 0 24 24"
			aria-hidden
			className={cn(
				"shrink-0 fill-current",
				twinkle && "twinkle",
				className,
			)}
			style={{ "--delay": `${delay}ms` } as CSSProperties}
		>
			<path d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0Z" />
		</svg>
	)
}

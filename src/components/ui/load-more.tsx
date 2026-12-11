import { useEffect, useRef } from "react"
import { cn } from "#/lib/utils"

/**
 * Sentinel for progressively rendered lists: calls `onLoad` once the reader
 * scrolls within reach of it, so long lists start with a small DOM and grow
 * as they are read.
 *
 * It looks like a pager's prompt (`-- more (40 of 212) --`, as `more` and
 * `less` print it) and is a real button, so the rest of the list stays
 * reachable without scrolling (keyboard, screen readers). Give it a `key`
 * that changes after every load: each mount creates a fresh observer, whose
 * initial callback covers the case where the sentinel is still inside the
 * margin after the new items render.
 *
 * `onLoad` is told whether the button had focus (pressed from the keyboard,
 * or reached with Tab as it scrolled into reach): it is about to unmount, so
 * the caller should then focus the first item it adds.
 */
export function LoadMore({
	shown,
	total,
	noun = "events",
	onLoad,
	className,
}: {
	/** Items on screen now. */
	shown: number
	/** Items in the whole list. */
	total: number
	/** What the items are, for the accessible name. */
	noun?: string
	onLoad: (focused: boolean) => void
	className?: string
}) {
	const ref = useRef<HTMLButtonElement>(null)
	const onLoadRef = useRef(onLoad)
	onLoadRef.current = onLoad

	useEffect(() => {
		const node = ref.current
		if (
			!node ||
			typeof IntersectionObserver === "undefined"
		)
			return
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					observer.disconnect()
					onLoadRef.current(document.activeElement === node)
				}
			},
			// Start rendering well before the reader reaches the end,
			// measured against the window the list scrolls in when it
			// scrolls inside one (a strip window), else the page.
			{
				root: scroller(node),
				rootMargin: "0px 0px 800px 0px",
			},
		)
		observer.observe(node)
		return () => observer.disconnect()
	}, [])

	return (
		<button
			ref={ref}
			type="button"
			onClick={() =>
				onLoadRef.current(
					document.activeElement === ref.current ||
						document.activeElement === document.body,
				)
			}
			aria-label={`Show more ${noun} (${shown} of ${total} shown)`}
			className={cn(
				// `load-more`: the lab's hook (styles/lab.css).
				"load-more flex min-h-11 w-full cursor-pointer items-center text-muted-foreground tabular-nums outline-none transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-2 focus-visible:outline-border-accent focus-visible:outline-offset-2",
				className,
			)}
		>
			-- more ({shown} of {total}) --
		</button>
	)
}

/**
 * The strip window the sentinel scrolls in, if it scrolls inside one.
 * A root margin only grows the root's own box, so measuring against the
 * viewport would never reach past the bottom of a scrolling window.
 */
function scroller(node: HTMLElement): HTMLElement | null {
	const frame = node.closest<HTMLElement>(
		"[data-strip-window]",
	)
	if (!frame) return null
	const { overflowY } = getComputedStyle(frame)
	return overflowY === "auto" || overflowY === "scroll"
		? frame
		: null
}

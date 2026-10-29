import { Plus } from "lucide-react"
import { useEffect, useRef } from "react"
import { RollText } from "#/components/ui/roll-text"

/**
 * Sentinel for progressively rendered lists: calls `onLoad` once the reader
 * scrolls within reach of it, so long lists start with a small DOM and grow
 * as they are read.
 *
 * It is also a real button, so the rest of the list stays reachable without
 * scrolling (keyboard, screen readers) and the prerendered HTML has a working
 * control. Give it a `key` that changes after every load: each mount creates a
 * fresh observer, whose initial callback covers the case where the sentinel is
 * still inside the margin after the new items render.
 */
export function LoadMore({
	label,
	onLoad,
}: {
	label: string
	onLoad: () => void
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
					onLoadRef.current()
				}
			},
			// Start rendering well before the reader reaches the end.
			{ rootMargin: "0px 0px 800px 0px" },
		)
		observer.observe(node)
		return () => observer.disconnect()
	}, [])

	return (
		<button
			ref={ref}
			type="button"
			onClick={() => onLoadRef.current()}
			className="label group/roll inline-flex h-12 cursor-pointer items-center gap-3 self-center rounded-full border border-border pr-1.5 pl-5 text-foreground-light outline-none transition-colors duration-500 hover:border-foreground-light hover:bg-foreground-light hover:text-background focus-visible:ring-3 focus-visible:ring-ring/50"
		>
			<RollText>{label}</RollText>
			<span className="flex size-9 items-center justify-center rounded-full border border-current/25">
				<Plus className="size-3.5 transition-transform duration-500 ease-(--ease-out-expo) group-hover/roll:rotate-90 motion-reduce:transition-none" />
			</span>
		</button>
	)
}

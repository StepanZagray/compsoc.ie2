import { useEffect, useRef } from "react"

/**
 * The archive grows as it is read: once the reader is within reach, the next
 * year renders. It is also a real button (keyboard, screen readers, the
 * prerendered page). Give it a `key` that changes after each load so every
 * mount gets a fresh observer.
 */
export function LoadNextYear({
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
			// The huge top margin also counts the button as reached when a
			// jump (End key, a fast fling) carried it past the viewport.
			{ rootMargin: "100000px 0px 800px 0px" },
		)
		observer.observe(node)
		return () => observer.disconnect()
	}, [])

	return (
		<div className="flex justify-center">
			<button
				ref={ref}
				type="button"
				onClick={() => onLoadRef.current()}
				className="inline-flex h-11 cursor-pointer items-center justify-center rounded-md border border-border px-5 font-semibold text-foreground-light text-sm outline-none transition-colors duration-200 hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-ring max-sm:w-full"
			>
				Load {label}
			</button>
		</div>
	)
}

import { ArrowDown } from "lucide-react"
import { useEffect, useRef } from "react"
import { cn } from "#/lib/utils"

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
			className={cn(
				"label inline-flex h-11 cursor-pointer items-center gap-3 self-center rounded-full border border-border pr-1.5 pl-5 text-foreground outline-none",
				"transition-colors duration-500 hover:border-foreground-light hover:bg-foreground-light hover:text-background focus-visible:ring-3 focus-visible:ring-ring/50",
			)}
		>
			{label}
			<span className="flex size-8 items-center justify-center rounded-full border border-current/30">
				<ArrowDown className="size-3.5" />
			</span>
		</button>
	)
}

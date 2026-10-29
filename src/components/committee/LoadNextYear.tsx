import { useEffect, useRef } from "react"
import { Prompt, Window } from "#/components/ui/window"

/**
 * The archive grows as it is read: once the reader is within reach, the next
 * year renders. It is also a real button (keyboard, screen readers, the
 * prerendered page), shown in a small terminal waiting on the next `ls`.
 * Give it a `key` that changes after each load so every mount gets a fresh
 * observer.
 */
export function LoadNextYear({
	year,
	label,
	onLoad,
}: {
	/** The year to load, as in the data ("24-25"). */
	year: string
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
		<Window
			title={`kitty — ls ./${year}`}
			bodyClassName="flex flex-wrap items-center justify-between gap-3 p-4 md:px-5"
		>
			<Prompt path="~/committee" command={`ls ./${year}`} />
			<button
				ref={ref}
				type="button"
				onClick={() => onLoadRef.current()}
				className="inline-flex h-10 cursor-pointer items-center rounded-md border-2 border-border px-4 font-mono text-foreground text-sm outline-none transition-colors duration-300 hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-ring"
			>
				Load {label}
			</button>
		</Window>
	)
}

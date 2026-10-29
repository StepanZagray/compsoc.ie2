import { cn } from "#/lib/utils"

/**
 * Text that rolls on hover: the label slides up out of its line and an
 * identical copy rolls in from below. Hover is taken from the nearest
 * `group/roll` ancestor, so the whole link or button triggers it.
 */
export function RollText({
	children,
	className,
}: {
	children: string
	className?: string
}) {
	return (
		<span
			className={cn(
				"relative inline-flex overflow-hidden",
				className,
			)}
		>
			<span className="block transition-transform duration-700 ease-(--ease-out-expo) group-hover/roll:-translate-y-full group-focus-visible/roll:-translate-y-full motion-reduce:transition-none">
				{children}
			</span>
			<span
				aria-hidden
				className="absolute inset-x-0 top-full block transition-transform duration-700 ease-(--ease-out-expo) group-hover/roll:-translate-y-full group-focus-visible/roll:-translate-y-full motion-reduce:transition-none"
			>
				{children}
			</span>
		</span>
	)
}

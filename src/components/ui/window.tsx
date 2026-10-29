import {
	type CSSProperties,
	type ElementType,
	type HTMLAttributes,
	type ReactNode,
	useRef,
} from "react"
import { useWindowEnter } from "#/hooks/useWindowEnter"
import { cn } from "#/lib/utils"

/**
 * A tiled window. `title` is what the bar shows while it's focused (like a
 * window title in waybar). Focus itself is global (WindowFocus): it follows
 * the mouse, or the middle of the screen on touch. Windows below the fold pop
 * in once when they scroll into view.
 */
export function Window({
	title,
	as: Tag = "section",
	className,
	bodyClassName,
	style,
	children,
	enter = true,
	...rest
}: {
	title: string
	as?: ElementType
	className?: string
	bodyClassName?: string
	style?: CSSProperties
	children: ReactNode
	/** Pop in on scroll (off for windows that are always on screen). */
	enter?: boolean
} & Omit<
	HTMLAttributes<HTMLElement>,
	"title" | "children"
>) {
	const ref = useRef<HTMLElement>(null)
	useWindowEnter(ref, 0.12, enter)
	return (
		<Tag
			ref={ref}
			data-window-title={title}
			className={cn("window min-w-0", className)}
			style={style}
			{...rest}
		>
			<div
				className={cn("window-body h-full", bodyClassName)}
			>
				{children}
			</div>
		</Tag>
	)
}

/** A shell prompt line: `~/path ❯ command`. */
export function Prompt({
	path = "~",
	command,
	className,
	children,
}: {
	path?: string
	command?: string
	className?: string
	children?: ReactNode
}) {
	return (
		<p
			className={cn(
				"font-mono text-muted-foreground text-sm",
				className,
			)}
		>
			<span className="text-accent">{path}</span>{" "}
			<span className="text-accent">❯</span>
			{command && (
				<span className="text-foreground"> {command}</span>
			)}
			{children}
		</p>
	)
}

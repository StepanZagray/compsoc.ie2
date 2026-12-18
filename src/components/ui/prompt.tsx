import type { ReactNode } from "react"
import { cn } from "#/lib/utils"

/**
 * A shell prompt line: the working directory in the accent, then what was
 * typed. The directory is the page's path (`~` on home, `~/events`, ...), so
 * a prompt always says where you are.
 */
export function Prompt({
	cwd = "~",
	children,
	className,
}: {
	cwd?: string
	children?: ReactNode
	className?: string
}) {
	return (
		<p
			// A path and a command, not prose: auto-translate leaves them alone.
			translate="no"
			className={cn(
				"prompt text-muted-foreground",
				className,
			)}
		>
			{/* Only the glyph keeps the accent; the path is quiet (desktop.css). */}
			<span className="text-accent">
				<span className="prompt-dir">{cwd}</span>{" "}
				<span className="prompt-glyph">❯</span>
			</span>
			{children ? <> {children}</> : null}
		</p>
	)
}

/**
 * The block cursor a terminal returns to at its foot, one cell wide (1ch)
 * and centred on the text's em box at any size (`.term-cursor`,
 * styles/desktop.css). In the active window (focused, or under the mouse:
 * the window's `data-focused`) it is filled and blinks as a terminal's block
 * does, on and off in steps; in every other window it is hollow and still,
 * like kitty or foot. The CSS decides both from the window, so a page needs
 * nothing; `hollow` still forces the hollow, still block. Under reduced
 * motion it is a still filled block. The 404's live prompt keeps its own
 * cursor (`nf-blink`, which keeps the character under the block readable),
 * the launcher's input the browser's caret.
 */
export function Cursor({
	hollow = false,
	idle = false,
	className,
}: {
	hollow?: boolean
	/** A tmux pane that is not the active one: no cursor is drawn until
	 * its prompt is typed at (styles/tmux.css). */
	idle?: boolean
	className?: string
}) {
	return (
		<span
			className={cn("term-cursor", className)}
			data-hollow={hollow || undefined}
			data-idle={idle || undefined}
			aria-hidden
		/>
	)
}

import type { ReactNode } from "react"
import { useWindowState } from "#/components/desktop"
import { Cursor, Prompt } from "#/components/ui/prompt"
import { cn } from "#/lib/utils"

/*
 * What the home windows print, shared between them. The windows themselves
 * (frame, prompt line and command, pop-in) are the engine's `Window`; these
 * are the blocks of output inside them.
 */

/**
 * A terminal's output, printed top down under the command and ending with
 * the prompt coming back (`PromptBack`), as a terminal prints it: blocks one
 * empty row apart, what is left of the window empty under the prompt
 * (styles/home.css). Its outer box is a width container for what is laid
 * out by the window's width.
 */
export function Output({
	className,
	children,
}: {
	className?: string
	children: ReactNode
}) {
	return (
		<div className="home-out">
			<div className={cn("home-text", className)}>
				{children}
			</div>
		</div>
	)
}

/**
 * A terminal's heading, the way glow shows markdown: it keeps its hashes,
 * bold at the site's heading step on one row (`home-h2`), touching what it
 * heads.
 */
export function Heading({
	id,
	className,
	children,
}: {
	id?: string
	className?: string
	children: ReactNode
}) {
	return (
		<h2 id={id} className={cn("home-h2", className)}>
			<span className="text-key" aria-hidden>
				##{" "}
			</span>
			{children}
		</h2>
	)
}

/**
 * A command run earlier in the same terminal, as its scrollback shows it:
 * the prompt and the command. The window's own command is the engine's
 * prompt line; this is for the second command of a two-command transcript.
 */
export function Ran({
	command,
	id,
	className,
}: {
	command: string
	id?: string
	className?: string
}) {
	return (
		<div id={id} className={cn("home-ran", className)}>
			<Prompt className="home-prompt">{command}</Prompt>
		</div>
	)
}

/**
 * The prompt coming back once a command has finished: the last thing a
 * terminal prints, at the size of the window's text. Its cursor is solid in
 * the focused window and hollow otherwise (as kitty and foot draw an
 * unfocused terminal). It never blinks: this prompt takes no input.
 */
export function PromptBack({
	className,
	idle = false,
}: {
	className?: string
	/** A tmux pane that isn't the active one: its cursor is not drawn
	 * (tmux draws the cursor in the active pane only) until its prompt is
	 * typed at; it is a shell of its own all the same. */
	idle?: boolean
}) {
	const { focused } = useWindowState()
	return (
		<div className={className} aria-hidden>
			<Prompt className="home-prompt">
				<Cursor hollow={!focused} idle={idle} />
			</Prompt>
		</div>
	)
}

import {
	type ComponentProps,
	type CSSProperties,
	type ElementType,
	type ReactNode,
	type Ref,
	type RefObject,
	useCallback,
	useMemo,
	useRef,
} from "react"
import {
	useDesktop,
	useEmbed,
	useStripWindow,
	useWorkspace,
	type WindowState,
	WindowStateProvider,
} from "#/components/desktop/desktop"
import { cn } from "#/lib/utils"
import { Prompt } from "./prompt"

type WindowOwnProps<T extends ElementType> = {
	as?: T
	/** Plain windows: focus follows the pointer and the keyboard, or never shows. */
	focus?: "pointer" | "none"
	/** Plain windows: focus decided by the caller. */
	focused?: boolean
	/** Strip windows: the command at the window's prompt, its children what it printed. */
	command?: string
	/** Strip windows: the prompt's directory (default: the workspace's, `~`, `~/events`). */
	cwd?: string
	/** Strip windows: a terminal (padded, prompt, scrolls inside) or a viewer (media edge to edge). */
	variant?: "terminal" | "viewer"
	/** A tmux window (`className="tmux"`): its `<Pane>`s' ids, as
	 * `src/lib/windows.ts` lists them. */
	panes?: readonly string[]
}

export type WindowProps<T extends ElementType> =
	WindowOwnProps<T> & Omit<ComponentProps<T>, "as">

/**
 * A window on the desktop: the only container the site has (`.window` in
 * styles.css): rounded, 2px border, frosted, a soft shadow, the accent
 * border when focused.
 *
 * With an `id` and a `title`, inside a `<Workspace>`, it is a **strip
 * window**: a `section` labelled by its title, registered with the engine
 * (deep link `#id`, listed in the taskbar and the launcher), spawned and
 * focused by the engine. A terminal one opens with a prompt and its
 * `command`, and what the command printed (its children) under it, all there
 * as the window pops in. It scrolls inside itself.
 *
 * Anywhere else it is a **plain window**, as before: focus follows the
 * pointer and the keyboard (`focus="pointer"`, the default), or pass
 * `focused` to decide it, or `focus="none"` for a frame that never lights.
 */
export function Window<T extends ElementType = "div">(
	props: WindowProps<T>,
) {
	const workspace = useWorkspace()
	const embed = useEmbed()
	const { id, title } = props as {
		id?: unknown
		title?: unknown
	}
	if (
		workspace &&
		typeof id === "string" &&
		typeof title === "string"
	) {
		if (embed) return <EmbedWindow {...props} />
		return <StripWindow {...props} />
	}
	return <PlainWindow {...props} />
}

function PlainWindow<T extends ElementType>({
	as,
	focus = "pointer",
	focused,
	className,
	command: _command,
	cwd: _cwd,
	variant: _variant,
	...props
}: WindowProps<T>) {
	const Tag: ElementType = as ?? "div"
	return (
		<Tag
			data-focus={focused === undefined ? focus : "none"}
			data-focused={focused || undefined}
			className={cn("window", className)}
			{...props}
		/>
	)
}

/**
 * A strip window of a page embedded for one window (the shell printing it
 * in another terminal): the one named is its content with no frame, as
 * focused as the window it is printed in; every other is nothing.
 */
function EmbedWindow<T extends ElementType>(
	props: WindowProps<T>,
) {
	const embed = useEmbed()
	const { focusedId } = useDesktop()
	const { id, className, children, ref, panes } =
		props as unknown as {
			id: string
			className?: string
			children?: ReactNode
			ref?: Ref<HTMLDivElement>
			panes?: readonly string[]
		}
	const host = embed?.host ?? ""
	const focused = focusedId === host
	const state = useMemo(
		(): WindowState => ({
			id: host,
			index: 0,
			count: 1,
			phase: "open",
			instant: true,
			focused,
		}),
		[host, focused],
	)
	// A tmux window: the pane asked for prints itself (`Pane`).
	if (embed && panes?.includes(embed.only)) {
		return (
			<WindowStateProvider value={state}>
				{children}
			</WindowStateProvider>
		)
	}
	if (embed?.only !== id) return null
	return (
		<WindowStateProvider value={state}>
			<div ref={ref} className={cn("term-view", className)}>
				{children}
			</div>
		</WindowStateProvider>
	)
}

function StripWindow<T extends ElementType>({
	as,
	focus: _focus,
	focused: _focused,
	command,
	cwd,
	variant = "terminal",
	className,
	style,
	children,
	...props
}: WindowProps<T>) {
	const {
		id,
		title,
		ref: userRef,
		panes: _panes,
		...rest
	} = props as unknown as {
		id: string
		title: string
		ref?: Ref<HTMLElement>
		panes?: readonly string[]
	} & Record<string, unknown>
	const el = useRef<HTMLElement>(null)
	const {
		render,
		state,
		cwd: workspaceCwd,
		style: clock,
	} = useStripWindow(id, title, el)
	const setRef = useCallback(
		(node: HTMLElement | null) => {
			el.current = node
			if (typeof userRef === "function") userRef(node)
			else if (userRef) {
				;(
					userRef as RefObject<HTMLElement | null>
				).current = node
			}
		},
		[userRef],
	)
	const Tag: ElementType = as ?? "section"
	const prompted = variant === "terminal" && command

	return (
		<Tag
			ref={setRef}
			id={id}
			aria-label={title}
			tabIndex={-1}
			data-strip-window={variant}
			data-enter={render.enter}
			data-boot={render.mode === "boot" ? "" : undefined}
			data-focus="none"
			data-focused={render.focused || undefined}
			inert={render.inert || undefined}
			className={cn("window strip-window", className)}
			style={
				{
					...clock,
					...(style as CSSProperties | undefined),
				} as CSSProperties
			}
			{...rest}
		>
			{prompted ? (
				<Prompt
					cwd={cwd ?? workspaceCwd}
					className="window-prompt"
				>
					<span className="cmd" translate="no">
						{command}
					</span>
				</Prompt>
			) : null}
			<WindowStateProvider value={state}>
				{children as React.ReactNode}
			</WindowStateProvider>
		</Tag>
	)
}

/**
 * One pane of a tmux window (`<Window className="tmux" panes={[...]}>`,
 * styles/tmux.css): a shell of its own, its command at its top, a file of
 * the workspace's directory with its own deep link. Printed by the shell
 * in another terminal (`cat award.md`), it is its content alone.
 */
export function Pane({
	id,
	command,
	cwd,
	className,
	children,
}: {
	id: string
	command: string
	cwd?: string
	className?: string
	children: ReactNode
}) {
	const embed = useEmbed()
	if (embed) {
		return embed.only === id ? (
			<div className={cn("term-view", className)}>
				{children}
			</div>
		) : null
	}
	return (
		<section
			id={id}
			aria-label={command.split(" ").at(-1)}
			className={cn("tmux-pane", className)}
		>
			<Prompt cwd={cwd} className="window-prompt">
				<span className="cmd" translate="no">
					{command}
				</span>
			</Prompt>
			{children}
		</section>
	)
}

/**
 * A status line on a window's bottom edge, as tmux and a pager draw one:
 * what is running on the left, where you are on the right. Decoration
 * (what it says is in the window's name and its headings).
 */
export function StatusLine({
	left,
	right,
	panes,
}: {
	left: ReactNode
	right?: ReactNode
	/** A tmux window's panes, on the right as links to each (`#about`). */
	panes?: readonly { id: string; label: string }[]
}) {
	const embed = useEmbed()
	if (embed) return null
	return (
		<div className="statusline" translate="no">
			<span className="statusline-left" aria-hidden>
				{left}
			</span>
			{panes ? (
				<nav
					className="statusline-right"
					aria-label="Panes"
				>
					{panes.map((pane, i) => (
						<span key={pane.id}>
							{i > 0 && (
								<span
									className="statusline-sep"
									aria-hidden
								>
									{" │ "}
								</span>
							)}
							<a
								href={`#${pane.id}`}
								className="statusline-link"
							>
								{pane.label}
							</a>
						</span>
					))}
				</nav>
			) : right ? (
				<span className="statusline-right" aria-hidden>
					{right}
				</span>
			) : null}
		</div>
	)
}

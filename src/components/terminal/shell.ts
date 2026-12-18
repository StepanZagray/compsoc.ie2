/**
 * The shell: every terminal window's prompt takes input. Loaded on its own,
 * after the page is interactive (`startShell`, from DesktopProvider), so
 * none of it is in the first load.
 *
 * The site is its file system: `~` is home, each workspace a directory
 * (`~/events`), each window a file in it (`about.md`), as the prompts and
 * the launcher already name them. Nothing a command does leaves the window
 * it was typed in: `cd` changes that terminal's directory, `ls` lists it,
 * and opening a file (`cat about.md`, `open events/archive.log`, or its name
 * alone: `fastfetch`) prints that window's content right there, under the
 * command. `clear` takes it all away again.
 *
 * What a file prints is its **context**: the window it names, live. The
 * page it belongs to is rendered for that one window (`Embed`, through
 * `views.tsx`), in a slot under the command: the same components, with their
 * own state, as on their page. A window shows its own by default; any
 * other is loaded when it is first opened.
 *
 * It works on the DOM the windows already have: the prompt a window ends
 * with (`Prompt` + `Cursor`) gets an input before its cursor, and the
 * scrollback is one element before that prompt. React never renders either.
 */

import { WORKSPACES } from "#/lib/site"
import { toggleTheme } from "#/lib/theme"
import { filesOf as manifestFiles } from "#/lib/windows"
import { closeViews, openView } from "./store"

type Dir = { name: string; path: string; to: string }
type File = { name: string; id: string; dir: Dir }

const HOME = "/home/compsoc"

const DIRS: Dir[] = WORKSPACES.map((ws) => ({
	name: ws.link === "/" ? "~" : ws.link.slice(1),
	path: ws.link,
	to: ws.to,
}))
const ROOT = DIRS.find((dir) => dir.path === "/") as Dir
const SUBDIRS = DIRS.filter((dir) => dir !== ROOT)

/** A directory's files: its windows, by their titles. */
function filesOf(dir: Dir): File[] {
	return manifestFiles(dir.path, true).map((win) => ({
		name: win.file,
		id: win.id,
		dir,
	}))
}

/** The directory of the page on screen: where a terminal starts. */
function pageDir(): Dir {
	const path = location.pathname.replace(/\/$/, "") || "/"
	return DIRS.find((dir) => dir.path === path) ?? ROOT
}

type Found =
	| { kind: "dir"; dir: Dir }
	| { kind: "file"; file: File }
	| null

/**
 * What a path names, from a directory: `about.md`, `events/archive.log`,
 * `~/account`, `..`. A relative path not found there is looked up from home
 * (as with `CDPATH=~`), so `cd committee` works from `~/events`.
 */
function resolve(arg: string, from: Dir): Found {
	// A committee year's directory (`2025-26/bios.md`, as that window's own
	// command names it) holds the one bios.md the page shows.
	const path = arg.replace(/(^|\/)\d{4}-\d{2}\/(?=.)/, "$1")
	return (
		lookup(path, from) ??
		(from === ROOT ? null : lookup(path, ROOT))
	)
}

function lookup(arg: string, from: Dir): Found {
	let path = arg.trim()
	if (path === "") return { kind: "dir", dir: from }
	if (path === "~" || path === HOME)
		return { kind: "dir", dir: ROOT }
	let dir = from
	if (path.startsWith("~/")) {
		dir = ROOT
		path = path.slice(2)
	} else if (path.startsWith(`${HOME}/`)) {
		dir = ROOT
		path = path.slice(HOME.length + 1)
	} else if (path.startsWith("/")) {
		dir = ROOT
		path = path.slice(1)
	}
	const parts = path.split("/").filter(Boolean)
	let found: Found = { kind: "dir", dir }
	for (const part of parts) {
		if (found?.kind !== "dir") return null
		const at: Dir = found.dir
		if (part === ".") continue
		if (part === "..") {
			found = { kind: "dir", dir: ROOT }
			continue
		}
		const sub =
			at === ROOT
				? SUBDIRS.find((d) => d.name === part)
				: undefined
		const file = filesOf(at).find((f) => f.name === part)
		found = sub
			? { kind: "dir", dir: sub }
			: file
				? { kind: "file", file }
				: null
		if (!found) return null
	}
	return found
}

// --- a window's session ----------------------------------------------------------

type Session = {
	/** The window: what scrolls, and what the engine focuses. */
	win: HTMLElement
	/** The terminal itself: the window, or one pane of a tmux window. */
	scope: HTMLElement
	prompt: HTMLElement
	input: HTMLInputElement
	log: HTMLElement
	/** This terminal's directory: the page's, until `cd`. */
	cwd: Dir
}

/** By terminal (`scope`), and by the input each one's prompt was given. */
const sessions = new WeakMap<HTMLElement, Session>()
const byInput = new WeakMap<HTMLElement, Session>()
/** The pane of a tmux window that was typed in last. */
const lastPane = new WeakMap<HTMLElement, HTMLElement>()
const history: string[] = []
let historyAt = 0

function el<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	className: string,
	text?: string,
) {
	const node = document.createElement(tag)
	node.className = className
	if (text !== undefined) node.textContent = text
	return node
}

/**
 * A window's terminals: each pane of a tmux window is a shell of its own,
 * with its own prompt, scrollback and directory; any other window is one.
 */
function panesOf(win: HTMLElement) {
	const panes = [
		...win.querySelectorAll<HTMLElement>(".tmux-pane"),
	].filter((pane) => !pane.closest(".term-log"))
	return panes.length ? panes : [win]
}

/** The terminal a node of a window is in. */
function scopeOf(node: Element, win: HTMLElement) {
	const pane = node.closest<HTMLElement>(".tmux-pane")
	return pane &&
		win.contains(pane) &&
		!pane.closest(".term-log")
		? pane
		: win
}

/** The terminal of a window that typing goes to: the pane used last, or its first. */
function sessionIn(win: HTMLElement): Session | null {
	const last = lastPane.get(win)
	const scope =
		last?.isConnected && win.contains(last)
			? last
			: panesOf(win)[0]
	return sessionOf(scope, win)
}

/** The prompt a terminal ends with: the one holding its last cursor. */
function promptOf(win: HTMLElement) {
	// Not one a printed file brought with it (those are in the log).
	const cursors = [
		...win.querySelectorAll<HTMLElement>(
			".prompt > .term-cursor",
		),
	].filter((cursor) => !cursor.closest(".term-log"))
	return cursors.at(-1)?.parentElement ?? null
}

function sessionOf(
	scope: HTMLElement,
	win: HTMLElement,
): Session | null {
	const known = sessions.get(scope)
	if (known?.input.isConnected && known.log.isConnected)
		return known
	known?.input.remove()
	if (known) closeViews(known.log)
	known?.log.remove()
	const prompt = promptOf(scope)
	const cursor = prompt?.querySelector(".term-cursor")
	if (!prompt || !cursor) return null
	// The prompt takes input now: it is no longer decoration.
	prompt
		.closest("[aria-hidden]")
		?.removeAttribute("aria-hidden")
	const input = el("input", "term-input")
	input.type = "text"
	input.spellcheck = false
	input.autocomplete = "off"
	input.autocapitalize = "off"
	input.setAttribute("autocorrect", "off")
	input.setAttribute("enterkeyhint", "go")
	input.setAttribute(
		"aria-label",
		"Shell: type help for the commands",
	)
	prompt.insertBefore(input, cursor)
	prompt.dataset.live = ""
	const log = el("div", "term-log")
	log.setAttribute("role", "log")
	log.setAttribute("aria-live", "polite")
	prompt.before(log)
	const session = {
		win,
		scope,
		prompt,
		input,
		log,
		cwd: pageDir(),
	}
	sessions.set(scope, session)
	byInput.set(input, session)
	size(input)
	return session
}

/** As wide as what is typed, so the block cursor sits after it. */
function size(input: HTMLInputElement) {
	input.style.setProperty("--n", String(input.value.length))
	const end =
		input.selectionStart === null ||
		input.selectionStart >= input.value.length
	if (end) delete input.dataset.mid
	else input.dataset.mid = ""
}

type Out = (
	text: string,
	tone?: "muted" | "accent" | "error",
) => void

function echo(session: Session, command: string) {
	const row = el("p", "term-echo prompt")
	const head = session.prompt.querySelector(".text-accent")
	if (head) row.append(head.cloneNode(true), " ")
	row.append(el("span", "cmd", command))
	session.log.append(row)
}

function printer(session: Session): Out {
	return (text, tone) => {
		session.log.append(
			el(
				"p",
				tone ? `term-out term-${tone}` : "term-out",
				text,
			),
		)
	}
}

/** `ls`: directories first, in the accent with their slash, then files, in columns. */
function list(session: Session, dir: Dir) {
	const row = el("p", "term-out term-ls")
	if (dir === ROOT) {
		for (const sub of SUBDIRS)
			row.append(el("span", "term-accent", `${sub.name}/`))
	}
	for (const file of filesOf(dir))
		row.append(el("span", "", file.name))
	session.log.append(row)
}

const HELP: [string, string][] = [
	[
		"ls [dir]",
		"what is here: pages are directories, windows files",
	],
	["cd <dir>", "change directory: cd events, cd .., cd ~"],
	["cat <file>", "print a window here: cat about.md"],
	["<file>", "the same, by its name: fastfetch"],
	["pwd", "where you are"],
	["theme", "switch between dark and light"],
	["clear", "take all this away again"],
]

const OPENERS = new Set([
	"cat",
	"head",
	"tail",
	"open",
	"xdg-open",
	"less",
	"more",
	"vim",
	"vi",
	"nvim",
	"nano",
])

const cwdText = (dir: Dir) =>
	dir === ROOT ? "~" : `~/${dir.name}`

/** The prompt says this terminal's directory. */
function showCwd(session: Session) {
	const label = session.prompt.querySelector(".prompt-dir")
	if (label) label.textContent = cwdText(session.cwd)
}

/** What a reader does to take the scroll over. */
const TAKEOVER = [
	"wheel",
	"touchstart",
	"keydown",
	"pointerdown",
]

/**
 * Print a file: its window, live, in a slot under the command. It arrives
 * a moment later (its page's code is loaded when first needed): the window
 * settles on it again once it has a size.
 */
function view(session: Session, file: File) {
	const row = session.log
		.lastElementChild as HTMLElement | null
	const slot = el("div", "term-slot")
	session.log.append(slot)
	openView(slot, file.dir.path, file.id, session.win.id)
	// It grows as it arrives ("reading…", then the window): the terminal
	// settles on it each time, until the reader takes over or it is done.
	const sized = new ResizeObserver(() => {
		if (slot.offsetHeight && row?.isConnected)
			settle(session, row)
	})
	const stop = () => {
		sized.disconnect()
		window.clearTimeout(timer)
		for (const type of TAKEOVER)
			session.win.removeEventListener(type, stop)
	}
	const timer = window.setTimeout(stop, 4000)
	for (const type of TAKEOVER)
		session.win.addEventListener(type, stop, {
			passive: true,
		})
	sized.observe(slot)
	// A window its page does not show just now (a committee year with no
	// bios) prints nothing: say so, as `cat` of an empty file would not.
	window.setTimeout(() => {
		if (slot.isConnected && slot.childElementCount === 0)
			slot.append(
				el(
					"div",
					"term-out term-muted",
					`${file.name}: empty`,
				),
			)
	}, 3000)
}

async function run(session: Session, line: string) {
	const out = printer(session)
	const [name = "", ...args] = line.split(/\s+/)
	const dir = session.cwd
	const arg = args.find((a) => !a.startsWith("-")) ?? ""
	const enter = (to: Dir) => {
		session.cwd = to
		showCwd(session)
	}

	if (name === "help" || name === "man" || name === "?") {
		for (const [usage, what] of HELP) {
			const row = el("p", "term-out term-help")
			row.append(
				el("span", "term-accent", usage),
				el("span", "term-muted", what),
			)
			session.log.append(row)
		}
		return
	}
	if (name === "ls" || name === "ll" || name === "tree") {
		const found = resolve(arg, dir)
		if (!found)
			return out(
				`ls: cannot access '${arg}': No such file or directory`,
				"error",
			)
		if (found.kind === "file") return out(found.file.name)
		return list(session, found.dir)
	}
	if (name === "pwd") {
		return out(dir === ROOT ? HOME : `${HOME}/${dir.name}`)
	}
	if (name === "cd") {
		// Bare `cd` goes home.
		const found = resolve(arg || "~", dir)
		if (!found)
			return out(
				`cd: ${arg}: No such file or directory`,
				"error",
			)
		if (found.kind === "file")
			return out(`cd: ${arg}: Not a directory`, "error")
		return enter(found.dir)
	}
	if (OPENERS.has(name)) {
		if (!arg)
			return out(`${name}: missing file operand`, "error")
		const found = resolve(arg, dir)
		if (!found)
			return out(
				`${name}: ${arg}: No such file or directory`,
				"error",
			)
		if (found.kind === "file")
			return view(session, found.file)
		if (
			name === "cat" ||
			name === "head" ||
			name === "tail"
		)
			return out(`${name}: ${arg}: Is a directory`, "error")
		// Opening a directory: go in and look.
		enter(found.dir)
		return list(session, found.dir)
	}
	if (name === "echo") return out(args.join(" "))
	if (name === "whoami") return out("guest")
	if (name === "date") return out(new Date().toString())
	if (name === "history") {
		history.forEach((entry, i) => {
			out(`${String(i + 1).padStart(4)}  ${entry}`)
		})
		return
	}
	if (name === "theme") return toggleTheme()
	if (name === "exit" || name === "logout")
		return session.input.blur()
	if (name === "sudo") {
		return out(
			"guest is not in the sudoers file. Ask the committee.",
			"error",
		)
	}
	// A file by its name prints it (`fastfetch`, `./about.md`); a
	// directory by its name is entered.
	const found = resolve(name, dir)
	if (found?.kind === "file")
		return view(session, found.file)
	if (found?.kind === "dir" && name !== ".")
		return enter(found.dir)
	out(
		`bash: ${name}: command not found (try help)`,
		"error",
	)
}

/** `clear`: the window as it was, in the page's own directory. */
function clear(session: Session) {
	closeViews(session.log)
	session.log.replaceChildren()
	session.cwd = pageDir()
	showCwd(session)
}

const COMMANDS = [
	"cat",
	"cd",
	"clear",
	"date",
	"echo",
	"help",
	"history",
	"ls",
	"open",
	"pwd",
	"theme",
	"whoami",
]

/** Tab: the one command or path that completes what is typed, or as far as they agree. */
function complete(value: string, cwd: Dir): string {
	const at = value.lastIndexOf(" ")
	const word = value.slice(at + 1)
	// An argument is already there and nothing is typed after it: no second
	// one (Tab would add the only file again on every press, and keep focus).
	if (word === "" && value.trim().includes(" "))
		return value
	let names: string[]
	let stem = ""
	if (at === -1) {
		names = [
			...COMMANDS,
			...filesOf(cwd).map((f) => f.name),
			...(cwd === ROOT
				? SUBDIRS.map((d) => `${d.name}/`)
				: []),
		]
	} else {
		const slash = word.lastIndexOf("/")
		stem = slash === -1 ? "" : word.slice(0, slash + 1)
		const base: Found = stem
			? resolve(stem, cwd)
			: { kind: "dir", dir: cwd }
		if (base?.kind !== "dir") return value
		names = [
			...(base.dir === ROOT
				? SUBDIRS.map((d) => `${d.name}/`)
				: []),
			...filesOf(base.dir).map((f) => f.name),
		]
	}
	const rest = word.slice(stem.length)
	const hits = names.filter((n) => n.startsWith(rest))
	if (hits.length === 0) return value
	let common = hits[0]
	for (const hit of hits) {
		while (!hit.startsWith(common))
			common = common.slice(0, -1)
	}
	const done =
		hits.length === 1 && !common.endsWith("/") ? " " : ""
	return value.slice(0, at + 1) + stem + common + done
}

function toEnd(session: Session) {
	const { win, scope, prompt } = session
	if (scope === win || panesOf(win).at(-1) === scope) {
		win.scrollTo({ top: win.scrollHeight })
		return
	}
	// A pane with another under it: its own prompt at the window's foot.
	const foot =
		prompt.getBoundingClientRect().bottom -
		win.getBoundingClientRect().top +
		win.scrollTop
	win.scrollTo({
		top: Math.max(0, foot - win.clientHeight + 16),
	})
}

/**
 * After a command: its output is read from the command down. The command
 * at the top if the output is taller than the window, else the prompt at
 * the foot.
 */
function settle(session: Session, row: HTMLElement) {
	const { win } = session
	toEnd(session)
	const top =
		row.getBoundingClientRect().top -
		win.getBoundingClientRect().top +
		win.scrollTop
	if (top < win.scrollTop)
		win.scrollTo({ top: Math.max(0, top - 8) })
}

async function submit(session: Session) {
	const { input, log } = session
	const line = input.value.trim()
	input.value = ""
	size(input)
	if (line === "clear" || line === "reset") {
		clear(session)
		session.win.scrollTo({ top: 0 })
	} else {
		echo(session, line)
		const row = log.lastElementChild as HTMLElement
		if (line) await run(session, line)
		settle(session, row)
	}
	if (line && history.at(-1) !== line) history.push(line)
	historyAt = history.length
}

/** The terminal a key or a click belongs to: the active window, if it ends with a prompt. */
function activeTerminal() {
	return document.querySelector<HTMLElement>(
		'.strip-window[data-strip-window="terminal"][data-focused]',
	)
}

const isField = (target: EventTarget | null) =>
	target instanceof HTMLElement &&
	(target.isContentEditable ||
		target.matches("input, textarea, select"))

let started = false

/** Start the shell: from now on, typing goes to the active terminal's prompt. */
export function startShell() {
	if (started) return
	started = true

	// A letter typed anywhere on the desktop (not in a field, not a
	// shortcut): the active terminal's prompt takes it. Focus moves during
	// keydown, so the character lands in the input.
	document.addEventListener(
		"keydown",
		(event) => {
			if (
				event.defaultPrevented ||
				event.ctrlKey ||
				event.metaKey ||
				event.altKey ||
				event.key.length !== 1 ||
				event.key === " " ||
				// The launcher's key: it must not move the reader to a prompt.
				event.key === "/" ||
				isField(event.target) ||
				document.querySelector(
					":popover-open, dialog[open]",
				)
			) {
				return
			}
			const win = activeTerminal()
			const session = win && sessionIn(win)
			if (!session) return
			session.input.focus({ preventScroll: true })
			toEnd(session)
		},
		true,
	)

	// A click on the prompt line is a click in the terminal.
	document.addEventListener("click", (event) => {
		const target = event.target as Element | null
		const prompt = target?.closest<HTMLElement>(".prompt")
		const win = prompt?.closest<HTMLElement>(
			'.strip-window[data-strip-window="terminal"]',
		)
		if (!prompt || !win) return
		const scope = scopeOf(prompt, win)
		if (promptOf(scope) !== prompt) return
		if (getSelection()?.toString()) return
		if (scope !== win) lastPane.set(win, scope)
		sessionOf(scope, win)?.input.focus({
			preventScroll: true,
		})
	})

	// Typing follows the active window: while a prompt has the keyboard
	// and another window becomes the active one, its prompt takes over (a
	// window with no prompt just ends the typing). A prompt never keeps
	// the keyboard in a window that is not the active one.
	new MutationObserver((records) => {
		const typing = document.activeElement
		if (
			!(typing instanceof HTMLInputElement) ||
			!typing.classList.contains("term-input")
		) {
			return
		}
		const active = records
			.map((record) => record.target)
			.find(
				(node): node is HTMLElement =>
					node instanceof HTMLElement &&
					node.hasAttribute("data-focused") &&
					node.matches(".strip-window"),
			)
		if (!active || active.contains(typing)) return
		const next = active.matches(
			'[data-strip-window="terminal"]',
		)
			? sessionIn(active)
			: null
		if (next) next.input.focus({ preventScroll: true })
		else {
			typing.blur()
			active.focus({ preventScroll: true })
		}
	}).observe(document.body, {
		subtree: true,
		attributes: true,
		attributeFilter: ["data-focused"],
	})

	document.addEventListener("input", (event) => {
		const input = event.target
		if (
			input instanceof HTMLInputElement &&
			input.classList.contains("term-input")
		)
			size(input)
	})
	document.addEventListener("selectionchange", () => {
		const input = document.activeElement
		if (
			input instanceof HTMLInputElement &&
			input.classList.contains("term-input")
		)
			size(input)
	})

	document.addEventListener("keydown", (event) => {
		const input = event.target
		if (
			!(input instanceof HTMLInputElement) ||
			!input.classList.contains("term-input")
		) {
			return
		}
		const session = byInput.get(input)
		if (!session) return
		const set = (value: string) => {
			input.value = value
			input.setSelectionRange(value.length, value.length)
			size(input)
		}
		if (event.key === "Enter") {
			event.preventDefault()
			void submit(session)
		} else if (
			event.key === "Tab" &&
			!event.shiftKey &&
			input.value
		) {
			// Only a completion keeps Tab: with nothing to complete it moves
			// focus on, as everywhere else (and Shift+Tab always does).
			const done = complete(input.value, session.cwd)
			if (done === input.value) return
			event.preventDefault()
			set(done)
		} else if (event.key === "ArrowUp") {
			event.preventDefault()
			if (historyAt > 0) set(history[--historyAt])
		} else if (event.key === "ArrowDown") {
			event.preventDefault()
			historyAt = Math.min(historyAt + 1, history.length)
			set(history[historyAt] ?? "")
		} else if (event.ctrlKey && event.key === "l") {
			event.preventDefault()
			clear(session)
		} else if (event.ctrlKey && event.key === "c") {
			if (input.selectionStart !== input.selectionEnd)
				return
			event.preventDefault()
			echo(session, `${input.value}^C`)
			set("")
		} else if (event.key === "Escape") {
			input.blur()
			session.win.focus({ preventScroll: true })
		}
	})
}

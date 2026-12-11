import {
	Link,
	useNavigate,
	useRouterState,
} from "@tanstack/react-router"
import {
	type CSSProperties,
	Fragment,
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react"
import {
	Column,
	useWindowState,
	Workspace,
} from "#/components/desktop"
import { Prompt } from "#/components/ui/prompt"
import { Window } from "#/components/ui/window"
import {
	ACCOUNTS_EMAIL,
	DISCORD_URL,
	EMAIL,
	INSTAGRAM_URL,
	JOIN_URL,
	SOCS_CALENDAR_URL,
	WORKSPACES,
} from "#/lib/site"
import { cn } from "#/lib/utils"
import { filesOf } from "#/lib/windows"

/** Longest path shown before it is cut with an ellipsis. */
const MAX_PATH = 120

/**
 * Longest command kept on one line at the prompt: one that fits on one line
 * of the narrowest phone's window. A longer one wraps.
 */
const MAX_ONE_LINE = 26

/** The path that was asked for, as text relative to home (`nope/`). */
function askedPath(pathname: string): string {
	let path = pathname
	try {
		path = decodeURIComponent(pathname)
	} catch {
		// A malformed escape: show it as it was typed.
	}
	path = path.replace(/^\/+/, "")
	// A leading "-" would be read by cd as an option.
	if (path.startsWith("-")) path = `./${path}`
	return path.length > MAX_PATH
		? `${path.slice(0, MAX_PATH - 1)}…`
		: path
}

/** The path as it would be typed at the prompt: quoted if the shell needs it. */
function shellWord(path: string): string {
	return /^[\w./:@%+,=-]+$/.test(path) &&
		!path.startsWith("~")
		? path
		: `'${path.replaceAll("'", `'\\''`)}'`
}

/**
 * Home's directories, as `*\/` lists them (sorted), each with the files in
 * it: the windows of that workspace, by the names the taskbar gives them,
 * sorted as `tree` sorts them. A file is its window's deep link.
 */
type Dir = {
	name: string
	to: (typeof WORKSPACES)[number]["to"]
	files: Array<{ name: string; hash: string }>
}
const DIRS: Dir[] = WORKSPACES.filter(
	(item) => item.link !== "/",
)
	.map((item) => ({
		name: item.link.slice(1),
		to: item.to,
		files: filesOf(item.link)
			.map((entry) => ({
				name: entry.file,
				hash: entry.id,
			}))
			.sort((a, b) => a.name.localeCompare(b.name)),
	}))
	.sort((a, b) => a.name.localeCompare(b.name))

/** Cells between tree's columns. */
const TREE_GAP = 3

/**
 * Window widths, in cells, at which tree may take more columns: the
 * stylesheet asks `@container window (width >= <step>ch)` for each
 * (constitution.css, .nf-ls), and the tree says how many rows it needs
 * there.
 */
const TREE_STEPS = [36, 44, 52, 60, 68, 76, 84] as const

/**
 * A window under 36 cells (a 360px phone): tree's branches a cell shorter
 * ("├─ ") and its columns a cell apart, so it still takes two columns and
 * the live prompt stays on the first screen (constitution.css).
 */
const TREE_NARROW = { step: 32, branch: 3, gap: 1 } as const

/** A directory's lines in tree: its name, then a line for each file. */
const linesOf = (dir: Dir) => 1 + dir.files.length

/** Its widest line, in cells: `name/`, or a branch (4) and a file. */
const widthOf = (dir: Dir, branch = 4) =>
	Math.max(
		dir.name.length + 1,
		...dir.files.map((file) => branch + file.name.length),
	)

/**
 * tree's lines in columns, the way `ls -C` fills a wide terminal: down
 * one column and on into the next, each directory kept whole. For every
 * width in TREE_STEPS, the fewest rows the directories fit in at that
 * width (`--nf-r<step>`; `--nf-r1`, all of them in one column; and
 * `--nf-r32`, the narrow tree's, TREE_NARROW). The grid
 * fills its columns in the same order (grid-auto-flow: column), so the
 * number of rows is all it needs to lay them out the same.
 */
function treeLayout(dirs: Dir[]): Record<string, number> {
	const total = dirs.reduce(
		(sum, dir) => sum + linesOf(dir),
		0,
	)
	const tallest = Math.max(...dirs.map(linesOf))
	const widthAt = (
		rows: number,
		branch: number,
		gap: number,
	) => {
		let width = 0
		let column = 0
		let used = 0
		for (const dir of dirs) {
			if (used > 0 && used + linesOf(dir) > rows) {
				width += column + gap
				column = 0
				used = 0
			}
			used += linesOf(dir)
			column = Math.max(column, widthOf(dir, branch))
		}
		return width + column
	}
	const rowsAt = (
		step: number,
		branch = 4,
		gap = TREE_GAP,
	) => {
		for (let at = tallest; at < total; at++) {
			if (widthAt(at, branch, gap) <= step) return at
		}
		return total
	}
	const layout: Record<string, number> = {
		"--nf-r1": total,
		[`--nf-r${TREE_NARROW.step}`]: rowsAt(
			TREE_NARROW.step,
			TREE_NARROW.branch,
			TREE_NARROW.gap,
		),
	}
	for (const step of TREE_STEPS) {
		layout[`--nf-r${step}`] = rowsAt(step)
	}
	return layout
}

const TREE = treeLayout(DIRS)

/** Optimal string alignment distance: a swap of two letters counts once. */
function distance(a: string, b: string): number {
	const d = Array.from({ length: a.length + 1 }, (_, i) =>
		Array.from({ length: b.length + 1 }, (_, j) =>
			i === 0 ? j : j === 0 ? i : 0,
		),
	)
	for (let i = 1; i <= a.length; i++) {
		for (let j = 1; j <= b.length; j++) {
			const cost = a[i - 1] === b[j - 1] ? 0 : 1
			d[i][j] = Math.min(
				d[i - 1][j] + 1,
				d[i][j - 1] + 1,
				d[i - 1][j - 1] + cost,
			)
			if (
				i > 1 &&
				j > 1 &&
				a[i - 1] === b[j - 2] &&
				a[i - 2] === b[j - 1]
			) {
				d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
			}
		}
	}
	return d[a.length][b.length]
}

/**
 * The directory the asked path most likely meant: its first part spelled
 * a letter or two off (`comittee`), cut short (`event`), run on
 * (`events2019`), or right with a wrong rest (`events/nope`). None if
 * nothing is that close.
 */
function didYouMean(asked: string): Dir | null {
	const first = (
		asked.replace(/^\.\//, "").split("/")[0] ?? ""
	)
		.toLowerCase()
		.replace(/[^a-z0-9-]/g, "")
	if (first.length < 2) return null
	let best: Dir | null = null
	let bestScore = Number.POSITIVE_INFINITY
	for (const dir of DIRS) {
		const score =
			first === dir.name ||
			(first.length >= 3 && dir.name.startsWith(first)) ||
			first.startsWith(dir.name)
				? 0
				: distance(first, dir.name)
		if (score < bestScore) {
			best = dir
			bestScore = score
		}
	}
	const allowed = first.length >= 6 ? 2 : 1
	return bestScore <= allowed ? best : null
}

/**
 * The 404 workspace: one terminal, the whole screen. Its session, as bash
 * would print it: the `cd` into the path you asked for (typed at the prompt
 * as the window opens), bash's own error for it (the page's h1), then what
 * is here: `tree` of home's directories, every directory and file a way in.
 * Last,
 * the prompt, live: it takes what you type, and when the path asked for was
 * a slip of the keys it offers the directory meant, as a grey
 * autosuggestion that Enter accepts.
 *
 * Its title and noindex are the root's (routes/__root.tsx, head()).
 */
export function NotFound() {
	// The path this 404 is for: the resolved one, so a link out of here
	// doesn't rewrite the error for the page we are leaving to.
	const pathname = useRouterState({
		select: (state) =>
			(state.resolvedLocation ?? state.location).pathname,
	})
	const asked = askedPath(pathname)
	const command = `cd ${shellWord(asked)}`
	const meant = didYouMean(asked)
	return (
		<Workspace label="Not found">
			<Column width="full">
				<Window
					id="shell"
					title="bash"
					command={command}
					cwd="~"
					className="nf"
					data-long={
						command.length > MAX_ONE_LINE ? "" : undefined
					}
				>
					<h1 className="nf-error">
						<span className="sr-only">
							Page not found:{" "}
						</span>
						bash: cd: {asked}: No such file or directory
					</h1>
					<Gap />
					<Tree />
					<Gap />
					<Shell meant={meant} />
				</Window>
			</Column>
		</Workspace>
	)
}

/**
 * The empty row before the next prompt (a command's output is on the rows
 * right under it, as a shell prints it; constitution.css, .nf-gap).
 */
function Gap() {
	return <div aria-hidden className="nf-gap" />
}

/**
 * What is here: `tree` of home's directories, each with its files (the
 * windows of that page), every one a way in.
 */
function Tree() {
	return (
		<>
			<div className="nf-tree-cmd">
				<Prompt>
					<span className="text-foreground">
						tree --noreport */
					</span>
				</Prompt>
			</div>
			<TreeLines dirs={DIRS} />
		</>
	)
}

/**
 * Tree's lines: each directory, then its files on branches, in as many
 * columns as the window holds (treeLayout).
 */
function TreeLines({ dirs }: { dirs: Dir[] }) {
	return (
		<ul
			className="nf-ls"
			aria-label="Pages"
			style={
				(dirs === DIRS
					? TREE
					: treeLayout(dirs)) as CSSProperties
			}
		>
			{dirs.map((dir) => {
				return (
					<li
						key={dir.to}
						style={{ "--n": linesOf(dir) } as CSSProperties}
					>
						<span className="nf-row">
							<Link to={dir.to} className="nf-dir">
								{dir.name}/
							</Link>
						</span>
						<ul className="nf-files">
							{dir.files.map((file, at) => {
								return (
									<li key={file.hash} className="nf-row">
										<span
											aria-hidden
											className="nf-branch"
											data-last={
												at === dir.files.length - 1 ||
												undefined
											}
										/>
										<Link
											to={dir.to}
											hash={file.hash}
											className="nf-file"
										>
											{file.name}
										</Link>
									</li>
								)
							})}
						</ul>
					</li>
				)
			})}
		</ul>
	)
}

/** A link out of the site, its address as the text. */
function Out({
	href,
	children,
}: {
	href: string
	children: ReactNode
}) {
	return (
		<a
			href={href}
			className="link"
			{...(href.startsWith("http")
				? { target: "_blank", rel: "noreferrer" }
				: {})}
		>
			{children}
		</a>
	)
}

/** A web address without its scheme and trailing slash. */
const bare = (url: string) =>
	url.replace(/^https?:\/\//, "").replace(/\/$/, "")

/**
 * What `cat` prints for each file (by its window's id): the window's gist
 * in the window's own words, and the ways to act on it it gives. Kept short
 * and true; `less` opens the window itself.
 */
const READS: Record<
	string,
	{ lead?: string; kv?: Array<[string, ReactNode]> }
> = {
	"account-get": {
		lead: "Every member gets a free account on our servers: host a site, keep files, learn your way around a real Linux box.",
		kv: [
			["storage", "5 GB of server space"],
			["shell", "SSH with tunnelling"],
			["price", "free while you're a member"],
		],
	},
	"account-username": {
		lead: "Your login, and the name in your email address.",
		kv: [["email", "you@compsoc.ie"]],
	},
	"account-request": {
		kv: [
			[
				"to",
				<Out key="to" href={`mailto:${ACCOUNTS_EMAIL}`}>
					{ACCOUNTS_EMAIL}
				</Out>,
			],
			["subject", "CompSoc account request"],
		],
	},
	committee: {
		lead: "The students who run CompSoc, elected by the members every year.",
		kv: [
			[
				"account",
				<Out
					key="account"
					href={`mailto:${ACCOUNTS_EMAIL}`}
				>
					{ACCOUNTS_EMAIL}
				</Out>,
			],
			[
				"discord",
				<Out key="discord" href={DISCORD_URL}>
					{bare(DISCORD_URL)}
				</Out>,
			],
		],
	},
	text: {
		lead: "CompSoc's rules, article by article, from its name to its dissolution.",
	},
	"contact-reach": {
		kv: [
			[
				"discord",
				<Out key="discord" href={DISCORD_URL}>
					{bare(DISCORD_URL)}
				</Out>,
			],
			[
				"instagram",
				<Out key="instagram" href={INSTAGRAM_URL}>
					@{bare(INSTAGRAM_URL).split("/").pop()}
				</Out>,
			],
			[
				"email",
				<Out key="email" href={`mailto:${EMAIL}`}>
					{/* Breaks before @ and each dot, never inside a word. */}
					{EMAIL.split(/(?=[@.])/).map((part, at) => (
						<Fragment key={part + String(at)}>
							{at > 0 && <wbr />}
							{part}
						</Fragment>
					))}
				</Out>,
			],
			[
				"join",
				<Out key="join" href={JOIN_URL}>
					{new URL(JOIN_URL).host}
				</Out>,
			],
		],
	},
	"contact-instagram": {
		kv: [
			[
				"instagram",
				<Out key="instagram" href={INSTAGRAM_URL}>
					@{bare(INSTAGRAM_URL).split("/").pop()}
				</Out>,
			],
			["posts", "posters and announcements"],
		],
	},
	"contact-where": {
		kv: [
			["where", "Áras na Mac Léinn, University of Galway"],
		],
	},
	"up-next": {
		lead: "What's on next.",
		kv: [
			[
				"calendar",
				<Out key="calendar" href={SOCS_CALENDAR_URL}>
					{new URL(SOCS_CALENDAR_URL).host}
				</Out>,
			],
		],
	},
	archive: {
		lead: "Every event we've run: workshops, talks, hack nights, game jams, CTFs and the odd trip.",
	},
}

/** A file, as `cat` prints it. */
function Cat({ hash }: { hash: string }) {
	const read = READS[hash]
	if (!read) return null
	return (
		<>
			{read.lead && <p>{read.lead}</p>}
			{read.kv && (
				<dl className="kv">
					{read.kv.map(([key, value]) => (
						<Fragment key={key}>
							<dt>{key}</dt>
							<dd>{value}</dd>
						</Fragment>
					))}
				</dl>
			)}
		</>
	)
}

/** Commands that open a file: here, its window. */
const OPENERS = new Set([
	"less",
	"more",
	"open",
	"xdg-open",
	"vi",
	"vim",
	"nvim",
	"nano",
])

/** Words the first word of a line completes to. */
const COMMANDS = [
	"cat",
	"cd",
	"clear",
	"less",
	"ls",
	"tree",
]

/** Where a path leads: a directory, a file in one, or nowhere. */
type Place =
	| { kind: "home" }
	| { kind: "dir"; dir: Dir }
	| { kind: "file"; dir: Dir; hash: string }
	| { kind: "none" }

function resolve(path: string): Place {
	const clean = path
		.trim()
		.replace(/^~(?=\/|$)/, "")
		.replace(/^(\.\/)+/, "")
		.replace(/^\/+/, "")
	const parts = clean
		.split("/")
		.filter((part) => part && part !== ".")
	if (
		parts.length === 0 ||
		parts.every((part) => part === "..")
	) {
		return { kind: "home" }
	}
	const dir = DIRS.find(
		(item) => item.name === parts[0].toLowerCase(),
	)
	if (!dir) return { kind: "none" }
	if (parts.length === 1) return { kind: "dir", dir }
	const file = dir.files.find(
		(item) => item.name === parts[1],
	)
	return file && parts.length === 2
		? { kind: "file", dir, hash: file.hash }
		: { kind: "none" }
}

/** The longest start every word shares. */
function sharedStart(words: string[]): string {
	if (words.length === 0) return ""
	let start = words[0]
	for (const word of words) {
		while (!word.startsWith(start))
			start = start.slice(0, -1)
	}
	return start
}

/**
 * What Tab does to the line, as bash completes it: the first word from the
 * commands and the directories, an argument from the directories or, after
 * `dir/`, its files. `add` is what every match agrees on past what is
 * typed; `matches`, all of them (a second Tab lists them).
 */
function completion(line: string): {
	add: string
	matches: string[]
} {
	const none = { add: "", matches: [] }
	const one = /^(\S*)$/.exec(line)
	const two = /^(\S+)\s+(\S*)$/.exec(line)
	let word: string
	let words: string[]
	if (one) {
		word = one[1]
		if (!word) return none
		words = [
			...COMMANDS,
			...DIRS.map((dir) => `${dir.name}/`),
		]
	} else if (two) {
		word = two[2]
		const slash = word.indexOf("/")
		if (slash === -1) {
			words = DIRS.map((dir) => `${dir.name}/`)
		} else {
			const dir = DIRS.find(
				(item) => item.name === word.slice(0, slash),
			)
			if (!dir || two[1] === "cd") return none
			words = dir.files.map(
				(file) => `${dir.name}/${file.name}`,
			)
		}
	} else {
		return none
	}
	const matches = words.filter((item) =>
		item.startsWith(word),
	)
	const start = sharedStart(matches)
	return {
		add:
			start.length > word.length
				? start.slice(word.length)
				: "",
		matches,
	}
}

/** One command run at the live prompt, and what it printed. */
type Entry = { id: number; line: string; out: ReactNode }

/** Most commands kept on screen, as a short scrollback. */
const KEEP = 6

/**
 * The prompt, back and live: the last line of the session. It is a real
 * (if small) shell: `cd` into a directory, `less` a file (`vim` ... too)
 * or a directory's name alone, and you are there; `cat` a file prints its
 * gist (READS); `ls` and `tree` list what is here, `clear` clears,
 * anything else is not found. Tab and → take
 * the completion shown in grey; on an empty line the grey is the directory
 * the asked path most likely meant, and Enter takes it. The window passes
 * keys typed into it to the line, so a visitor can simply start typing.
 */
function Shell({ meant }: { meant: Dir | null }) {
	const navigate = useNavigate()
	const { focused } = useWindowState()
	const input = useRef<HTMLInputElement>(null)
	const [value, setValue] = useState("")
	const [caret, setCaret] = useState(0)
	const [active, setActive] = useState(false)
	const [log, setLog] = useState<Entry[]>([])
	const [cleared, setCleared] = useState(false)
	const nextId = useRef(0)

	const suggestion = meant ? `cd ${meant.name}/` : ""
	const completed = completion(value)
	const ghost =
		caret < value.length
			? ""
			: value === ""
				? suggestion
				: completed.add

	// Keys typed with nothing else taking them (the page itself, the window,
	// a link in it) go to the line, as a focused terminal takes them; Enter
	// runs it unless it is a link's. `/` stays the launcher's, Space and the
	// arrows the window's.
	const runLine = useRef<(line: string) => void>(() => {})
	useEffect(() => {
		const field = input.current
		const win = field?.closest<HTMLElement>(".nf")
		if (!field || !win) return
		const onKeyDown = (event: globalThis.KeyboardEvent) => {
			const target = event.target
			const page =
				target === document.body ||
				target === document.documentElement ||
				target === win
			if (
				event.defaultPrevented ||
				event.ctrlKey ||
				event.metaKey ||
				event.altKey ||
				target === field ||
				!(
					page ||
					(target instanceof Node && win.contains(target))
				)
			) {
				return
			}
			if (event.key === "Enter") {
				if (!page) return
				event.preventDefault()
				const line = field.value
				setValue("")
				setCaret(0)
				runLine.current(line)
				return
			}
			if (
				event.key.length !== 1 ||
				event.key === " " ||
				event.key === "/"
			) {
				return
			}
			event.preventDefault()
			const next = field.value + event.key
			field.focus({ preventScroll: true })
			setValue(next)
			setCaret(next.length)
		}
		document.addEventListener("keydown", onKeyDown)
		return () =>
			document.removeEventListener("keydown", onKeyDown)
	}, [])

	// The window: marked cleared, and kept scrolled to its last line.
	useEffect(() => {
		const win = input.current?.closest<HTMLElement>(".nf")
		if (!win) return
		win.toggleAttribute("data-cleared", cleared)
		if (log.length > 0) win.scrollTop = win.scrollHeight
	}, [log, cleared])

	const print = (line: string, out: ReactNode = null) => {
		const id = nextId.current++
		setLog((items) =>
			[...items, { id, line, out }].slice(-KEEP),
		)
	}

	const go = (place: Place) => {
		if (place.kind === "home") navigate({ to: "/" })
		else if (place.kind === "dir")
			navigate({ to: place.dir.to })
		else if (place.kind === "file") {
			navigate({ to: place.dir.to, hash: place.hash })
		}
	}

	const run = (raw: string) => {
		const line = raw.trim()
		const [word = "", ...args] = line.split(/\s+/)
		const path = args.join(" ")
		if (!line) {
			if (meant) go({ kind: "dir", dir: meant })
			else print("")
			return
		}
		if (word === "clear") {
			setLog([])
			setCleared(true)
			return
		}
		if (word === "cd") {
			const place = resolve(path)
			if (place.kind === "home" || place.kind === "dir") {
				go(place)
			} else {
				print(
					line,
					`bash: cd: ${path}: ${
						place.kind === "file"
							? "Not a directory"
							: "No such file or directory"
					}`,
				)
			}
			return
		}
		if (word === "ls" || word === "tree") {
			const place = resolve(path)
			if (place.kind === "none") {
				print(
					line,
					word === "ls"
						? `ls: cannot access '${path}': No such file or directory`
						: `${path}  [error opening dir]`,
				)
			} else if (place.kind === "file") {
				print(line, <FileName place={place} />)
			} else if (word === "tree") {
				print(
					line,
					<TreeLines
						dirs={place.kind === "dir" ? [place.dir] : DIRS}
					/>,
				)
			} else {
				print(line, <Listing place={place} />)
			}
			return
		}
		if (word === "cat") {
			const place = resolve(path)
			if (place.kind === "file" && READS[place.hash]) {
				print(line, <Cat hash={place.hash} />)
			} else if (place.kind === "file") {
				go(place)
			} else if (place.kind === "none" || !path) {
				print(
					line,
					path
						? `cat: ${path}: No such file or directory`
						: "cat: missing operand",
				)
			} else {
				print(line, `cat: ${path}: Is a directory`)
			}
			return
		}
		if (OPENERS.has(word)) {
			const place = resolve(path)
			if (place.kind === "file") go(place)
			else if (place.kind === "none" || !path) {
				print(
					line,
					`${word}: ${path || "missing operand"}${
						path ? ": No such file or directory" : ""
					}`,
				)
			} else {
				print(line, `${word}: ${path}: Is a directory`)
			}
			return
		}
		// A directory or a file named alone: there (as `shopt -s autocd`
		// does for a directory).
		const place = resolve(word)
		if (args.length === 0 && place.kind !== "none") {
			go(place)
			return
		}
		print(line, `bash: ${word}: command not found`)
	}

	useEffect(() => {
		runLine.current = run
	})

	const onKeyDown = (
		event: KeyboardEvent<HTMLInputElement>,
	) => {
		const field = event.currentTarget
		if (event.key === "Enter") {
			event.preventDefault()
			const line = field.value
			setValue("")
			setCaret(0)
			run(line)
			return
		}
		const atEnd =
			field.selectionStart === field.value.length &&
			field.selectionEnd === field.value.length
		if (
			ghost &&
			atEnd &&
			value !== "" &&
			(event.key === "Tab" || event.key === "ArrowRight") &&
			!event.shiftKey
		) {
			event.preventDefault()
			const next = value + ghost
			setValue(next)
			setCaret(next.length)
		} else if (
			event.key === "Tab" &&
			!event.shiftKey &&
			atEnd &&
			completed.matches.length > 1
		) {
			// Nothing more to add: bash lists the matches under the line and
			// gives the line back as it was.
			event.preventDefault()
			print(
				value,
				<span className="nf-cols">
					{completed.matches.map((item) => (
						<span key={item}>
							{item.split("/").pop() || item}
						</span>
					))}
				</span>,
			)
		} else if (
			event.key === "ArrowRight" &&
			atEnd &&
			value === "" &&
			suggestion
		) {
			event.preventDefault()
			setValue(suggestion)
			setCaret(suggestion.length)
		} else if (event.key === "Escape" && value) {
			event.preventDefault()
			setValue("")
			setCaret(0)
		}
	}

	// The cell under the cursor: a typed character, or the completion's
	// first, drawn in reverse video as a terminal draws a block cursor.
	const under =
		caret < value.length ? value[caret] : (ghost[0] ?? " ")
	return (
		<div className="nf-next">
			{log.map((entry) => (
				<div key={entry.id} className="nf-entry">
					<Prompt>
						<span className="text-foreground">
							{entry.line}
						</span>
					</Prompt>
					{entry.out && (
						<div className="nf-out">{entry.out}</div>
					)}
				</div>
			))}
			<form
				className="nf-line"
				onSubmit={(event) => event.preventDefault()}
			>
				<span aria-hidden className="text-accent">
					<span className="prompt-dir">~</span>{" "}
					<span className="prompt-glyph">❯</span>
				</span>
				<label className="nf-field">
					<span className="sr-only">
						Command
						{meant ? `; Enter for ${suggestion}` : ""}
					</span>
					<span aria-hidden className="nf-mirror">
						{value.slice(0, caret)}
						<span
							// A key pressed starts the blink over, solid, as a
							// terminal does, so the cell is never off mid-word.
							key={`${caret}:${value}`}
							className={cn(
								"nf-cursor",
								caret >= value.length &&
									ghost &&
									"nf-ghost",
								// Solid while keys reach the line (the field, or
								// the window, which passes them on), as a focused
								// terminal draws it; hollow otherwise.
								active || focused
									? "nf-cursor-on nf-blink"
									: "nf-cursor-off",
							)}
						>
							{under}
						</span>
						{value.slice(caret + 1)}
						{ghost.length > 1 && (
							<span className="nf-ghost">
								{ghost.slice(1)}
							</span>
						)}
					</span>
					<input
						ref={input}
						type="text"
						value={value}
						maxLength={64}
						autoComplete="off"
						autoCapitalize="off"
						autoCorrect="off"
						spellCheck={false}
						enterKeyHint="go"
						className="nf-input"
						onChange={(event) => {
							setValue(event.target.value)
							setCaret(
								event.target.selectionStart ??
									event.target.value.length,
							)
						}}
						onSelect={(event) =>
							setCaret(
								event.currentTarget.selectionStart ??
									event.currentTarget.value.length,
							)
						}
						onFocus={() => setActive(true)}
						onBlur={() => setActive(false)}
						onKeyDown={onKeyDown}
					/>
				</label>
			</form>
		</div>
	)
}

/** What `ls` prints for home or a directory, every name a way in. */
function Listing({
	place,
}: {
	place: Extract<Place, { kind: "home" | "dir" }>
}) {
	if (place.kind === "dir") {
		return (
			<span className="nf-cols">
				{place.dir.files.map((file) => (
					<Link
						key={file.hash}
						to={place.dir.to}
						hash={file.hash}
						className="nf-file"
					>
						{file.name}
					</Link>
				))}
			</span>
		)
	}
	return (
		<span className="nf-cols">
			{DIRS.map((dir) => (
				<Link key={dir.to} to={dir.to} className="nf-dir">
					{dir.name}/
				</Link>
			))}
		</span>
	)
}

/** A file named to `ls` or `tree`: its path, the way to it. */
function FileName({
	place,
}: {
	place: Extract<Place, { kind: "file" }>
}) {
	const file = place.dir.files.find(
		(item) => item.hash === place.hash,
	)
	return (
		<Link
			to={place.dir.to}
			hash={place.hash}
			className="nf-file"
		>
			{place.dir.name}/{file?.name}
		</Link>
	)
}

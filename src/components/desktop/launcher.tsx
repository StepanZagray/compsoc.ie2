import { Link } from "@tanstack/react-router"
import {
	memo,
	type KeyboardEvent as ReactKeyboardEvent,
	type MouseEvent as ReactMouseEvent,
	type ReactNode,
	useEffect,
	useId,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from "react"
import { flushSync } from "react-dom"
import { cwdOf, useDesktop } from "#/components/desktop"
import {
	trimPath,
	useShownPath,
} from "#/components/desktop/desktop"
import { useIsHydrating } from "#/hooks/useIsHydrating"
import {
	DISCORD_URL,
	EMAIL,
	INSTAGRAM_URL,
	JOIN_URL,
	SOCS_CALENDAR_URL,
	WORKSPACES,
} from "#/lib/site"
import {
	setTheme,
	toggleTheme,
	useTheme,
} from "#/lib/theme"
import { windowsOf } from "#/lib/windows"

/** The launcher's element id: the bar's logo opens it (`popovertarget`). */
export const LAUNCHER_ID = "launcher"

type WorkspaceTo = (typeof WORKSPACES)[number]["to"]

const ALL_WORKSPACES = WORKSPACES

type Common = {
	key: string
	/** What the row says; the part the filter highlights. */
	label: string
	/** The quiet column on the right: where it is, or where it goes. */
	hint: string
	/** The workspace you're on, or the window that has focus. */
	current?: boolean
}
type Item =
	| (Common & { kind: "workspace"; to: WorkspaceTo })
	| (Common & {
			kind: "window"
			to: WorkspaceTo
			id: string
			/** On the workspace on screen: focus it rather than navigate. */
			here: boolean
	  })
	| (Common & {
			kind: "link"
			href: string
			external: boolean
	  })
	/** Does something here: the theme switch. */
	| (Common & { kind: "command"; run: () => void })

type Group = {
	name: string
	/** Its heading, where that is not its name (the phone's menu). */
	title?: string
	/** The phone's menu, before a search: the links as chips. */
	layout?: "chips"
	items: Item[]
}

/** A phone: the bar is at the bottom and the launcher is its menu. */
const PHONE = "(width < 48rem)"
/** A phone under a finger: nothing to show a keyboard's choice to. */
const PHONE_TOUCH = "(width < 48rem) and (pointer: coarse)"

/** A media query, live; false on the server and while hydrating. */
function useMedia(query: string) {
	return useSyncExternalStore(
		(listener) => {
			const media = matchMedia(query)
			media.addEventListener("change", listener)
			return () =>
				media.removeEventListener("change", listener)
		},
		() => matchMedia(query).matches,
		() => false,
	)
}

/** A row the query matched, and where (the letters it lights). */
type Row = {
	item: Item
	on: "label" | "hint"
	hits: number[]
	score: number
	/** A section listed under its page (the phone's menu): a branch of the
	 * page's tree, `last` the one that ends it. */
	sub?: "mid" | "last"
}

/** The prompt's directory: the 404 (no path) is home's `~`, like its page. */
export const promptCwd = (path: string) =>
	cwdOf(path.startsWith("/") ? path : "/")

/**
 * The old footer's links, and the society's other doors. Real addresses
 * only; the hint is the address a row goes to.
 */
const LINKS: Item[] = [
	{
		kind: "link",
		key: "join",
		label: "Join CompSoc",
		hint: "socs.universityofgalway.ie",
		href: JOIN_URL,
		external: true,
	},
	{
		kind: "link",
		key: "discord",
		label: "Discord",
		hint: "discord.compsoc.ie",
		href: DISCORD_URL,
		external: true,
	},
	{
		kind: "link",
		key: "instagram",
		label: "Instagram",
		hint: "@compsocgalway",
		href: INSTAGRAM_URL,
		external: true,
	},
	{
		kind: "link",
		key: "email",
		label: "Email",
		hint: EMAIL,
		href: `mailto:${EMAIL}`,
		external: false,
	},
	{
		kind: "link",
		key: "calendar",
		label: "Societies calendar",
		hint: "socs.universityofgalway.ie",
		href: SOCS_CALENDAR_URL,
		external: true,
	},
]

/** A word starts at `i`: the text's start, after a separator, or where
    letters turn to digits or back (`ctf-2026`, `~/events`). */
const startsWord = (t: string, i: number) =>
	i === 0 ||
	/[\s/._@#~:-]/.test(t[i - 1]) ||
	/\d/.test(t[i]) !== /\d/.test(t[i - 1])

const span = (from: number, length: number) =>
	Array.from({ length }, (_, k) => from + k)

/** The query as runs that each start a word, in order; the longest first. */
function wordRuns(
	q: string,
	t: string,
	qi: number,
	from: number,
): number[] | null {
	if (qi === q.length) return []
	for (let j = from; j < t.length; j++) {
		if (t[j] !== q[qi] || !startsWord(t, j)) continue
		let length = 0
		while (
			qi + length < q.length &&
			t[j + length] === q[qi + length]
		)
			length++
		for (let l = length; l >= 1; l--) {
			const rest = wordRuns(q, t, qi + l, j + l)
			if (rest) return [...span(j, l), ...rest]
		}
	}
	return null
}

/**
 * Matches the query against text the row shows, case ignored, strictly: the
 * query in one run (best at the start, then at a word's start, then inside a
 * word, which a single letter doesn't get), or in runs that each start a word
 * (`ctfp` in ctf-2026.png, `sc` in Societies calendar). Scattered letters
 * don't match. Returns a score and the matched positions, or null.
 */
function match(
	query: string,
	text: string,
): { score: number; hits: number[] } | null {
	const q = query.toLowerCase()
	const t = text.toLowerCase()
	if (!q) return { score: 0, hits: [] }
	let best: { score: number; hits: number[] } | null = null
	for (
		let at = t.indexOf(q);
		at !== -1;
		at = t.indexOf(q, at + 1)
	) {
		const word = startsWord(t, at)
		if (!word && q.length < 2) continue
		const score =
			(at === 0 ? 100 : word ? 80 : 50) - at * 0.1
		if (!best || score > best.score) {
			best = { score, hits: span(at, q.length) }
		}
	}
	if (best) return best
	const hits = wordRuns(q, t, 0, 0)
	if (!hits) return null
	let runs = 1
	for (let i = 1; i < hits.length; i++) {
		if (hits[i] !== hits[i - 1] + 1) runs++
	}
	return { score: 60 - 5 * runs, hits }
}

/** Text with the matched characters marked. */
function Highlighted({
	text,
	hits,
}: {
	text: string
	hits: number[]
}) {
	if (hits.length === 0) return <>{text}</>
	const set = new Set(hits)
	const parts: ReactNode[] = []
	let run = ""
	let lit = false
	const flush = (at: number) => {
		if (!run) return
		parts.push(
			lit ? (
				<span key={at} className="launcher-hit">
					{run}
				</span>
			) : (
				run
			),
		)
		run = ""
	}
	for (let i = 0; i < text.length; i++) {
		const on = set.has(i)
		if (on !== lit) {
			flush(i)
			lit = on
		}
		run += text[i]
	}
	flush(text.length)
	return <>{parts}</>
}

/** A row's element id (the input's aria-activedescendant). */
const optionIdOf = (uid: string, item: Item) =>
	`${uid}-${item.key.replace(/[^\w-]/g, "_")}`

/**
 * Scroll the launcher's list the least it takes to show a row (the first row
 * of a group brings its heading; the first group's, the list's top), against
 * the list's height to come, which may still be moving.
 */
function revealRow(
	list: HTMLElement | null,
	row: HTMLElement | null,
) {
	if (!list || !row) return
	const height =
		Number.parseFloat(
			list.style.getPropertyValue("--list-h"),
		) || list.clientHeight
	const before = row.previousElementSibling
	const head =
		before instanceof HTMLElement &&
		before.classList.contains("launcher-heading")
			? before
			: null
	const top = head
		? Math.max(
				0,
				head.offsetTop -
					Number.parseFloat(
						getComputedStyle(list).paddingTop,
					),
			)
		: row.offsetTop
	const bottom = row.offsetTop + row.offsetHeight
	if (top < list.scrollTop) list.scrollTop = top
	else if (bottom > list.scrollTop + height)
		list.scrollTop = bottom - height
}

/** Whether the list (at `height`, its height to come) has rows below. */
function moreBelow(
	list: HTMLElement,
	height = list.clientHeight,
) {
	list.toggleAttribute(
		"data-more",
		list.scrollHeight - list.scrollTop - height > 8,
	)
}

/** A text field, select or editable region: keys typed there are text. */
export function isTyping(target: EventTarget | null) {
	if (!(target instanceof HTMLElement)) return false
	if (target.isContentEditable) return true
	if (target instanceof HTMLTextAreaElement) return true
	if (target instanceof HTMLSelectElement) return true
	if (target instanceof HTMLInputElement) {
		return ![
			"button",
			"checkbox",
			"radio",
			"submit",
			"reset",
			"range",
			"color",
			"file",
			"image",
		].includes(target.type)
	}
	return false
}

const supportsPopover = () =>
	typeof HTMLElement !== "undefined" &&
	typeof HTMLElement.prototype.showPopover === "function"

// Layout effects on the client; on the server (prerendering) no-ops.
const useIsomorphicLayoutEffect =
	typeof window === "undefined"
		? useEffect
		: useLayoutEffect

/** Open: as a popover, or by `data-open` where there are none. */
const isShown = (element: HTMLElement) =>
	supportsPopover()
		? element.matches(":popover-open")
		: element.hasAttribute("data-open")

/**
 * The launcher, rofi-style: a frosted window in the middle of the screen with
 * a prompt that filters, as you type, every workspace, every window of every
 * workspace and the society's links (the old footer's). ↑/↓ choose, Enter
 * opens, Esc closes; Ctrl+K / ⌘K or `/` open it from anywhere that isn't a
 * text field, and the bar's logo opens it with a click.
 *
 * A native popover (`popover="auto"`): the logo's `popovertarget` opens it
 * even without JavaScript, when it is a plain list of links; it sits in the
 * top layer over everything, and a click outside or Esc closes it. With
 * JavaScript, `launcherOpen` in the desktop mirrors it both ways.
 *
 * On phones it is the menu, a sheet above the bar, by the thumb, in plain
 * words, each kind of thing in a form of its own: the pages as large rows,
 * the page you're on open like a directory with its sections as a tree
 * under it, the links (they leave the site) as chips on a band of their
 * own, and the theme as a Light / Dark switch at its foot. Nothing is highlighted until you search (there is no keyboard
 * choosing a row), a search lists everything as rows, and the keyboard isn't
 * raised until you tap the prompt.
 */
export function Launcher() {
	const desktop = useDesktop()
	const { launcherOpen, setLauncherOpen, running, focus } =
		desktop
	const hydrating = useIsHydrating()
	// The rows leave the Tab order (the prompt's ↑/↓ choose them) only once
	// the keyboard handling is there; before that, and without JS, each is
	// a link you can Tab to.
	const live = !hydrating

	const here = desktop.path
	// The page on screen, as the router has rendered it.
	const shownPath = useShownPath()

	const popoverRef = useRef<HTMLDivElement>(null)
	const inputRef = useRef<HTMLInputElement>(null)
	const listRef = useRef<HTMLDivElement>(null)
	const opener = useRef<HTMLElement | null>(null)
	const [query, setQuery] = useState("")
	// The row picked by a key or the pointer, for the query it was picked
	// in; a new query starts on its best match instead.
	const [picked, setPicked] = useState<{
		query: string
		at: number
	} | null>(null)
	// Only a key or a new query moves the list to the active row; the
	// pointer doesn't.
	const scrollToActive = useRef(false)
	const uid = useId()
	// Shown (from the moment it starts opening until it has closed). While
	// it is not, its rows are not re-rendered: focus moving or a window
	// spawning changes them, but nobody sees them until it opens again.
	const [awake, setAwake] = useState(false)
	const open = awake || launcherOpen
	const openNow = useRef(launcherOpen)
	openNow.current = launcherOpen

	const theme = useTheme()
	const phone = useMedia(PHONE)
	const touch = useMedia(PHONE_TOUCH)
	const groups = useMemo<Group[]>(() => {
		const workspaces: Item[] = ALL_WORKSPACES.map((ws) => ({
			kind: "workspace",
			key: `ws:${ws.link}`,
			label: ws.text,
			// A phone's menu says it in words, not paths.
			hint: phone
				? ws.link === here
					? "you are here"
					: ""
				: cwdOf(ws.link),
			to: ws.to,
			current: ws.link === here,
		}))
		const windows: Item[] = ALL_WORKSPACES.flatMap((ws) => {
			// This workspace's windows as the desktop has them; the others'
			// from the manifest.
			const onScreen = ws.link === here
			const list = onScreen
				? desktop.windows
				: windowsOf(ws.link)
			return list.map(
				(win): Item => ({
					kind: "window",
					key: `win:${ws.link}#${win.id}`,
					label: win.title,
					hint: phone ? ws.text : cwdOf(ws.link),
					to: ws.to,
					id: win.id,
					here: ws.link === here,
					current:
						onScreen &&
						running &&
						desktop.focusedId === win.id,
				}),
			)
		})
		const other = theme === "dark" ? "light" : "dark"
		const commands: Item[] = [
			{
				kind: "command",
				key: "theme",
				label: `Switch to ${other}`,
				hint: "theme",
				run: toggleTheme,
			},
		]
		// A phone: pages, sections, links (its theme switch is the menu's
		// foot, always in sight).
		if (phone) {
			return [
				{
					name: "workspaces",
					title: "pages",
					items: workspaces,
				},
				{
					name: "windows",
					title: "sections",
					items: windows,
				},
				{ name: "links", items: LINKS },
			]
		}
		return [
			{ name: "workspaces", items: workspaces },
			{ name: "commands", items: commands },
			{ name: "windows", items: windows },
			{ name: "links", items: LINKS },
		]
	}, [
		here,
		running,
		desktop.windows,
		desktop.focusedId,
		theme,
		phone,
	])

	// Filtered: groups keep their order (so rows don't jump between kinds
	// as you type); inside a group the best matches come first. The active
	// row starts on the best match overall.
	const { shown, flat, best } = useMemo(() => {
		const q = query.trim()
		const shown: Shown[] = []
		for (const group of groups) {
			const rows: Row[] = []
			// A phone's menu before a search: this page's sections hang
			// under its row (below), so they are no group of their own, and
			// the links are chips.
			const browse = phone && !q
			if (browse && group.name === "windows") continue
			const items = group.items
			for (const item of items) {
				// What the row shows, and nothing else: its label, or the
				// path or address beside it. The label wins a tie.
				const onLabel = match(q, item.label)
				// A phone's page rows have words there, not an address.
				const onHint =
					phone && item.kind === "workspace"
						? null
						: match(q, item.hint)
				if (
					onLabel &&
					(!onHint || onLabel.score + 5 >= onHint.score)
				) {
					rows.push({
						item,
						on: "label",
						hits: onLabel.hits,
						score: onLabel.score + 5,
					})
				} else if (onHint) {
					rows.push({
						item,
						on: "hint",
						hits: onHint.hits,
						score: onHint.score,
					})
				}
			}
			if (q) rows.sort((a, b) => b.score - a.score)
			// The page you're on opens like a directory: its sections under
			// it, as a tree (a page of one section has none to choose).
			if (browse && group.name === "workspaces") {
				const at = rows.findIndex((row) => row.item.current)
				const here = groups
					.flatMap((g) => g.items)
					.filter(
						(item) => item.kind === "window" && item.here,
					)
				if (at !== -1 && here.length > 1) {
					rows.splice(
						at + 1,
						0,
						...here.map(
							(item, i): Row => ({
								item: {
									...item,
									hint: item.current ? "on screen" : "",
								},
								on: "label",
								hits: [],
								score: 0,
								sub: i === here.length - 1 ? "last" : "mid",
							}),
						),
					)
				}
			}
			if (rows.length)
				shown.push({
					name: group.name,
					title: group.title ?? group.name,
					layout:
						browse && group.name === "links"
							? "chips"
							: undefined,
					rows,
				})
		}
		const flat = shown.flatMap((group) =>
			group.rows.map((row) => row.item),
		)
		// No query: where you are, the window in focus (or this page's
		// workspace row, before its windows are up), so the launcher opens
		// on it and ↑/↓ start from there.
		let best = Math.max(
			0,
			flat.findIndex(
				(item) => item.kind === "window" && item.current,
			),
		)
		if (!q && best === 0) {
			best = Math.max(
				0,
				flat.findIndex(
					(item) =>
						item.kind === "workspace" && item.current,
				),
			)
		}
		if (q) {
			best = 0
			let top = -Infinity
			let i = 0
			for (const group of shown) {
				for (const row of group.rows) {
					if (row.score > top) {
						top = row.score
						best = i
					}
					i++
				}
			}
		}
		return { shown, flat, best }
	}, [groups, query, phone])

	const active =
		picked && picked.query === query
			? Math.min(picked.at, flat.length - 1)
			: best
	const activeItem = flat[active] as Item | undefined
	const optionId = (item: Item) => optionIdOf(uid, item)
	const activeKey = activeItem?.key
	// What the rows show: as they are while the launcher is shown; while it
	// is closed, as they were (the first render, the server's included,
	// always has them).
	// biome-ignore lint/correctness/useExhaustiveDependencies: frozen while closed on purpose
	const rows = useMemo(
		() => ({ shown, activeKey }),
		[open ? shown : null, open ? activeKey : null],
	)

	// The active row in view: against the list's height to come, which may
	// still be moving (scrolled against a list still short, a list growing
	// back would stay scrolled past its first rows).
	useEffect(() => {
		if (!scrollToActive.current || !activeItem) return
		scrollToActive.current = false
		revealRow(
			listRef.current,
			document.getElementById(optionId(activeItem)),
		)
	})

	// The list is as tall as its results (the "no match" line is one row),
	// up to its cap, cut back there to the last whole row. Only its bottom
	// edge moves: the launcher is pinned (`--launcher-h`) where it sits with
	// the list at its cap, as it opens with every row there. It snaps as it
	// opens and on resize; as you type it moves (launcher.css).
	const typed = useRef(false)
	const queryRef = useRef("")
	queryRef.current = query.trim()
	const sizeList = (animate: boolean) => {
		const popover = popoverRef.current
		const list = listRef.current
		if (!popover || !list || !isShown(popover)) return
		// A phone's cap is the height it opened at (below): measured anew.
		if (!animate) list.style.removeProperty("--list-cap")
		const style = getComputedStyle(list)
		const cap = Number.parseFloat(style.maxHeight)
		const pad = Number.parseFloat(style.paddingBottom)
		// The status line comes last, after the rows.
		const end = list.lastElementChild as HTMLElement | null
		let height =
			(end ? end.offsetTop + end.offsetHeight : 0) + pad
		const full = !(height <= cap + 0.5)
		// A phone's menu is cut where the cap falls, mid-row if it must: a
		// row half in sight (and the fade over it, `data-more`) says there
		// is more below.
		if (full && matchMedia(PHONE).matches) height = cap
		else if (full) {
			let fit = 0
			for (const row of list.querySelectorAll<HTMLElement>(
				".launcher-row",
			)) {
				const bottom = row.offsetTop + row.offsetHeight
				if (bottom + pad > cap + 0.5) break
				fit = bottom
			}
			height = fit > 0 ? fit + pad : cap
		}
		const snap =
			!animate ||
			matchMedia("(prefers-reduced-motion: reduce)").matches
		if (snap) list.dataset.snap = ""
		list.style.setProperty("--list-h", `${height}px`)
		moreBelow(list, height)
		if (!animate) {
			// Its top: where it is with the list at its cap (exactly, with
			// every row there; within a row, from a resize mid-search).
			// A phone's menu sits on the bar: pinned at the height it opens
			// with, which a search's longer list then scrolls inside.
			const sheet =
				matchMedia(PHONE).matches && !queryRef.current
			const chrome =
				popover.offsetHeight - list.offsetHeight
			popover.style.setProperty(
				"--launcher-h",
				`${chrome + (full || sheet ? height : cap)}px`,
			)
			if (sheet)
				list.style.setProperty("--list-cap", `${height}px`)
			popover.dataset.pinned = ""
		}
		if (snap) {
			void list.offsetHeight
			delete list.dataset.snap
		}
	}
	const sizeRef = useRef(sizeList)
	sizeRef.current = sizeList
	// After every change of results: moving if you typed it.
	// New results from typing start from the top of the list.
	useIsomorphicLayoutEffect(() => {
		void shown
		if (typed.current && listRef.current)
			listRef.current.scrollTop = 0
		sizeRef.current(typed.current)
		typed.current = false
	}, [shown])
	useEffect(() => {
		const onResize = () => sizeRef.current(false)
		window.addEventListener("resize", onResize)
		return () =>
			window.removeEventListener("resize", onResize)
	}, [])

	// The popover opens from the logo and closes on Esc or a click outside by
	// itself, and reports back to the desktop. Subscribed once, and before
	// the effect below shows it: a listener re-subscribing in the same commit
	// would miss the `beforetoggle` that resets the prompt.
	const setOpen = useRef(setLauncherOpen)
	setOpen.current = setLauncherOpen
	useEffect(() => {
		const popover = popoverRef.current
		if (!popover) return
		const onBeforeToggle = (event: Event) => {
			const { newState } = event as ToggleEvent
			if (newState !== "open") return
			// A cut is for the one close that asked for it.
			popover.removeAttribute("data-cut")
			const focused = document.activeElement
			opener.current =
				focused instanceof HTMLElement &&
				focused !== document.body &&
				!popover.contains(focused)
					? focused
					: null
			const reset = () => {
				setAwake(true)
				setQuery("")
				setPicked(null)
			}
			// Opened by the logo (natively), its rows are brought up to date
			// before it first paints; opened by the desktop (Ctrl+K, `/`),
			// they already are.
			if (openNow.current) reset()
			else flushSync(reset)
			if (listRef.current) listRef.current.scrollTop = 0
		}
		const onToggle = (event: Event) => {
			const open =
				(event as ToggleEvent).newState === "open"
			setOpen.current(open)
			if (!open) setAwake(false)
			if (open) {
				sizeRef.current(false)
				// The row it opens on (where you are) in view.
				revealRow(
					listRef.current,
					listRef.current?.querySelector<HTMLElement>(
						".launcher-row[data-active]",
					) ?? null,
				)
				// Straight to the prompt, unless the screen is touched: then
				// the list, without raising the on-screen keyboard.
				if (!matchMedia("(pointer: coarse)").matches) {
					inputRef.current?.focus({ preventScroll: true })
				} else {
					popover.focus({ preventScroll: true })
				}
				return
			}
			// Back where you were, unless something else has taken focus
			// (a window the launcher just focused, a new workspace).
			const focused = document.activeElement
			if (
				!focused ||
				focused === document.body ||
				popover.contains(focused)
			) {
				const back =
					opener.current?.isConnected === true
						? opener.current
						: document.querySelector<HTMLElement>(
								"[data-bar-logo]",
							)
				back?.focus({ preventScroll: true })
			}
			opener.current = null
		}
		popover.addEventListener("beforetoggle", onBeforeToggle)
		popover.addEventListener("toggle", onToggle)
		return () => {
			popover.removeEventListener(
				"beforetoggle",
				onBeforeToggle,
			)
			popover.removeEventListener("toggle", onToggle)
		}
	}, [])

	// The desktop's `launcherOpen` (Ctrl+K, `/`, a row) drives the popover.
	useEffect(() => {
		const popover = popoverRef.current
		if (!popover) return
		if (!supportsPopover()) {
			popover.toggleAttribute("data-open", launcherOpen)
			return
		}
		const shownNow = popover.matches(":popover-open")
		if (launcherOpen && !shownNow) popover.showPopover()
		else if (!launcherOpen && shownNow)
			popover.hidePopover()
	}, [launcherOpen])

	// Ctrl+K / ⌘K anywhere, and `/` outside text fields, open it (Ctrl+K
	// again closes it).
	const openRef = useRef(launcherOpen)
	openRef.current = launcherOpen
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.defaultPrevented || event.isComposing)
				return
			const k = event.key
			if (
				(k === "k" || k === "K") &&
				(event.ctrlKey || event.metaKey) &&
				!event.altKey &&
				!event.shiftKey
			) {
				event.preventDefault()
				setOpen.current(!openRef.current)
				return
			}
			if (
				k === "/" &&
				!openRef.current &&
				!event.ctrlKey &&
				!event.metaKey &&
				!event.altKey &&
				!isTyping(event.target)
			) {
				event.preventDefault()
				setOpen.current(true)
			}
		}
		document.addEventListener("keydown", onKeyDown)
		return () =>
			document.removeEventListener("keydown", onKeyDown)
	}, [])

	// A row that opens another page was chosen: the timer that closes the
	// launcher if that page never comes.
	const leaving = useRef<number | null>(null)

	// `cut`: gone at once, with no closing fade.
	const close = (cut = false) => {
		const popover = popoverRef.current
		if (leaving.current !== null) {
			window.clearTimeout(leaving.current)
			leaving.current = null
			cut = true
		}
		if (popover && supportsPopover()) {
			popover.toggleAttribute("data-cut", cut)
			if (popover.matches(":popover-open"))
				popover.hidePopover()
		} else {
			setLauncherOpen(false)
		}
	}

	// A row that opens another page: the launcher stays up until that page
	// is on screen and is cut in the commit that shows it, so the page you
	// are leaving never shows again in between, and the page change is the
	// one thing that moves. The timer only in case the page never comes.
	const leave = (event: ReactMouseEvent, to: string) => {
		if (
			!running ||
			trimPath(to) === shownPath ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		) {
			close()
			return
		}
		if (leaving.current !== null)
			window.clearTimeout(leaving.current)
		leaving.current = window.setTimeout(() => close(), 1000)
	}
	const closeRef = useRef(close)
	closeRef.current = close
	useIsomorphicLayoutEffect(() => {
		void shownPath
		if (leaving.current !== null) closeRef.current(true)
	}, [shownPath])
	useEffect(
		() => () => {
			if (leaving.current !== null)
				window.clearTimeout(leaving.current)
		},
		[],
	)

	const choose = (item: Item | undefined) => {
		if (!item) return
		document.getElementById(optionId(item))?.click()
	}

	const move = (by: number) => {
		if (!flat.length) return
		scrollToActive.current = true
		setPicked({
			query,
			at: (active + by + flat.length) % flat.length,
		})
	}

	// What a row does, for the rows (memoised: they read it when used).
	const act = useRef<RowActions>(
		null as unknown as RowActions,
	)
	act.current = {
		pick: (at) => {
			if (at !== active) setPicked({ query, at })
		},
		leave,
		close: () => close(),
		goHere: (event, id) => {
			if (
				!running ||
				event.metaKey ||
				event.ctrlKey ||
				event.shiftKey ||
				event.altKey
			) {
				return
			}
			event.preventDefault()
			close()
			focus(id)
		},
		run: (run) => {
			close(true)
			run()
		},
	}

	const onKeyDown = (event: ReactKeyboardEvent) => {
		if (event.nativeEvent.isComposing) return
		switch (event.key) {
			case "ArrowDown":
				event.preventDefault()
				move(1)
				break
			case "ArrowUp":
				event.preventDefault()
				move(-1)
				break
			case "PageDown":
				event.preventDefault()
				move(Math.min(5, flat.length - 1 - active) || 0)
				break
			case "PageUp":
				event.preventDefault()
				move(-Math.min(5, active) || 0)
				break
			case "Enter":
				event.preventDefault()
				choose(activeItem)
				break
			case "Escape":
				event.preventDefault()
				close()
				break
			default:
				// Typing while the list has focus (a touch screen's hardware
				// keyboard) goes to the prompt.
				if (
					event.key.length === 1 &&
					!event.ctrlKey &&
					!event.metaKey &&
					!event.altKey &&
					event.target !== inputRef.current
				) {
					inputRef.current?.focus({ preventScroll: true })
				}
		}
	}

	return (
		<div
			ref={popoverRef}
			id={LAUNCHER_ID}
			popover="auto"
			role="dialog"
			aria-label="Launcher"
			tabIndex={-1}
			className="launcher"
			data-phone={phone || undefined}
			data-query={query.trim() ? "" : undefined}
			onKeyDown={onKeyDown}
			onBlur={(event) => {
				// Tab out of it closes it: focus never sits behind an open
				// launcher. Not onto one of its own buttons in the bar (the
				// logo, a phone's page name): a tap there focuses it first,
				// and its click is what closes the launcher (closed here, that
				// click would open it again).
				const to = event.relatedTarget
				if (
					to instanceof Element &&
					!event.currentTarget.contains(to) &&
					to.getAttribute("popovertarget") !== LAUNCHER_ID
				) {
					close()
				}
			}}
		>
			<div className="launcher-prompt">
				<label
					htmlFor={`${uid}-q`}
					className="launcher-cwd"
				>
					<span aria-hidden>
						<span className="prompt-dir">
							{promptCwd(here)}
						</span>{" "}
						<span className="prompt-glyph">❯</span>
					</span>
					<span className="sr-only">
						Go to a page, window or link
					</span>
				</label>
				<input
					ref={inputRef}
					id={`${uid}-q`}
					type="text"
					role="combobox"
					aria-expanded
					aria-controls={`${uid}-list`}
					aria-autocomplete="list"
					aria-activedescendant={
						activeItem ? optionId(activeItem) : undefined
					}
					autoComplete="off"
					autoCapitalize="off"
					autoCorrect="off"
					spellCheck={false}
					enterKeyHint="go"
					placeholder={
						phone ? "Search pages and links" : "where to?"
					}
					value={query}
					onChange={(event) => {
						scrollToActive.current = true
						typed.current = true
						setQuery(event.target.value)
					}}
					className="launcher-input"
				/>
			</div>

			<div
				ref={listRef}
				className="launcher-list"
				onScroll={(event) => moreBelow(event.currentTarget)}
			>
				<LauncherRows
					shown={rows.shown}
					activeKey={rows.activeKey}
					// Under a finger nothing is chosen until a search has a
					// best match for the keyboard's Go.
					mark={!touch || query.trim() !== ""}
					live={live}
					uid={uid}
					act={act}
				/>
				{/* Always there, empty until nothing matches: a status node
				    that mounts already holding its text isn't announced. */}
				<p className="launcher-empty" role="status">
					{flat.length === 0
						? `no match for “${query.trim()}”`
						: null}
				</p>
			</div>

			<div className="launcher-foot">
				{/* A phone's bar has no room for the theme switch, so it is
				    here, in sight whatever the list is scrolled to: both
				    themes by name, the one that is on pressed. */}
				{/* biome-ignore lint/a11y/useSemanticElements: two toggle buttons, not a form's fieldset */}
				<div
					className="launcher-theme"
					role="group"
					aria-label="Theme"
				>
					<span
						className="launcher-theme-label"
						aria-hidden
					>
						Theme
					</span>
					<span className="launcher-theme-seg">
						{(["light", "dark"] as const).map((to) => (
							<button
								key={to}
								type="button"
								data-to={to}
								aria-pressed={theme === to}
								onClick={() => setTheme(to)}
							>
								{to === "light" ? "Light" : "Dark"}
							</button>
						))}
					</span>
				</div>
				<p className="launcher-keys" aria-hidden>
					<kbd>↑↓</kbd> choose <kbd>↵</kbd> open{" "}
					<kbd>esc</kbd> close
				</p>
				<p className="launcher-copy">
					© {__BUILD_YEAR__} University of Galway Computer
					Society
				</p>
			</div>
		</div>
	)
}

/** A group as the list shows it. */
type Shown = {
	name: string
	title: string
	layout?: "chips"
	rows: Row[]
}

type RowActions = {
	/** The pointer chose row `at`. */
	pick: (at: number) => void
	/** A row that opens a page (another one: kept up until it is shown). */
	leave: (event: ReactMouseEvent, to: string) => void
	close: () => void
	/** A window of this workspace: focus it. */
	goHere: (event: ReactMouseEvent, id: string) => void
	/** A command: done here, the launcher cut with it. */
	run: (run: () => void) => void
}

/**
 * The launcher's rows, by group. Memoised: the launcher passes the same
 * props while it is closed, so a desktop change re-renders none of them.
 */
const LauncherRows = memo(function LauncherRows({
	shown,
	activeKey,
	mark,
	live,
	uid,
	act,
}: {
	shown: Shown[]
	activeKey: string | undefined
	/** Draw the active row as chosen. */
	mark: boolean
	live: boolean
	uid: string
	act: { current: RowActions }
}) {
	let index = -1
	return (
		<div
			id={`${uid}-list`}
			role="listbox"
			aria-label="Results"
		>
			{shown.map((group) => (
				// biome-ignore lint/a11y/useSemanticElements: a listbox's group of options, not a form's fieldset
				<div
					key={group.name}
					role="group"
					aria-labelledby={`${uid}-${group.name}`}
					className="launcher-group"
					data-group={group.name}
					data-layout={group.layout}
				>
					<p
						id={`${uid}-${group.name}`}
						aria-hidden
						className="launcher-heading"
					>
						{group.title}
					</p>
					{group.rows.map(({ item, on, hits, sub }) => {
						index++
						const at = index
						const props = {
							id: optionIdOf(uid, item),
							role: "option",
							"aria-selected": item.key === activeKey,
							tabIndex: live ? -1 : undefined,
							"data-active":
								live && mark && item.key === activeKey
									? ""
									: undefined,
							"data-current": item.current ? "" : undefined,
							"data-sub": sub,
							// This workspace's windows: hidden without JS
							// (launcher.css), where nothing would close the
							// launcher after a same-page jump.
							"data-here":
								item.kind === "window" && item.here
									? ""
									: undefined,
							className: "launcher-row",
							onPointerMove: () => act.current.pick(at),
						}
						const body = (
							<>
								<span className="launcher-label">
									<Highlighted
										text={item.label}
										hits={on === "label" ? hits : []}
									/>
								</span>
								<span className="launcher-hint">
									<Highlighted
										text={item.hint}
										hits={on === "hint" ? hits : []}
									/>
								</span>
								{item.kind === "link" && item.external && (
									<>
										<span
											className="launcher-ext"
											aria-hidden
										>
											↗
										</span>
										<span className="sr-only">
											(opens in a new tab)
										</span>
									</>
								)}
								{item.current && (
									<span className="sr-only">
										{item.kind === "window"
											? "(focused)"
											: "(current page)"}
									</span>
								)}
							</>
						)
						if (item.kind === "command") {
							return (
								<button
									key={item.key}
									type="button"
									{...props}
									data-command=""
									onClick={() => act.current.run(item.run)}
								>
									{body}
								</button>
							)
						}
						if (item.kind === "workspace") {
							return (
								<Link
									key={item.key}
									to={item.to}
									{...props}
									onClick={(event) =>
										act.current.leave(event, item.to)
									}
								>
									{body}
								</Link>
							)
						}
						if (item.kind === "window" && item.here) {
							return (
								<a
									key={item.key}
									href={`#${item.id}`}
									{...props}
									onClick={(event) =>
										act.current.goHere(event, item.id)
									}
								>
									{body}
								</a>
							)
						}
						if (item.kind === "window") {
							return (
								<Link
									key={item.key}
									to={item.to}
									hash={item.id}
									{...props}
									onClick={(event) =>
										act.current.leave(event, item.to)
									}
								>
									{body}
								</Link>
							)
						}
						return (
							<a
								key={item.key}
								href={item.href}
								{...(item.external && {
									target: "_blank",
									rel: "noopener noreferrer",
								})}
								{...props}
								onClick={() => act.current.close()}
							>
								{body}
							</a>
						)
					})}
				</div>
			))}
		</div>
	)
})

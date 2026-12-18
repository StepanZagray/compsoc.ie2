import { Link } from "@tanstack/react-router"
import {
	type CSSProperties,
	type MouseEvent,
	type Ref,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react"
import { useDesktop } from "#/components/desktop"
import {
	useDesktopPath,
	useLauncherOpen,
} from "#/components/desktop/desktop"
import {
	LAUNCHER_ID,
	Launcher,
	promptCwd,
} from "#/components/desktop/launcher"
import {
	EASE_POPIN,
	EASE_STRIP,
	POPIN_MS,
	POPIN_SCALE,
	STRIP_MS,
} from "#/components/desktop/timing"
import { CompSocLogo } from "#/components/icons"
import { JOIN_URL, WORKSPACES } from "#/lib/site"
import { toggleTheme } from "#/lib/theme"
import { SlabLink } from "./slab"

const useIsomorphicLayoutEffect =
	typeof window === "undefined"
		? useEffect
		: useLayoutEffect

/** What Join is, for anything that can't see the button's one word. */
const JOIN_LABEL =
	"Join CompSoc on socs.universityofgalway.ie (opens in a new tab)"

/** How long the first-load entrance takes, after which it never replays. */
const ENTRANCE_MS = 700

/**
 * The bar: islands over every workspace, in the desktop's own glass, one
 * line exactly as wide as the windows under it, the windows' gap between
 * islands. Left, the society's logo (it opens the launcher) and the
 * workspaces, every page by name, the one you're on the filled pill; in the
 * middle, filling the line, the windows of this workspace, a taskbar; right,
 * the theme switch, the time in Galway and Join. On phones it is one island
 * at the bottom, by the thumb: the logo with the word Menu (Close while the
 * menu is open) and the page's name over the section on screen, between
 * previous and next (Join and the theme switch are in the menu there).
 *
 * The bar is a layer, not a window: it never takes the focus border. Its
 * space is reserved for the workspace by `--bar-top` / `--bar-bottom`
 * (styles/bar.css).
 */
export function NavigationMenuComponent(_props: {
	currentPath?: string
	isDesktop?: boolean
}) {
	// The workspace on screen: the page the router has rendered (`404` for
	// none), the same value, in the same render, that keys the workspace in
	// __root.tsx. So the bar changes in the commit that shows the new page.
	// Only these two: the frame (and the clock, the workspaces, Join) is not
	// re-rendered when focus moves or a window spawns; the taskbar reads
	// those itself.
	const path = useDesktopPath()
	const launcherOpen = useLauncherOpen()

	// A workspace change is a cut, for the bar too: in the frame that shows
	// the new workspace the pill is on its name, the taskbar lists its
	// windows and the island has its width, and nothing in the bar moves
	// (`data-cut`: no transitions). Derived while rendering, so it is on the
	// bar in the same DOM commit as the new names, before anything in that
	// commit measures (a measurement computes styles, and a transition
	// would start there); dropped once that frame has been painted.
	const [cut, setCut] = useState({ path, on: false })
	if (cut.path !== path) setCut({ path, on: true })
	useEffect(() => {
		if (!cut.on) return
		let painted = 0
		const shown = requestAnimationFrame(() => {
			painted = requestAnimationFrame(() =>
				setCut((was) =>
					was.on ? { ...was, on: false } : was,
				),
			)
		})
		return () => {
			cancelAnimationFrame(shown)
			cancelAnimationFrame(painted)
		}
	}, [cut])

	// The engine's clock, for the CSS: the entrance, a window's dash popping
	// in, the taskbar's marker and width in step with the strip.
	const timing = {
		"--popin-ms": `${POPIN_MS}ms`,
		"--popin-scale": POPIN_SCALE,
		"--ease-popin": EASE_POPIN,
		"--strip-ms": `${STRIP_MS}ms`,
		"--ease-strip": EASE_STRIP,
	} as CSSProperties

	// The islands come up once, on the first load (from the prerendered
	// HTML, before any JS); after that the bar is simply there.
	const [boot, setBoot] = useState(true)
	useEffect(() => {
		const timer = setTimeout(
			() => setBoot(false),
			ENTRANCE_MS,
		)
		return () => clearTimeout(timer)
	}, [])

	return (
		<div
			className="bar"
			// The layer that stays put, live, while workspaces change under it
			// (styles/workspace.css).
			data-desktop-bar
			data-boot={boot || undefined}
			data-cut={cut.on || undefined}
			style={timing}
		>
			<div className="bar-island bar-left">
				<button
					type="button"
					popoverTarget={LAUNCHER_ID}
					data-bar-logo
					aria-label="Menu"
					aria-haspopup="dialog"
					aria-expanded={launcherOpen}
					aria-keyshortcuts="Control+K Meta+K /"
					title="Menu: every page, window and link (Ctrl+K or /)"
					className="bar-logo"
				>
					<CompSocLogo />
					{/* Phones: the pages live in here, so it says so, and says
					    what a second tap does. */}
					<span className="bar-menu" aria-hidden>
						<span data-when="closed">Menu</span>
						<span data-when="open">Close</span>
					</span>
				</button>
				<Workspaces path={path} />
			</div>

			<Taskbar path={path} />

			<div className="bar-island bar-right">
				<ThemeSwitch />
				<Clock />
				<SlabLink
					href={JOIN_URL}
					target="_blank"
					rel="noopener noreferrer"
					size="sm"
					aria-label={JOIN_LABEL}
					className="bar-join h-8 rounded-sm px-[1.5ch]"
				>
					Join
				</SlabLink>
			</div>

			<Launcher />
		</div>
	)
}

/**
 * The workspaces: every page by its name, in order, always all of them.
 * The one you're on is the filled pill, drawn by its own name
 * (`data-current`, from the workspace on screen), so it is right from the
 * prerendered HTML's first paint and moves with the workspace, at once.
 *
 * `aria-current` is the router's too: its Link marks the address's page as
 * soon as a navigation starts, before the page is shown, so the pill is
 * drawn from `data-current`, never from it.
 */
function Workspaces({ path }: { path: string }) {
	return (
		<nav aria-label="Workspaces" className="bar-ws">
			<ul className="ws-row">
				{WORKSPACES.map((ws) => {
					const current = ws.link === path
					return (
						<li key={ws.link}>
							<Link
								to={ws.to}
								data-ws={ws.link}
								data-current={current || undefined}
								aria-current={current ? "page" : undefined}
								className="ws-pill"
							>
								{ws.text}
							</Link>
						</li>
					)
				})}
			</ul>
		</nav>
	)
}

type Win = { id: string; title: string; spawned: boolean }

/** What the taskbar shows: one workspace's windows. */
type Shown = {
	path: string
	list: ReadonlyArray<Win>
	/** Position focus (`aria-current`). */
	focused: string | null
	/** The window drawn as focused (the marker, the label, the pager): under the mouse, else the focused one. */
	active: string | null
	/** Dots, and the focused title after them, rather than every title. */
	compact: boolean
}

/**
 * The taskbar: every window of this workspace, in strip order, by its short
 * title. A window not yet open is quiet; open, it is lit, with a dash under
 * it (drawn the moment it spawns); the active one (the focused window, or
 * the one under the mouse: the one whose border is lit) has the accent
 * line on the island's bottom edge, which moves along the taskbar as focus
 * moves along the strip, on the strip's own curve. A click focuses the
 * window (spawning the ones before it).
 *
 * The island hugs what it shows, centred between the other two. Within a
 * workspace its width follows the labels on the strip's clock; when the
 * workspace changes, everything in it is the new workspace's in the frame
 * that shows it (its windows, the marker, the width), with no motion: the
 * bar cuts with the workspace (`data-cut` on the bar).
 *
 * Each entry is a link to the window's deep link (`#about`), so without JS
 * it still jumps to it, and it can be copied or opened in a new tab.
 *
 * Where the titles don't fit, each window is a dot: hollow until it opens,
 * filled once it has, and the focused one the elongated accent pill, with
 * the focused window's title after the dots (cut short with an ellipsis if
 * it must be); a lone window keeps its title, cut short the same way. On
 * phones it is a pager instead: the page's name over the focused window's
 * title and its place (`upcoming 1/2`; a tap opens the menu), between
 * previous and next (each a full 2.75rem target); a page of one window is
 * its name alone. A workspace with no windows (yet) shows its directory (on
 * phones, its name).
 */
function Taskbar({ path }: { path: string }) {
	// Before the engine runs (the prerendered page, hydration) the desktop
	// lists the manifest's windows with the first one open, as a load shows
	// them; without JS every window is in the page, and the CSS lights them
	// all.
	const {
		windows: list,
		focusedId: focused,
		running,
		focus,
	} = useDesktop()
	// One state: the marker is under the focused window.
	const active = focused
	const navRef = useRef<HTMLElement>(null)
	const bodyRef = useRef<HTMLDivElement>(null)

	// Titles or dots: titles while all of them fit between the other
	// islands. Worked out from that room as each render draws, so a new list
	// never shows overflowing. JetBrains Mono's cells are 0.6em wide; a title
	// has 1.25ch of padding a side, and the island's step (its padding,
	// --bar-pad) between titles.
	const [metrics, setMetrics] = useState<{
		room: number
		ch: number
		gap: number
	} | null>(null)
	// The same room, for the width (read as it is set, before a re-render).
	const roomRef = useRef(Number.POSITIVE_INFINITY)
	// The island's width as last set, and for which workspace.
	const width = useRef<{
		w: number
		path: string
	} | null>(null)
	const measureRoom = useCallback(() => {
		const nav = navRef.current
		const bar = nav?.parentElement
		const left =
			bar?.querySelector<HTMLElement>(".bar-left")
		const right =
			bar?.querySelector<HTMLElement>(".bar-right")
		if (!nav || !bar || !left || !right) return
		const style = getComputedStyle(nav)
		const gap =
			Number.parseFloat(getComputedStyle(bar).columnGap) ||
			0
		const room =
			bar.getBoundingClientRect().width -
			left.getBoundingClientRect().width -
			right.getBoundingClientRect().width -
			2 * gap -
			chrome(style)
		roomRef.current = room
		const ch = Number.parseFloat(style.fontSize) * 0.6
		const step = Number.parseFloat(style.paddingLeft) || 0
		setMetrics((was) =>
			was &&
			Math.abs(was.room - room) < 0.5 &&
			was.ch === ch &&
			was.gap === step
				? was
				: { room, ch, gap: step },
		)
	}, [])
	useIsomorphicLayoutEffect(() => {
		measureRoom()
	}, [path, measureRoom])
	useEffect(() => {
		const bar = navRef.current?.parentElement
		if (!bar) return
		const observer = new ResizeObserver(measureRoom)
		observer.observe(bar)
		for (const island of bar.querySelectorAll(
			".bar-left, .bar-right",
		)) {
			observer.observe(island)
		}
		return () => observer.disconnect()
	}, [measureRoom])
	const titles = list.map((win) => win.title).join("\n")
	const compact =
		metrics !== null &&
		list.length > 1 &&
		list.reduce(
			(sum, win) =>
				sum + (win.title.length + 2.5) * metrics.ch,
			(list.length - 1) * metrics.gap,
		) > metrics.room

	// The island's width: what it shows at its natural size (an unseen copy,
	// `measureRef`), set as a length so it can move. Within a workspace it
	// moves when the labels change, on the strip's clock; a new workspace,
	// the first time, a font arriving, and reduced motion snap. Too wide for
	// its room, the CSS caps it and the label or lone title gets an
	// ellipsis.
	const measureRef = useRef<HTMLDivElement>(null)
	const fitWidth = useCallback(
		(how: "change" | "measure") => {
			const nav = navRef.current
			const copy = measureRef.current
			if (!nav || !copy) return
			// Its exact width, rounded up: rounded to the nearest pixel (as
			// offsetWidth is) it can come out a fraction short, and every title
			// then overflows by that fraction and shows an ellipsis.
			const natural = Math.ceil(
				copy.getBoundingClientRect().width,
			)
			const w = natural + chrome(getComputedStyle(nav))
			const body = Math.min(natural, roomRef.current)
			const squeeze = squeezeFor(copy, natural - body)
			const before = width.current
			width.current = { w, path }
			nav.style.setProperty("--body-w", `${body}px`)
			nav.style.setProperty("--squeeze", `${squeeze}`)
			if (before && Math.abs(before.w - w) < 0.5) return
			const snap =
				how === "measure" ||
				before === null ||
				before.path !== path ||
				matchMedia("(prefers-reduced-motion: reduce)")
					.matches
			if (snap) nav.dataset.snap = ""
			nav.style.setProperty("--tasks-w", `${w}px`)
			if (snap) {
				void nav.offsetWidth
				delete nav.dataset.snap
			}
		},
		[path],
	)
	const fitRef = useRef(fitWidth)
	// Not before the room is known: until then the copy can show titles
	// where there will be dots, and the first width set is the one that
	// snaps.
	const measured = metrics !== null
	useIsomorphicLayoutEffect(() => {
		fitRef.current = fitWidth
		if (measured) fitWidth("change")
	})
	// Again whenever the copy's size changes (its font arriving), and once
	// the fonts are in, with the room, in case nothing resized.
	useEffect(() => {
		const copy = measureRef.current
		if (!copy) return
		const remeasure = () => {
			measureRoom()
			fitRef.current("measure")
		}
		const observer = new ResizeObserver(remeasure)
		observer.observe(copy)
		document.fonts?.addEventListener(
			"loadingdone",
			remeasure,
		)
		document.fonts?.ready.then(remeasure)
		return () => {
			observer.disconnect()
			document.fonts?.removeEventListener(
				"loadingdone",
				remeasure,
			)
		}
	}, [measureRoom])

	// The focused marker: placed under the focused title (or on its dot),
	// sliding when focus moves, snapping when the workspace or the layout
	// changes. Hidden while nothing has focus; it grows in from its left
	// edge when something first does.
	const drawn = useRef<{
		path: string
		compact: boolean
		id: string
		x: number
		w: number
	} | null>(null)
	const place = useCallback(
		(mode: "move" | "measure") => {
			const body = bodyRef.current
			if (!body) return
			// The active window's: the marker and the window's border never
			// name two different windows.
			const entry =
				active &&
				body.querySelector<HTMLElement>(
					`a[data-win="${CSS.escape(active)}"]`,
				)
			if (!entry || entry.offsetParent === null) {
				delete body.dataset.mark
				drawn.current = null
				return
			}
			const box = body.getBoundingClientRect()
			const title =
				entry.querySelector<HTMLElement>(".task-title") ??
				entry
			const rect = compact
				? entry.getBoundingClientRect()
				: title.getBoundingClientRect()
			const x = compact
				? rect.left - box.left + rect.width / 2
				: rect.left - box.left
			const before = drawn.current
			// The island resizing around it moves nothing: leave a slide be.
			if (
				mode === "measure" &&
				before?.id === active &&
				Math.abs(before.x - x) < 0.5 &&
				Math.abs(before.w - rect.width) < 0.5
			) {
				return
			}
			const appear = before === null
			const snap =
				mode === "measure" ||
				appear ||
				before.path !== path ||
				before.compact !== compact
			if (snap) body.dataset.snap = ""
			body.style.setProperty("--mark-x", `${x}px`)
			body.style.setProperty(
				"--mark-w",
				appear && !compact ? "0" : `${rect.width}`,
			)
			body.dataset.mark = ""
			if (snap) {
				// The new place with transitions off, then back on.
				void body.offsetWidth
				delete body.dataset.snap
			}
			if (appear && !compact) {
				// Grow from nothing at its place.
				body.style.setProperty("--mark-w", `${rect.width}`)
			}
			drawn.current = {
				path,
				compact,
				id: active,
				x,
				w: rect.width,
			}
		},
		[active, compact, path],
	)
	const placeRef = useRef(place)
	useIsomorphicLayoutEffect(() => {
		placeRef.current = place
		place("move")
	}, [place, titles])
	useEffect(() => {
		const nav = navRef.current
		if (!nav) return
		const measure = () => placeRef.current("measure")
		const observer = new ResizeObserver(measure)
		observer.observe(nav)
		document.fonts?.addEventListener("loadingdone", measure)
		document.fonts?.ready.then(measure)
		return () => {
			observer.disconnect()
			document.fonts?.removeEventListener(
				"loadingdone",
				measure,
			)
		}
	}, [])

	const go = (id: string) => (event: MouseEvent) => {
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
		focus(id)
	}

	const shown = { path, list, focused, active, compact }
	return (
		<nav
			ref={navRef}
			aria-label="Windows"
			// Nothing to list: the directory alone, which the pill already says.
			aria-hidden={list.length === 0 || undefined}
			className="bar-island bar-tasks"
		>
			<TaskBody
				// A new workspace is a new body: nothing in it carries over.
				key={path}
				ref={bodyRef}
				shown={shown}
				go={go}
			/>
			<TaskBody ref={measureRef} shown={shown} />
		</nav>
	)
}

/**
 * Short of room, the spacing in the taskbar gives way before any title
 * does: the dots close up first (bar.css), then the padding beside the
 * titles (or beside the label after the dots) narrows, from 1.25ch (1ch
 * before the label) to 0.5ch (0.25ch) a side. How far, 0 to 1, for `over`
 * pixels too many in the unseen copy at its natural size; on larger
 * screens only (phones have the pager).
 */
function squeezeFor(copy: HTMLElement, over: number) {
	if (over <= 0 || matchMedia("(width < 48rem)").matches)
		return 0
	const cell =
		Number.parseFloat(getComputedStyle(copy).fontSize) * 0.6
	const dots = copy.querySelectorAll<HTMLElement>(
		".task-row > li",
	)
	let left = over
	let sides = dots.length * 2
	if (copy.hasAttribute("data-compact")) {
		const dot = dots[0] && getComputedStyle(dots[0])
		if (dot) {
			left -=
				dots.length *
				(Number.parseFloat(dot.width) -
					Number.parseFloat(dot.minWidth))
		}
		sides = 2
	}
	if (left <= 0 || sides === 0) return 0
	return Math.min(1, left / (sides * 0.75 * cell))
}

/** An island's padding and border across: what it adds to its contents. */
const chrome = (style: CSSStyleDeclaration) =>
	Number.parseFloat(style.paddingLeft) +
	Number.parseFloat(style.paddingRight) +
	Number.parseFloat(style.borderLeftWidth) +
	Number.parseFloat(style.borderRightWidth)

/**
 * One workspace's taskbar: the row (titles or dots, and with dots the
 * focused title), the phones' pager, or the directory; and the focused
 * marker. Live (`go`) its entries are links; without, an unseen copy at
 * its natural width, which the island's width is measured from.
 */
function TaskBody({
	ref,
	shown: { path, list, focused, active, compact },
	go,
}: {
	ref?: Ref<HTMLDivElement>
	shown: Shown
	go?: (id: string) => (event: MouseEvent) => void
}) {
	const live = Boolean(go)
	const common = {
		ref,
		className: "task-body",
		"data-measure": live ? undefined : true,
		"aria-hidden": live ? undefined : true,
		inert: !live,
	}
	// The page's name, for the phones' bar (the pills say it elsewhere).
	const page =
		WORKSPACES.find((ws) => ws.link === path)?.text ?? "404"
	if (list.length === 0) {
		return (
			<div {...common}>
				<span className="task-cwd">{promptCwd(path)}</span>
				<span className="task-page">{page}</span>
			</div>
		)
	}
	// What is drawn follows the active window; `aria-current` stays with
	// position focus (where the keyboard is).
	const at = Math.max(
		0,
		list.findIndex((win) => win.id === active),
	)
	const now = list[at]
	const step = (dir: "prev" | "next") => {
		const win = list[dir === "prev" ? at - 1 : at + 1]
		const glyph = dir === "prev" ? "‹" : "›"
		if (!win) {
			return (
				<span className="task-step" data-off aria-hidden>
					{glyph}
				</span>
			)
		}
		const label = `${dir === "prev" ? "Previous" : "Next"} window: ${win.title}`
		return (
			<a
				href={`#${win.id}`}
				className="task-step"
				onClick={go?.(win.id)}
			>
				<span aria-hidden>{glyph}</span>
				<span className="sr-only">{label}</span>
			</a>
		)
	}
	return (
		<div
			{...common}
			data-compact={compact || undefined}
			style={
				compact
					? ({ "--dots": list.length } as CSSProperties)
					: undefined
			}
		>
			<ul className="task-row">
				{list.map((win, i) => {
					const state = win.spawned ? "open" : "pending"
					const title = (
						<span className="task-title">{win.title}</span>
					)
					return (
						<li key={win.id}>
							{live ? (
								<a
									href={`#${win.id}`}
									data-win={win.id}
									data-state={state}
									data-active={
										win.id === active || undefined
									}
									aria-current={
										win.id === focused ? "true" : undefined
									}
									// A dot's title, for the pointer.
									title={compact ? win.title : undefined}
									className="task"
									onClick={go?.(win.id)}
								>
									{title}
									<span className="sr-only">
										{`, window ${i + 1} of ${list.length}`}
										{win.spawned ? "" : ", not open yet"}
									</span>
								</a>
							) : (
								<span
									className="task"
									data-state={state}
									data-active={
										win.id === active || undefined
									}
								>
									{title}
								</span>
							)}
						</li>
					)
				})}
			</ul>
			{compact && (
				// Dots say where; this says which.
				<span className="task-label" aria-hidden>
					{now.title}
				</span>
			)}
			{live && (
				<div
					className="task-pager"
					// One window: no steps (both would be off); the title has
					// their room.
					data-single={list.length === 1 || undefined}
				>
					{step("prev")}
					{/* Where you are: the page, and under it the section on
					    screen and its place among the page's. It opens the menu
					    too: on a phone it is what the thumb finds first. */}
					<button
						type="button"
						popoverTarget={LAUNCHER_ID}
						className="task-now"
					>
						<span className="task-page">{page}</span>
						{list.length > 1 && (
							<span className="task-now-title">
								<span className="sr-only">, </span>
								<span className="task-now-name">
									{now.title}
								</span>
								<span
									className="task-now-count"
									aria-hidden
								>
									{`${at + 1}/${list.length}`}
								</span>
								<span className="sr-only">
									{`, section ${at + 1} of ${list.length}`}
								</span>
							</span>
						)}
						<span className="sr-only">. Open the menu</span>
					</button>
					{step("next")}
				</div>
			)}
			{live && <span className="task-mark" aria-hidden />}
		</div>
	)
}

/**
 * The theme switch: one word, the theme it switches to (src/lib/theme.ts).
 * Both words are in the HTML and the stylesheet shows the right one
 * (styles/bar.css), so it is right from first paint, before React knows the
 * theme; the hidden word is out of the accessible name too. Not there
 * without JS, which could not switch.
 */
function ThemeSwitch() {
	return (
		<button
			type="button"
			className="bar-theme"
			title="Switch theme"
			onClick={toggleTheme}
		>
			<span className="sr-only">Switch to </span>
			<span data-to="light">light</span>
			<span data-to="dark">dark</span>
			<span className="sr-only"> theme</span>
		</button>
	)
}

const dayParts = new Intl.DateTimeFormat("en-IE", {
	timeZone: "Europe/Dublin",
	weekday: "short",
	day: "numeric",
	month: "short",
})
/** `Wed 9 Dec`, as a bar's clock prints it (no comma). */
const formatDay = (date: Date) => {
	const part = Object.fromEntries(
		dayParts
			.formatToParts(date)
			.map((p) => [p.type, p.value]),
	)
	return `${part.weekday} ${part.day} ${part.month}`
}
const timeFormat = new Intl.DateTimeFormat("en-IE", {
	timeZone: "Europe/Dublin",
	hour: "2-digit",
	minute: "2-digit",
	hourCycle: "h23",
})

/**
 * The time in Galway (Europe/Dublin, whatever the visitor's own zone), to
 * the minute: the one module the bar has, because it is true and it is the
 * society's. Unknown until the page runs (the HTML is built ahead of time),
 * so its place is kept empty until then and it isn't there at all without
 * JS.
 */
function Clock() {
	const [now, setNow] = useState<Date | null>(null)
	useEffect(() => {
		let timer = 0
		const tick = () => {
			const date = new Date()
			setNow(date)
			// On the next minute's edge.
			timer = window.setTimeout(
				tick,
				60_000 -
					(date.getSeconds() * 1000 +
						date.getMilliseconds()) +
					20,
			)
		}
		tick()
		const onVisible = () => {
			if (document.hidden) return
			clearTimeout(timer)
			tick()
		}
		document.addEventListener("visibilitychange", onVisible)
		return () => {
			clearTimeout(timer)
			document.removeEventListener(
				"visibilitychange",
				onVisible,
			)
		}
	}, [])
	return (
		<p
			className="bar-clock"
			data-ready={now ? "" : undefined}
		>
			{now && (
				<time dateTime={now.toISOString()}>
					<span className="sr-only">Time in Galway: </span>
					<span className="bar-clock-day">
						{formatDay(now)}
					</span>{" "}
					<span className="bar-clock-time">
						{timeFormat.format(now)}
					</span>
				</time>
			)}
		</p>
	)
}

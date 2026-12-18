import {
	useRouter,
	useRouterState,
} from "@tanstack/react-router"
import {
	Children,
	type ComponentType,
	type CSSProperties,
	createContext,
	isValidElement,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from "react"
import { useIsHydrating } from "#/hooks/useIsHydrating"
import { WORKSPACES } from "#/lib/site"
import { windowsOf } from "#/lib/windows"
import {
	cwdOf,
	DesktopEngine,
	enterAt,
	type Snapshot,
	type WindowRender,
} from "./engine"
import {
	arrivingColumns,
	COLUMN_FRACTION,
	type ColumnWidth,
} from "./geometry"

const useIsomorphicLayoutEffect =
	typeof window === "undefined"
		? useEffect
		: useLayoutEffect

/** The workspace a 404 is shown in (no page has this path). */
export const NOT_FOUND_PATH = "404"

/** `/events/` -> `/events`; home stays `/`. */
export const trimPath = (path: string) =>
	path.replace(/\/$/, "") || "/"

type RouterMatches = ReadonlyArray<{
	_notFound?: boolean
	status: string
	pathname?: string
}>

/** No route matched: the root renders the 404 in its place. */
export function isNotFound(matches: RouterMatches) {
	return matches.some(
		(match) =>
			match._notFound || match.status === "notFound",
	)
}

/**
 * The page the router has rendered (its committed matches), as a workspace
 * path: `/`, `/events`, ..., or `404`.
 */
export function useShownPath() {
	return useRouterState({
		select: (state) =>
			isNotFound(state.matches)
				? NOT_FOUND_PATH
				: trimPath(
						state.matches.at(-1)?.pathname ??
							state.location.pathname,
					),
	})
}

// --- the provider ----------------------------------------------------------------

type DesktopContextValue = {
	engine: DesktopEngine
	path: string
}

const DesktopContext =
	createContext<DesktopContextValue | null>(null)

function useDesktopContext() {
	const ctx = useContext(DesktopContext)
	if (!ctx) {
		throw new Error(
			"Desktop hooks must be used inside <DesktopProvider>",
		)
	}
	return ctx
}

/**
 * The part of the engine's snapshot a component reads (`select`), and a
 * re-render only when that part changes (`equal`): a window re-renders
 * when its own state does, the bar when its windows or focus do, not on
 * every change anywhere on the desktop.
 */
function useEngineSelect<T>(
	engine: DesktopEngine,
	select: (snap: Snapshot) => T,
	equal: (a: T, b: T) => boolean,
): T {
	const cache = useRef<{ value: T } | null>(null)
	const pick = (snap: Snapshot) => {
		const next = select(snap)
		const prev = cache.current
		if (prev && equal(prev.value, next)) return prev.value
		cache.current = { value: next }
		return next
	}
	return useSyncExternalStore(
		engine.subscribe,
		() => pick(engine.getSnapshot()),
		() => pick(engine.getServerSnapshot()),
	)
}

/**
 * The desktop: holds the engine (every workspace's session, focus, the
 * launcher's state) for the page load. In __root.tsx around the bar and the
 * workspace. Also the polite live region that says where focus went.
 */
export function DesktopProvider({
	children,
}: {
	children: ReactNode
}) {
	const [engine] = useState(() => new DesktopEngine())
	const path = useShownPath()
	const router = useRouter()

	// The engine runs: the prerendered page's boot-only rules stand down.
	useEffect(() => {
		document.documentElement.dataset.desktop = ""
	}, [])

	// What the shell has printed live (components/terminal/views.tsx): its
	// component arrives with the shell.
	const [Views, setViews] = useState<ComponentType | null>(
		null,
	)

	// The shell (typing at a terminal's prompt, components/terminal/shell.ts)
	// is not part of the page's load: it is fetched once the page has loaded
	// and the browser is idle.
	useEffect(() => {
		let cancelled = false
		let idle = 0
		const load = () => {
			if (cancelled) return
			void import("#/components/terminal").then(
				({ startShell, ShellViews }) => {
					if (cancelled) return
					startShell()
					setViews(() => ShellViews)
				},
			)
			void warmPages(router, () => cancelled)
		}
		const whenIdle = () => {
			idle =
				typeof window.requestIdleCallback === "function"
					? window.requestIdleCallback(load, {
							timeout: 4000,
						})
					: window.setTimeout(load, 1500)
		}
		if (document.readyState === "complete") whenIdle()
		else
			window.addEventListener("load", whenIdle, {
				once: true,
			})
		return () => {
			cancelled = true
			window.removeEventListener("load", whenIdle)
			if (typeof window.cancelIdleCallback === "function")
				window.cancelIdleCallback(idle)
			window.clearTimeout(idle)
		}
	}, [router])

	// The address moved within this workspace (a link with a hash, back and
	// forward): focus what it names. After every navigation the router
	// settles (onResolved; onRendered too, as it follows the router's own
	// scroll restoration, which may have moved the strip). Running twice is
	// harmless: only a hash the engine has not seen yet is followed.
	useEffect(() => {
		const after = () => engine.afterRouterRender()
		const offResolved = router.subscribe(
			"onResolved",
			after,
		)
		const offRendered = router.subscribe(
			"onRendered",
			after,
		)
		return () => {
			offResolved()
			offRendered()
		}
	}, [router, engine])

	// A workspace switch: DOM focus goes to its focused window (or the page,
	// for a page that is not a strip yet) and its title is announced. A
	// frame later: the new <title> lands in the same commit, and the
	// workspace's own first render (its plan applied at mount) after it.
	const shown = useRef(path)
	useEffect(() => {
		if (shown.current === path) return
		shown.current = path
		const frame = requestAnimationFrame(() => {
			const target =
				engine.focusedElement() ??
				document.getElementById("main")
			if (!target?.contains(document.activeElement)) {
				target?.focus({ preventScroll: true })
			}
			engine.announce(document.title)
		})
		return () => cancelAnimationFrame(frame)
	}, [path, engine])

	const value = useMemo(
		() => ({ engine, path }),
		[engine, path],
	)
	return (
		<DesktopContext.Provider value={value}>
			{children}
			{Views ? <Views /> : null}
			<p
				ref={(el) => engine.setAnnouncer(el)}
				className="sr-only"
				role="status"
				aria-live="polite"
			/>
		</DesktopContext.Provider>
	)
}

// --- the public API -----------------------------------------------------------------

export type DesktopApi = {
	/** The current workspace: "/", "/events", ... (WORKSPACES[].link), or "404". */
	path: string
	/** This workspace's windows, in strip order. */
	windows: ReadonlyArray<{
		id: string
		title: string
		spawned: boolean
	}>
	/**
	 * The one active window: drawn as focused, named by the address, and
	 * where the wheel and the keys step from. The mouse going onto a window
	 * sets it too (without moving the strip or DOM focus).
	 */
	focusedId: string | null
	/**
	 * Spawns every window up to and including `id` (the ones before it at
	 * once), scrolls the strip to fit it, moves DOM focus to it, puts it in
	 * the address (replaceState) and announces it.
	 */
	focus(id: string, opts?: { instant?: boolean }): void
	/** Next/previous window (spawns the next if needed). */
	step(dir: 1 | -1): void
	launcherOpen: boolean
	setLauncherOpen(open: boolean): void
	/** Hydrated and this page is a Workspace (false: SSR, no-JS, a page that is not a strip yet). */
	running: boolean
}

type DesktopView = Pick<
	DesktopApi,
	"windows" | "focusedId" | "launcherOpen" | "running"
>

/** Before the workspace is up: the page's windows as the manifest lists them, the ones it arrives with open (one list per page, so it keeps its identity). */
const manifestLists = new Map<
	string,
	DesktopApi["windows"]
>()
function manifestList(path: string) {
	let list = manifestLists.get(path)
	if (!list) {
		list = windowsOf(path).map((entry, i) => ({
			id: entry.id,
			title: entry.title,
			spawned: i === 0 || entry.lead === true,
		}))
		manifestLists.set(path, list)
	}
	return list
}

function desktopView(
	snap: Snapshot,
	path: string,
): DesktopView {
	const live =
		snap.client && snap.ws?.path === path ? snap.ws : null
	const windows = live?.windows ?? manifestList(path)
	const first = windows[0]?.id ?? null
	return {
		windows,
		focusedId: live ? live.focusedId : first,
		launcherOpen: snap.launcherOpen,
		running: live !== null,
	}
}

const sameView = (a: DesktopView, b: DesktopView) =>
	a.windows === b.windows &&
	a.focusedId === b.focusedId &&
	a.launcherOpen === b.launcherOpen &&
	a.running === b.running

/** The desktop, anywhere under DesktopProvider (the bar, the launcher, pages). */
export function useDesktop(): DesktopApi {
	const { engine, path } = useDesktopContext()
	const view = useEngineSelect(
		engine,
		(snap) => desktopView(snap, path),
		sameView,
	)
	return useMemo(
		() => ({
			path,
			...view,
			focus: (id, opts) =>
				engine.focus(id, { instant: opts?.instant }),
			step: (dir) => engine.step(dir),
			setLauncherOpen: (open) =>
				engine.setLauncherOpen(open),
		}),
		[engine, view, path],
	)
}

/** The workspace on screen ("/", "/events", "404"), without subscribing to anything else. */
export function useDesktopPath(): string {
	return useDesktopContext().path
}

/** Only whether the launcher is open (the bar's frame, which needs nothing else). */
export function useLauncherOpen(): boolean {
	const { engine } = useDesktopContext()
	return useEngineSelect(
		engine,
		(snap) => snap.launcherOpen,
		Object.is,
	)
}

// --- the workspace and its columns -------------------------------------------------

type WorkspaceContextValue = {
	path: string
	cwd: string
	fromHydration: boolean
}

const WorkspaceContext =
	createContext<WorkspaceContextValue | null>(null)

/**
 * A page rendered for one of its windows only, somewhere that is not its
 * workspace: the shell printing `events/archive` in another terminal
 * (components/terminal). Under it the page's `Workspace` and `Column`s are
 * just their children, and a strip `Window` renders its content, with no
 * frame, if it is the one named, and nothing otherwise. So the whole page
 * runs (its state, its data) and only the one window shows, live.
 */
type EmbedValue = {
	path: string
	only: string
	host: string
}
const EmbedContext = createContext<EmbedValue | null>(null)

/** The window a page is being rendered for, when it is embedded (null: it is on its own page). */
export function useEmbed() {
	return useContext(EmbedContext)
}

/** Render a page (its route component, as `children`) for the one window `only`. */
export function Embed({
	path,
	only,
	host,
	children,
}: EmbedValue & { children: ReactNode }) {
	const embed = useMemo(
		() => ({ path, only, host }),
		[path, only, host],
	)
	const workspace = useMemo(
		() => ({
			path,
			cwd: cwdOf(path),
			fromHydration: false,
		}),
		[path],
	)
	return (
		<EmbedContext.Provider value={embed}>
			<WorkspaceContext.Provider value={workspace}>
				{children}
			</WorkspaceContext.Provider>
		</EmbedContext.Provider>
	)
}

/**
 * A page's search params and how it changes them, on its own route; local
 * state with the same shape when the page is embedded (it is not on its
 * route there, and must not write the address of the page it is shown in).
 */
export function useRouteSearch<S extends object>(route: {
	useSearch: () => S
	// biome-ignore lint/suspicious/noExplicitAny: the router's own navigate, whatever its options.
	useNavigate: () => (options: any) => unknown
}): {
	search: S
	navigate: (options: {
		search: S | ((prev: S) => S)
		[option: string]: unknown
	}) => void
} {
	const embed = useEmbed()
	const [local, setLocal] = useState({} as S)
	// Embedded or not never changes for a mounted page, so the hooks called
	// are the same on every render.
	// biome-ignore lint/correctness/useHookAtTopLevel: see above.
	const search = embed ? local : route.useSearch()
	// biome-ignore lint/correctness/useHookAtTopLevel: see above.
	const go = embed ? null : route.useNavigate()
	const navigate = useCallback(
		(options: { search: S | ((prev: S) => S) }) => {
			if (go) {
				go(options)
				return
			}
			const next = options.search
			setLocal((prev) =>
				typeof next === "function" ? next(prev) : next,
			)
		},
		[go],
	)
	return { search, navigate }
}

/** The workspace a component is in, if it is in one (null on a page that is not a strip). */
export function useWorkspace() {
	return useContext(WorkspaceContext)
}

/**
 * One page's workspace: a horizontal strip of columns (the scrolling
 * layout), a labelled region filling the screen under the bar. The document
 * never scrolls while it runs; windows scroll inside themselves.
 */
export function Workspace(props: {
	label: string
	children: ReactNode
}) {
	const embed = useEmbed()
	if (embed) return <>{props.children}</>
	return <LiveWorkspace {...props} />
}

function LiveWorkspace({
	label,
	children,
}: {
	label: string
	children: ReactNode
}) {
	const { engine, path } = useDesktopContext()
	// Rendered by the page load's hydration (its first window boots) or
	// opened from another page (it comes up whole). Latched.
	const hydrating = useIsHydrating()
	const [fromHydration] = useState(hydrating)
	const ref = useRef<HTMLElement>(null)
	const labelRef = useRef(label)
	labelRef.current = label

	useIsomorphicLayoutEffect(() => {
		const strip = ref.current
		if (!strip) return
		engine.mountWorkspace(
			path,
			labelRef.current,
			strip,
			fromHydration,
		)
		return () => engine.unmountWorkspace(strip)
	}, [engine, path, fromHydration])

	const value = useMemo(
		() => ({ path, cwd: cwdOf(path), fromHydration }),
		[path, fromHydration],
	)
	return (
		<WorkspaceContext.Provider value={value}>
			<section
				ref={ref}
				aria-label={label}
				data-strip=""
				// Each workspace's strip is its own element to the router's
				// scroll restoration, never another page's.
				data-scroll-restoration-id={`strip:${path}`}
				className="strip"
			>
				{arriving(children)}
			</section>
		</WorkspaceContext.Provider>
	)
}

export type { ColumnWidth }

/**
 * A column the workspace arrives with (on a screen at least 64rem wide):
 * null for any other column; else the share of the width it takes, when
 * it is the last of them and they come short of the whole (0: its own).
 */
const ArrivingContext = createContext<number | null>(null)

type ColumnProps = {
	width?: ColumnWidth
	className?: string
	children: ReactNode
}

/**
 * The workspace's columns, the ones it arrives with marked: the leading
 * columns whose widths add up to at most the whole width (`arrivingColumns`),
 * when there are two or more of them, which happens when the first column is
 * narrower than `full`. Read from the Columns' own props, so the prerender
 * and every client render agree without measuring. Only Columns that are
 * direct children count (not ones inside a fragment or another component).
 */
function arriving(children: ReactNode): ReactNode {
	const widths: ColumnWidth[] = []
	Children.forEach(children, (child) => {
		if (isColumn(child))
			widths.push(child.props.width ?? "1/2")
	})
	const { count, rest } = arrivingColumns(widths)
	if (count < 2) return children
	let index = 0
	return Children.map(children, (child) => {
		if (!isColumn(child)) return child
		const i = index++
		if (i >= count) return child
		const share =
			i === count - 1 && rest > 0
				? COLUMN_FRACTION[widths[i]] + rest
				: 0
		return (
			<ArrivingContext.Provider value={share}>
				{child}
			</ArrivingContext.Provider>
		)
	})
}

function isColumn(
	child: ReactNode,
): child is React.ReactElement<ColumnProps> {
	return isValidElement(child) && child.type === Column
}

/**
 * A column of the strip: one window, or two stacked (they share its height;
 * override the proportions with a class on a Window, e.g. `flex-[2]`).
 * Widths are fractions of the screen's usable width, like Hyprland's
 * `column_width`; under 64rem a third is a half and two thirds the whole, on
 * phones every column is full width.
 *
 * The first column takes the whole width unless it is narrower than `full`
 * and the next column fits beside it: then, from 64rem, the workspace
 * arrives with every leading column that fits (`data-lead`), all of them
 * in the first paint, entering together.
 */
export function Column({
	width = "1/2",
	className,
	children,
}: ColumnProps) {
	const share = useContext(ArrivingContext)
	// Embedded: no strip, no columns, just what is in them.
	if (useEmbed()) return <>{children}</>
	return (
		<div
			data-width={width}
			data-lead={share !== null ? "" : undefined}
			data-fill={share ? "" : undefined}
			style={
				share
					? ({ "--fill": share } as CSSProperties)
					: undefined
			}
			className={
				className ? `column ${className}` : "column"
			}
		>
			{children}
		</div>
	)
}

// --- a strip window's state ---------------------------------------------------------

export type WindowState = {
	id: string
	index: number
	count: number
	/** pending: not spawned yet; spawning: popping in; open: settled. */
	phase: "pending" | "spawning" | "open"
	/** Shown without animation (reduced motion, a deep link, a revisit). */
	instant: boolean
	/** It is the active window (what its border and cursor show). */
	focused: boolean
}

const WindowStateContext =
	createContext<WindowState | null>(null)

const OPEN: WindowState = {
	id: "",
	index: 0,
	count: 1,
	phase: "open",
	instant: true,
	focused: false,
}

/** Inside a strip Window: its spawn and focus state. Outside one: open and instant. */
export function useWindowState(): WindowState {
	return useContext(WindowStateContext) ?? OPEN
}

export const WindowStateProvider =
	WindowStateContext.Provider

/**
 * Used by Window: registers a strip window with the engine and works out
 * what it renders (data-enter, focus, when its pop-in starts as
 * `--enter-at`).
 */
export function useStripWindow(
	id: string,
	title: string,
	el: React.RefObject<HTMLElement | null>,
): {
	render: WindowRender
	state: WindowState
	cwd: string
	style: CSSProperties
} {
	const { engine } = useDesktopContext()
	const ws = useContext(WorkspaceContext)
	const path = ws?.path ?? "/"
	const fromHydration = ws?.fromHydration ?? false
	// In a column the workspace arrives with.
	const lead = useContext(ArrivingContext) !== null
	// Re-rendered only when this window's own state changes.
	const render = useEngineSelect(
		engine,
		(snap) =>
			engine.windowRender(
				snap,
				path,
				id,
				fromHydration,
				lead,
			),
		sameRender,
	)

	useIsomorphicLayoutEffect(() => {
		const node = el.current
		if (!node) return
		return engine.registerWindow(id, title, node, lead)
	}, [engine, id, title, el, lead])

	const phase =
		render.enter === "armed"
			? "pending"
			: render.enter === "run"
				? "spawning"
				: "open"
	// Once it has animated, it was not shown instantly.
	const animated = useRef(false)
	if (phase === "spawning") animated.current = true

	const state = useMemo<WindowState>(
		() => ({
			id,
			index: render.index,
			count: render.count,
			phase,
			instant: phase !== "pending" && !animated.current,
			focused: render.focused,
		}),
		[id, render.index, render.count, phase, render.focused],
	)

	const style = {
		"--enter-at": `${enterAt(render.mode)}ms`,
	} as CSSProperties

	return {
		render,
		state,
		cwd: ws?.cwd ?? "~",
		style,
	}
}

const sameRender = (a: WindowRender, b: WindowRender) =>
	a.enter === b.enter &&
	a.mode === b.mode &&
	a.focused === b.focused &&
	a.index === b.index &&
	a.count === b.count &&
	a.inert === b.inert

/**
 * Every other page's code (and what it fetches as it loads: the events
 * archive) is fetched once the page on screen has loaded and the browser is
 * idle, one page at a time, so going to any of them is a change of what is
 * drawn, not a wait on the network. A link warms its page on hover, which a
 * finger never does: on a phone the first visit to each page used to wait
 * for all of it. Not where the visitor has asked to save data.
 */
async function warmPages(
	router: ReturnType<typeof useRouter>,
	cancelled: () => boolean,
) {
	const connection = (
		navigator as Navigator & {
			connection?: { saveData?: boolean }
		}
	).connection
	if (connection?.saveData) return
	const here = location.pathname.replace(/\/$/, "") || "/"
	for (const ws of WORKSPACES) {
		if (cancelled()) return
		if (ws.link === here) continue
		try {
			await router.preloadRoute({ to: ws.to })
		} catch {
			// Offline or a failed chunk: the visit itself will load it.
		}
	}
}

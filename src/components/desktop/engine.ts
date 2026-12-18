/**
 * The desktop engine: one per page load (DesktopProvider makes it). It owns
 * the mounted workspace's strip, its windows' spawn/focus state, every
 * workspace's session, the strip's one animation loop and the input rules.
 * React reads it as an external store (subscribe/getSnapshot); everything
 * that touches the DOM happens here, outside render.
 */

import { flushSync } from "react-dom"
import { WINDOWS, windowsOf } from "#/lib/windows"
import {
	arrivedColumn,
	cubicBezier,
	fitScroll,
	fittingColumns,
	parseBezier,
	type Span,
} from "./geometry"
import {
	BOOT_MS,
	EASE_STRIP,
	STRIP_MS,
	SWIPE_THRESHOLD,
	WHEEL_COOLDOWN_MS,
	WHEEL_SILENCE_MS,
	WHEEL_THRESHOLD,
} from "./timing"
import {
	type Axis,
	isDetent,
	WheelGesture,
	wheelPixels,
} from "./wheel"

/** How a spawning window enters: the page load's first window, a step, or with its workspace. */
export type EnterMode = "boot" | "run"

export type WindowInfo = {
	id: string
	title: string
	spawned: boolean
}

export type LiveWorkspace = {
	path: string
	label: string
	windows: readonly WindowInfo[]
	/**
	 * The one active window: what is drawn as focused (border, opacity,
	 * cursor, the taskbar's marker), what the address names, and where the
	 * wheel and the keys step from. Set by the keys, the wheel, a click, a
	 * swipe, a link, and by the mouse going onto a window.
	 */
	focusedId: string | null
	entering: Readonly<Record<string, EnterMode>>
}

export type Snapshot = {
	/** False only for the snapshot React uses on the server and while hydrating. */
	client: boolean
	ws: LiveWorkspace | null
	launcherOpen: boolean
}

/** What a strip window renders: data-enter and friends. */
export type WindowRender = {
	enter: "armed" | "run" | "done"
	mode: EnterMode | null
	/** It is the active window (the engine's `focusedId`). */
	focused: boolean
	index: number
	count: number
	/** Only once the engine runs: SSR/no-JS must never strand content. */
	inert: boolean
}

type Session = {
	spawned: Set<string>
	focusedId: string | null
	scrollLeft: number
	entering: Record<string, EnterMode>
}

type Registered = {
	id: string
	title: string
	el: HTMLElement
	/** In a column the workspace arrives with (`Column`, data-lead). */
	lead: boolean
}

type Mounted = {
	path: string
	label: string
	strip: HTMLElement
	detach: () => void
}

export const SERVER_SNAPSHOT: Snapshot = {
	client: false,
	ws: null,
	launcherOpen: false,
}

const easeStrip = cubicBezier(...parseBezier(EASE_STRIP))

export const prefersReducedMotion = () =>
	typeof window !== "undefined" &&
	window.matchMedia("(prefers-reduced-motion: reduce)")
		.matches

/**
 * Phones and touch screens: every column is in the strip from the start,
 * so a finger drags the next window in as it would any page, whole, and a
 * window spawns once it is half on screen (styles/desktop.css uses the
 * same query). Elsewhere a column joins the strip when it spawns.
 */
const TOUCH_STRIP = "(width < 48rem), (pointer: coarse)"
/** sessionStorage: the strip has shown its hint this visit. */
const HINTED = "desktop:hinted"
const touchStrip = () =>
	typeof window !== "undefined" &&
	window.matchMedia(TOUCH_STRIP).matches

/**
 * Where a workspace arrives with its leading columns side by side (the
 * columns marked data-lead; styles/desktop.css uses the same width), as
 * many of them as fit the screen together (`fittingLead`). Under it the
 * first column is the whole width and the others come one by one.
 */
const ARRIVE_TOGETHER = "(width >= 64rem)"
const arriveTogether = () =>
	typeof window !== "undefined" &&
	window.matchMedia(ARRIVE_TOGETHER).matches

/** `/events` -> `~/events`: a workspace's directory, for its prompts. */
export const cwdOf = (path: string) =>
	path === "/" ? "~" : `~${path}`

/** The window ids a page declares, from the manifest. */
export const manifestIds = (path: string) =>
	windowsOf(path).map((entry) => entry.id)

/**
 * Write the address without telling the router. The router wraps
 * `history.replaceState`: told of a new hash, it runs its scroll
 * restoration, which puts every scroller back where it last recorded it (a
 * moment ago, before the jump this address is for), so a window scrolled
 * to an anchor snapped back. The prototype's method is the browser's own.
 */
export function replaceAddress(url: URL | string) {
	History.prototype.replaceState.call(
		history,
		history.state,
		"",
		url,
	)
}

function decodeHash(hash: string) {
	const raw = hash.replace(/^#/, "")
	try {
		return decodeURIComponent(raw)
	} catch {
		return raw
	}
}

/**
 * The state a page load's prerendered HTML shows: the first window of the
 * manifest spawning (the CSS plays its boot), and with it every window in a
 * column the workspace arrives with (`lead`), the rest armed. The same on
 * the server and in the hydration render, so hydration never touches it.
 * Under 64rem, and where they do not fit the screen beside the first (the
 * page's CSS widens its columns there), the engine arms the lead windows
 * again once it runs (they are off screen to the right until then).
 */
export function bootRender(
	path: string,
	id: string,
	lead = false,
): WindowRender {
	const ids = manifestIds(path)
	const index = Math.max(0, ids.indexOf(id))
	const first = ids.indexOf(id) === 0
	const boots = first || lead
	return {
		enter: boots ? "run" : "armed",
		mode: boots ? "boot" : null,
		focused: first,
		index,
		count: Math.max(ids.length, 1),
		inert: false,
	}
}

export class DesktopEngine {
	private snap: Snapshot = {
		client: true,
		ws: null,
		launcherOpen: false,
	}
	private listeners = new Set<() => void>()
	private sessions = new Map<string, Session>()
	private registry = new Map<string, Registered>()
	private order: Registered[] = []
	private mounted: Mounted | null = null
	/** The last strip unmounted, and its state: a StrictMode/HMR remount of the same element resumes it. */
	private parked: {
		strip: HTMLElement
		session: Session
	} | null = null
	private spawned = new Set<string>()
	/** Lead windows open only because the workspace arrived with them (not reached by focus since): they leave again if the screen narrows so they no longer fit. */
	private arrived = new Set<string>()
	private arrivedIn = new Map<string, Set<string>>()
	private entering: Record<string, EnterMode> = {}
	private focusedId: string | null = null
	/** Where the mouse is (`hoverAfter`): only to tell when it moves over a window. It holds no activity of its own. */
	private hover: Hover = NO_HOVER
	private watchers = new Map<string, () => void>()
	private wheel = new WheelGesture(
		WHEEL_THRESHOLD,
		WHEEL_SILENCE_MS,
		WHEEL_COOLDOWN_MS,
	)
	private frame = 0
	private animating = false
	/** Where the engine last put the strip: scroll events there are its own. */
	private placedAt: number | null = null
	private swipe: { from: number } | null = null
	/** A swipe under way has moved focus with the finger: where focus was before it (undefined: it has not). */
	private followedFrom: string | null | undefined =
		undefined
	/** The column a swipe under way is known to come to rest on, once that is known (the browser's snap target, or a flick's). */
	private landing: HTMLElement | null = null
	private scrollEndTimer = 0
	private pointerDown = false
	private deferredFit: (() => void) | null = null
	private announcer: HTMLElement | null = null
	private announceFrame = 0
	private focusFrame = 0
	private checkedManifest = new Set<string>()

	// --- the store ------------------------------------------------------------

	subscribe = (listener: () => void) => {
		this.listeners.add(listener)
		return () => {
			this.listeners.delete(listener)
		}
	}
	getSnapshot = () => this.snap
	getServerSnapshot = () => SERVER_SNAPSHOT

	/**
	 * A new snapshot. What has not changed keeps its identity (the window
	 * list, `entering`, the workspace itself), so a subscriber that selects
	 * only its part (one window, the taskbar) is not re-rendered by a change
	 * elsewhere.
	 */
	private emit() {
		const mounted = this.mounted
		const prev = this.snap.ws
		let ws: LiveWorkspace | null = null
		if (mounted) {
			const windows = sameWindows(
				prev?.windows,
				this.order,
				this.spawned,
			)
				? (prev as LiveWorkspace).windows
				: this.order.map(({ id, title }) => ({
						id,
						title,
						spawned: this.spawned.has(id),
					}))
			const entering = sameRecord(
				prev?.entering,
				this.entering,
			)
				? (prev as LiveWorkspace).entering
				: { ...this.entering }
			ws =
				prev &&
				prev.path === mounted.path &&
				prev.label === mounted.label &&
				prev.windows === windows &&
				prev.entering === entering &&
				prev.focusedId === this.focusedId
					? prev
					: {
							path: mounted.path,
							label: mounted.label,
							windows,
							focusedId: this.focusedId,
							entering,
						}
		}
		this.snap = {
			client: true,
			launcherOpen: this.snap.launcherOpen,
			ws,
		}
		for (const listener of this.listeners) listener()
	}

	/** emit(), with React rendering the change before this returns. */
	private commit() {
		flushSync(() => this.emit())
	}

	/**
	 * The mouse moved (or left the page). Moving over a spawned window that
	 * is not the focused one focuses it (`focusByMouse`), whether it just
	 * went onto it or was already over it. Off a window onto a gap or the
	 * bar, or off the page, changes nothing: focus stays where it is.
	 */
	private pointerHover(input: HoverInput) {
		// Behind the launcher the mouse focuses nothing.
		if (this.snap.launcherOpen) return
		const next = hoverAfter(this.hover, input)
		const onto = next.id
		// The crossing is used up here: the tracker keeps only where the
		// mouse is.
		this.hover =
			onto === null ? next : { ...next, id: null }
		if (onto !== null) this.focusByMouse(onto)
	}

	/**
	 * The mouse went onto a window: it is the focused one, as if stepped
	 * to, except that nothing moves: the strip stays where it is (it would
	 * slide the window out from under the mouse) and DOM focus stays where
	 * it is (hovering never takes the keyboard out of a field). The address
	 * follows; the next wheel or key step goes from here.
	 */
	private focusByMouse(id: string) {
		const win = this.registry.get(id)
		if (
			!this.mounted ||
			!win ||
			!this.spawned.has(id) ||
			id === this.focusedId
		) {
			return
		}
		this.focusedId = id
		// Reached: it stays, whatever the screen's width does.
		this.arrived.delete(id)
		this.emit()
		this.writeHash(win, this.order.indexOf(win))
		this.save()
	}

	/**
	 * Focus was set, or the strip moved, by something other than the mouse
	 * moving: where the mouse is over is not known until it moves again, so
	 * a window the strip slid under a still mouse is not focused by it.
	 */
	private dropHover() {
		this.hover = hoverAfter(this.hover, { kind: "focus" })
	}

	/** The spawned strip window of this workspace an element is in. */
	private windowOf(el: Element | null) {
		const win = el?.closest<HTMLElement>(
			"[data-strip-window]",
		)
		if (!win) return null
		const entry = this.registry.get(win.id)
		return entry?.el === win && this.spawned.has(win.id)
			? win.id
			: null
	}

	/**
	 * Columns are spawned whole: a window that shares a column with a
	 * spawned one is spawned too, entering as its column's first does.
	 */
	private spawnWholeColumns() {
		const lead = new Map<Element, string>()
		for (const w of this.order) {
			const column = columnOf(w.el)
			if (
				column &&
				this.spawned.has(w.id) &&
				!lead.has(column)
			)
				lead.set(column, w.id)
		}
		for (const w of this.order) {
			const column = columnOf(w.el)
			const leader = column ? lead.get(column) : undefined
			if (!leader || this.spawned.has(w.id)) continue
			this.spawned.add(w.id)
			const mode = this.entering[leader]
			if (mode) this.entering[w.id] = mode
		}
	}

	setLauncherOpen(open: boolean) {
		if (this.snap.launcherOpen === open) return
		this.snap = { ...this.snap, launcherOpen: open }
		// The mouse focuses no window while it is open (`pointerHover`);
		// closing it leaves where the mouse is unknown, like any other
		// focus change.
		this.dropHover()
		for (const listener of this.listeners) listener()
	}

	setAnnouncer(el: HTMLElement | null) {
		this.announcer = el
	}

	/** Says something to screen readers, politely (the same text twice is said twice). */
	announce(message: string) {
		const el = this.announcer
		if (!el) return
		cancelAnimationFrame(this.announceFrame)
		el.textContent = ""
		this.announceFrame = requestAnimationFrame(() => {
			el.textContent = message
		})
	}

	// --- rendering a window -----------------------------------------------------

	/**
	 * What a strip window should render. `snap.ws` once its workspace is
	 * mounted; before that (the first client render of a workspace opened
	 * from another page) the plan its mount will apply, so the first paint
	 * is already right.
	 */
	windowRender(
		snap: Snapshot,
		path: string,
		id: string,
		fromHydration: boolean,
		lead = false,
	): WindowRender {
		if (!snap.client) return bootRender(path, id, lead)
		const ws = snap.ws
		const index =
			ws?.windows.findIndex((w) => w.id === id) ?? -1
		if (ws && ws.path === path && index !== -1) {
			const spawned = ws.windows[index].spawned
			const mode = spawned
				? (ws.entering[id] ?? null)
				: null
			return {
				enter: !spawned ? "armed" : mode ? "run" : "done",
				mode,
				focused: ws.focusedId === id,
				index,
				count: ws.windows.length,
				inert: !spawned,
			}
		}
		const ids = manifestIds(path)
		// Only this window's own lead flag is known here, and only this
		// window's part of the plan is read.
		const plan = this.plan(
			path,
			ids,
			this.hashWindow(ids),
			fromHydration,
			(other) => lead && other === id,
		)
		const at = ids.indexOf(id)
		const spawned = plan.spawned.has(id)
		const mode = spawned
			? (plan.entering[id] ?? null)
			: null
		return {
			enter: !spawned ? "armed" : mode ? "run" : "done",
			mode,
			focused: plan.focusedId === id,
			index: Math.max(0, at),
			count: Math.max(ids.length, 1),
			inert: !spawned,
		}
	}

	/** The window the address's hash names (or holds the element it names), if it is one of `ids`. */
	private hashWindow(ids: readonly string[]) {
		if (typeof location === "undefined") return null
		const hash = decodeHash(location.hash)
		if (!hash) return null
		if (ids.includes(hash)) return hash
		if (typeof document === "undefined") return null
		const holder = document
			.getElementById(hash)
			?.closest<HTMLElement>("[data-strip-window]")
		return holder && ids.includes(holder.id)
			? holder.id
			: null
	}

	/**
	 * How a workspace comes up: as it was left (a revisit), at the window a
	 * deep link names (everything before it spawned at once), with its first
	 * window spawning (the page load's boot), or with its first window simply
	 * there (opened from another page). On a screen at least 64rem wide the
	 * windows of the columns it arrives with (`isLead`) come with the first
	 * window, every time, as one: spawned, and entering as it does.
	 */
	private plan(
		path: string,
		ids: readonly string[],
		target: string | null,
		fromHydration: boolean,
		isLead: (id: string) => boolean,
	): Session {
		return planWorkspace({
			ids,
			session: this.sessions.get(path) ?? null,
			target,
			lead: arriveTogether() ? ids.filter(isLead) : [],
			boot: fromHydration && !prefersReducedMotion(),
		})
	}

	// --- registration -------------------------------------------------------------

	registerWindow(
		id: string,
		title: string,
		el: HTMLElement,
		lead = false,
	) {
		const entry = { id, title, el, lead }
		this.registry.set(id, entry)
		if (this.mounted) this.reorder()
		return () => {
			if (this.registry.get(id) !== entry) return
			this.registry.delete(id)
			this.cancelWatch(id)
			if (this.mounted) this.reorder()
		}
	}

	private reorder() {
		this.order = [...this.registry.values()].sort((a, b) =>
			a.el.compareDocumentPosition(b.el) &
			Node.DOCUMENT_POSITION_FOLLOWING
				? -1
				: 1,
		)
		this.emit()
		this.checkManifest()
	}

	private checkManifest() {
		if (!import.meta.env.DEV || !this.mounted) return
		const path = this.mounted.path
		const live = this.order
			.map((w) => `${w.id}:${w.title}`)
			.join(", ")
		// A window the page shows only sometimes (`optional`) may be absent.
		const mounted = new Set(this.order.map((w) => w.id))
		const listed = (WINDOWS[path] ?? [])
			.filter((w) => !w.optional || mounted.has(w.id))
			.map((w) => `${w.id}:${w.title}`)
			.join(", ")
		const key = `${path}|${live}`
		if (this.checkedManifest.has(key)) return
		this.checkedManifest.add(key)
		if (live !== listed) {
			console.warn(
				`[desktop] The windows of ${path} differ from WINDOWS["${path}"] in src/lib/windows.ts.\n  mounted:  ${live || "(none)"}\n  manifest: ${listed || "(none)"}`,
			)
		}
		// The bar reads which windows the workspace arrives with from the
		// manifest (it renders before the page): it must say what the
		// columns say.
		const leadLive = this.order
			.filter((w, i) => i > 0 && w.lead)
			.map((w) => w.id)
			.join(", ")
		const leadListed = (WINDOWS[path] ?? [])
			.filter((w) => w.lead)
			.map((w) => w.id)
			.join(", ")
		if (leadLive !== leadListed) {
			console.warn(
				`[desktop] The windows ${path} arrives with beside its first (its leading columns that fit the width together) differ from the ones marked \`lead: true\` in WINDOWS["${path}"] (src/lib/windows.ts).\n  columns:  ${leadLive || "(none)"}\n  manifest: ${leadListed || "(none)"}`,
			)
		}
		// The page load boots its first window from the HTML alone: the
		// first column is that window alone.
		const firstColumn = this.order[0]
			? columnOf(this.order[0].el)
			: null
		const stacked = this.order.filter(
			(w) => firstColumn && columnOf(w.el) === firstColumn,
		)
		if (stacked.length > 1) {
			console.warn(
				`[desktop] The first column of ${path} holds ${stacked.length} windows (${stacked.map((w) => w.id).join(", ")}). It is the window the page boots with: give it one window.`,
			)
		}
	}

	/**
	 * A workspace's strip is in the DOM (its windows registered just before):
	 * bring it up per plan, restore or place the strip, start listening.
	 */
	mountWorkspace(
		path: string,
		label: string,
		strip: HTMLElement,
		fromHydration: boolean,
	) {
		this.reorder()
		const ids = this.order.map((w) => w.id)
		const resumed =
			this.parked?.strip === strip
				? this.parked.session
				: null
		this.parked = null
		this.lastHash = location.hash
		const hash = decodeHash(location.hash)
		const target = this.hashTarget(hash)
		// The lead columns that fit this screen together (the windows are
		// rendered per the plan, so they are laid out to measure).
		const fits = this.fittingLead(strip)
		const before =
			resumed ?? this.sessions.get(path) ?? null
		const state =
			resumed ??
			this.plan(
				path,
				ids,
				target?.id ?? null,
				fromHydration,
				(id) => fits.has(id),
			)
		this.spawned = new Set(state.spawned)
		this.entering = { ...state.entering }
		this.focusedId = state.focusedId
		this.dropHover()
		this.spawnWholeColumns()
		// Which of the open windows are open only because the workspace
		// arrived with them; one that arrived on an earlier visit and no
		// longer fits is not open now.
		const earlier = this.arrivedIn.get(path) ?? new Set()
		const reached = new Set(
			[...(before?.spawned ?? [])].filter(
				(id) => !earlier.has(id),
			),
		)
		if (ids[0]) reached.add(ids[0])
		if (target) {
			for (const id of ids.slice(
				0,
				ids.indexOf(target.id) + 1,
			))
				reached.add(id)
		}
		this.arrived = new Set(
			[...this.spawned].filter(
				(id) =>
					!reached.has(id) &&
					(fits.has(id) || earlier.has(id)),
			),
		)
		this.leaveUnfit(fits)
		this.mounted = {
			path,
			label,
			strip,
			detach: () => {},
		}
		this.emit()

		// The strip: where it was left, or where the focused window fits.
		// Measured once React has rendered the plan (this runs in its
		// commit; the re-render it scheduled lands before the microtask, and
		// a column the plan spawns has no place in the strip until then).
		const focusedAtMount = this.focusedId
		const restored = resumed ?? this.sessions.get(path)
		const placeStrip = () => {
			if (this.mounted?.strip !== strip) return
			// Focus moved in between (an effect focused another window): that
			// move placed the strip and wrote the address itself.
			if (this.focusedId !== focusedAtMount) {
				this.save()
				return
			}
			// Looked up now, not at mount: under StrictMode the windows
			// register again, and the entry from the first pass is stale.
			const focused = focusedAtMount
				? this.registry.get(focusedAtMount)
				: null
			if (restored && !target) {
				this.place(restored.scrollLeft)
			} else if (focused) {
				this.place(this.fitFor(focused.el, 0))
			}
			if (target?.inner) this.scrollInside(target.inner)
			// The address says where focus is (a revisit opens as it was
			// left, whatever link brought it).
			const index = focused
				? this.order.indexOf(focused)
				: -1
			if (focused && index >= 0) {
				this.writeHash(focused, index)
				// A page load at a deep link: the keyboard starts in the
				// window it names, as after a swipe (without scrolling, unless
				// focus is already inside it). A plain load leaves focus be;
				// a workspace opened from another page gets it from the
				// provider.
				if (fromHydration && target && !resumed) {
					this.moveDomFocus(focused)
				}
			}
			this.save()
		}
		queueMicrotask(placeStrip)
		for (const id of Object.keys(this.entering))
			this.watch(id)

		this.mounted.detach = this.listen(strip)
		this.save()
		this.checkManifest()
	}

	unmountWorkspace(strip: HTMLElement) {
		const mounted = this.mounted
		if (!mounted || mounted.strip !== strip) return
		this.save()
		const session = this.sessions.get(mounted.path)
		if (session) this.parked = { strip, session }
		mounted.detach()
		this.stopStrip()
		for (const id of [...this.watchers.keys()]) {
			this.cancelWatch(id)
		}
		this.mounted = null
		this.placedAt = null
		this.swipe = null
		this.followedFrom = undefined
		this.landing = null
		this.dropHover()
		this.wheel.reset()
		this.emit()
	}

	private save() {
		const mounted = this.mounted
		if (!mounted) return
		this.arrivedIn.set(mounted.path, new Set(this.arrived))
		this.sessions.set(mounted.path, {
			spawned: new Set(this.spawned),
			focusedId: this.focusedId,
			scrollLeft: this.placedAt ?? mounted.strip.scrollLeft,
			entering: { ...this.entering },
		})
	}

	get path() {
		return this.mounted?.path ?? null
	}

	focusedElement() {
		return this.focusedId
			? (this.registry.get(this.focusedId)?.el ?? null)
			: null
	}

	// --- focus and spawning --------------------------------------------------------

	/**
	 * Focus a window: spawn everything up to it (the ones before at once, it
	 * with its pop-in unless `instant`), scroll the strip to fit its column,
	 * move DOM focus to it, put it in the address and say so.
	 */
	focus(
		id: string,
		opts: {
			instant?: boolean
			/** Keep DOM focus where it is (it is already inside the window). */
			keepDom?: boolean
			/** An element inside the window to scroll to. */
			inner?: HTMLElement | null
			silent?: boolean
		} = {},
	) {
		const mounted = this.mounted
		const win = this.registry.get(id)
		if (!mounted || !win) return
		const index = this.order.indexOf(win)
		const motion = !opts.instant && !prefersReducedMotion()
		// Columns spawn whole (a column is never half there): everything up
		// to the end of the target's column. Earlier columns at once; the
		// target's own column with its pop-in.
		const column = columnOf(win.el)
		let first = index
		let last = index
		while (
			first > 0 &&
			column &&
			columnOf(this.order[first - 1].el) === column
		) {
			first--
		}
		while (
			last + 1 < this.order.length &&
			column &&
			columnOf(this.order[last + 1].el) === column
		) {
			last++
		}
		const spawning: string[] = []
		for (let i = 0; i <= last; i++) {
			const other = this.order[i]
			// Reached: it stays, whatever the screen's width does.
			this.arrived.delete(other.id)
			if (this.spawned.has(other.id)) continue
			this.spawned.add(other.id)
			if (motion && i >= first) {
				this.entering[other.id] = "run"
				spawning.push(other.id)
			}
		}
		const changed = this.focusedId !== id
		this.focusedId = id
		this.dropHover()
		// Rendered now, not on the next microtask: a column that was not
		// there (display: none) has no place in the strip to scroll to yet.
		this.commit()
		for (const spawned of spawning) this.watch(spawned)

		const fitColumn = () => {
			if (!column || column.getClientRects().length > 0) {
				this.scrollStripTo(this.fitFor(win.el), !motion)
			} else {
				// React could not render synchronously (called from inside
				// its own render): fit on the frame it has.
				requestAnimationFrame(() =>
					this.scrollStripTo(this.fitFor(win.el), !motion),
				)
			}
		}
		if (this.pointerDown) {
			// A click is in progress: moving the strip now would pull the
			// target out from under the pointer before the click lands.
			this.deferredFit = fitColumn
		} else {
			fitColumn()
		}
		if (opts.inner) this.scrollInside(opts.inner)
		if (!opts.keepDom) this.moveDomFocus(win)
		this.writeHash(win, index)
		if (changed && !opts.silent) {
			this.announce(
				`${win.title}, window ${index + 1} of ${this.order.length}`,
			)
		}
		this.save()
	}

	/**
	 * DOM focus to the window, on the frame after React has shown it (a
	 * window that has just spawned is still hidden and inert until then),
	 * unless focus has moved on meanwhile.
	 */
	private moveDomFocus(win: Registered) {
		cancelAnimationFrame(this.focusFrame)
		this.focusFrame = requestAnimationFrame(() => {
			if (this.focusedId !== win.id) return
			if (win.el.contains(document.activeElement)) return
			win.el.focus({ preventScroll: true })
		})
	}

	/** Next or previous window, from the focused one (also when the mouse made it so). */
	step(dir: 1 | -1) {
		if (!this.mounted || this.order.length === 0) return
		const from = this.focusedId
		const at = this.order.findIndex((w) => w.id === from)
		const next = Math.min(
			Math.max((at === -1 ? 0 : at) + dir, 0),
			this.order.length - 1,
		)
		if (next === at) return
		this.focus(this.order[next].id)
	}

	/** Spawn the next column after everything spawned, and go to it. */
	spawnNext() {
		const next = this.order.find(
			(w) => !this.spawned.has(w.id),
		)
		if (next) this.focus(next.id)
	}

	first() {
		const id = this.order[0]?.id
		if (id) this.focus(id)
	}

	last() {
		const id = this.order.at(-1)?.id
		if (id) this.focus(id)
	}

	/** The address follows focus: the first window is the bare path. */
	private writeHash(win: Registered, index: number) {
		const current = decodeHash(location.hash)
		// An old anchor inside this window (`#article-7`) stays as it is.
		if (current && current !== win.id) {
			const named = document.getElementById(current)
			if (named && win.el.contains(named)) return
		}
		const url = new URL(location.href)
		url.hash = index === 0 ? "" : win.id
		if (url.href !== location.href) {
			replaceAddress(url)
		}
		// The engine's own writes are not news to afterRouterRender.
		this.lastHash = location.hash
	}

	/** The window (and element inside it) an address hash names. */
	private hashTarget(hash: string) {
		if (!hash) return null
		const named = document.getElementById(hash)
		const holder = named?.closest<HTMLElement>(
			"[data-strip-window]",
		)
		if (
			!named ||
			!holder ||
			!this.registry.has(holder.id)
		) {
			return null
		}
		return {
			id: holder.id,
			inner: named === holder ? null : named,
		}
	}

	private lastHash =
		typeof location === "undefined" ? "" : location.hash

	/**
	 * After the router renders a navigation: put the strip back where the
	 * engine had it (the router's scroll restoration may have moved it) and
	 * follow the address's hash. On a page that is not a strip, scroll to the
	 * hash's element (the router's own hash scrolling is off).
	 */
	afterRouterRender() {
		const hash = location.hash
		const changed = hash !== this.lastHash
		this.lastHash = hash
		const strip = this.mounted?.strip
		if (strip) {
			if (
				!this.animating &&
				this.placedAt !== null &&
				Math.abs(strip.scrollLeft - this.placedAt) >= 1
			) {
				strip.scrollLeft = this.placedAt
			}
			if (changed) this.followHash()
			return
		}
		if (changed && hash) {
			document
				.getElementById(decodeHash(hash))
				?.scrollIntoView({ block: "start" })
		}
	}

	/** The address changed (a link, the back button, an edited hash). */
	followHash(instant = false) {
		if (!this.mounted) return false
		const hash = decodeHash(location.hash)
		// The bare path is the first window (as the engine writes it).
		const first = this.order[0]
		const target = hash
			? this.hashTarget(hash)
			: first
				? { id: first.id, inner: null }
				: null
		if (!target) return false
		if (target.id === this.focusedId && !target.inner) {
			return true
		}
		this.focus(target.id, { instant, inner: target.inner })
		return true
	}

	private scrollInside(el: HTMLElement) {
		const win = el.closest<HTMLElement>(
			"[data-strip-window]",
		)
		if (!win) return
		const margin =
			Number.parseFloat(
				getComputedStyle(el).scrollMarginTop,
			) || 0
		const top =
			el.getBoundingClientRect().top -
			win.getBoundingClientRect().top +
			win.scrollTop -
			margin
		win.scrollTo({ top: Math.max(0, top) })
	}

	// --- spawn completion ----------------------------------------------------------

	/** A spawning window is open once everything it animates has played. */
	private watch(id: string) {
		this.cancelWatch(id)
		const win = this.registry.get(id)
		if (!win) return
		let done = false
		const finish = () => {
			if (done) return
			done = true
			this.watchers.delete(id)
			window.clearTimeout(timer)
			if (!(id in this.entering)) return
			const mode = this.entering[id]
			delete this.entering[id]
			this.save()
			this.emit()
			if (mode === "boot") this.hintStrip()
		}
		// Generous: the pop-in is a fifth of a second.
		const timer = window.setTimeout(finish, 4000)
		const frame = requestAnimationFrame(() => {
			const running = win.el
				.getAnimations({ subtree: true })
				.filter(
					(animation) =>
						animation.effect?.getTiming().iterations !==
						Number.POSITIVE_INFINITY,
				)
			Promise.allSettled(
				running.map((animation) => animation.finished),
			).then(finish)
		})
		this.watchers.set(id, () => {
			done = true
			cancelAnimationFrame(frame)
			window.clearTimeout(timer)
		})
	}

	/**
	 * Under a finger, once the page load's first window has popped in: the
	 * strip leans over for a moment and shows the edge of the next window,
	 * so it is plain there is more to the right. Once a visit, and never if
	 * the strip has been moved already.
	 */
	private hintStrip() {
		const strip = this.mounted?.strip
		if (
			!strip ||
			!touchStrip() ||
			prefersReducedMotion() ||
			this.order.length < 2 ||
			strip.scrollLeft > 1 ||
			// Every column is on screen already (it arrived with them).
			strip.scrollWidth - strip.clientWidth < 1
		) {
			return
		}
		try {
			if (sessionStorage.getItem(HINTED)) return
			sessionStorage.setItem(HINTED, "1")
		} catch {
			// No storage (private mode): the hint is harmless twice.
		}
		strip.dataset.hint = ""
		const ac = new AbortController()
		const clear = () => {
			delete strip.dataset.hint
			ac.abort()
		}
		// Its own animation's end, not one bubbling up from a window.
		strip.addEventListener(
			"animationend",
			(event) => {
				if (event.animationName === "strip-hint") clear()
			},
			{ signal: ac.signal },
		)
		strip.addEventListener("touchstart", clear, {
			passive: true,
			signal: ac.signal,
		})
	}

	private cancelWatch(id: string) {
		this.watchers.get(id)?.()
		this.watchers.delete(id)
	}

	// --- the lead columns -----------------------------------------------------------

	/**
	 * The lead windows (`Column` data-lead) whose columns fit the screen
	 * together with the first, as the page's CSS lays them out now (it may
	 * widen them per screen). A column not in the layout (not spawned:
	 * display: none) is laid out for the measurement and put back in the
	 * same task, so nothing of it paints. Empty under 64rem. On mount and on
	 * a new width only.
	 */
	private fittingLead(strip: HTMLElement): Set<string> {
		const fits = new Set<string>()
		const lead = this.order.filter((w) => w.lead)
		if (lead.length === 0 || !arriveTogether()) return fits
		const columns: HTMLElement[] = []
		for (const w of [this.order[0], ...lead]) {
			const column = columnOf(w.el) as HTMLElement | null
			if (column && !columns.includes(column))
				columns.push(column)
		}
		const hidden = columns.filter(
			(column) => column.getClientRects().length === 0,
		)
		for (const column of hidden)
			column.style.display = "flex"
		const left =
			strip.getBoundingClientRect().left - strip.scrollLeft
		const ends = columns.map(
			(column) =>
				column.getBoundingClientRect().right - left,
		)
		for (const column of hidden)
			column.style.removeProperty("display")
		const fitting = new Set(
			columns.slice(
				0,
				fittingColumns(
					ends,
					strip.clientWidth,
					this.gutter(strip),
				),
			),
		)
		for (const w of lead) {
			if (fitting.has(columnOf(w.el) as HTMLElement))
				fits.add(w.id)
		}
		return fits
	}

	/** Arrived lead windows that no longer fit leave (`leavingLead`). True if any did. */
	private leaveUnfit(fits: ReadonlySet<string>) {
		const columns: Element[] = []
		const leaving = leavingLead({
			ids: this.order.map((w) => w.id),
			columns: this.order.map((w) => {
				const column = columnOf(w.el) ?? w.el
				if (!columns.includes(column)) columns.push(column)
				return columns.indexOf(column)
			}),
			fits,
			spawned: this.spawned,
			arrived: this.arrived,
			focusedId: this.focusedId,
		})
		for (const id of leaving) {
			this.spawned.delete(id)
			this.arrived.delete(id)
			delete this.entering[id]
			this.cancelWatch(id)
		}
		return leaving.length > 0
	}

	// --- the strip -----------------------------------------------------------------

	/** The strip's columns that are there (a column not spawned yet is display: none). */
	private columns() {
		const strip = this.mounted?.strip
		if (!strip) return []
		return Array.from(
			strip.querySelectorAll<HTMLElement>(
				":scope > .column",
			),
		).filter((col) => col.getClientRects().length > 0)
	}

	private gutter(strip: HTMLElement) {
		return (
			Number.parseFloat(
				getComputedStyle(strip).paddingLeft,
			) || 0
		)
	}

	/** Where the strip goes to show this window's column whole. */
	private fitFor(el: HTMLElement, from?: number) {
		const strip = this.mounted?.strip
		const col = el.closest<HTMLElement>(".column")
		if (!strip || !col) return 0
		return fitScroll({
			scroll: from ?? this.placedAt ?? strip.scrollLeft,
			view: strip.clientWidth,
			col: {
				start: col.offsetLeft,
				end: col.offsetLeft + col.offsetWidth,
			},
			gutter: this.gutter(strip),
			max: strip.scrollWidth - strip.clientWidth,
		})
	}

	/** Put the strip somewhere at once. */
	private place(left: number) {
		const strip = this.mounted?.strip
		if (!strip) return
		this.stopStrip()
		this.placedAt = left
		strip.scrollLeft = left
	}

	/**
	 * Scroll the strip (focus moves): one rAF loop on scrollLeft, on the
	 * ease-out curve of timing.ts, snapping off while it runs. Retargets from
	 * wherever it is if a new move comes mid-way.
	 */
	private scrollStripTo(to: number, instant: boolean) {
		const strip = this.mounted?.strip
		if (!strip) return
		const from = strip.scrollLeft
		if (instant || Math.abs(to - from) < 1) {
			this.place(to)
			return
		}
		cancelAnimationFrame(this.frame)
		this.animating = true
		this.placedAt = to
		strip.dataset.moving = ""
		// The move starts on the frame that shows it: a frame that took long
		// to arrive (a window spawning into it) is not time the strip has
		// already travelled.
		const called = performance.now()
		let start = 0
		const tick = (now: number) => {
			if (!start) start = Math.max(called, now - 32)
			const p = Math.min(
				1,
				Math.max(0, (now - start) / STRIP_MS),
			)
			strip.scrollLeft = from + (to - from) * easeStrip(p)
			if (p < 1) {
				this.frame = requestAnimationFrame(tick)
			} else {
				this.frame = 0
				this.settle()
			}
		}
		this.frame = requestAnimationFrame(tick)
	}

	private stopStrip() {
		if (this.frame) cancelAnimationFrame(this.frame)
		this.frame = 0
		if (this.animating) this.settle()
	}

	private settle() {
		this.animating = false
		const strip = this.mounted?.strip
		if (strip) delete strip.dataset.moving
	}

	// --- input ----------------------------------------------------------------------

	/** Listeners on the strip and the document while a workspace is mounted. */
	private listen(strip: HTMLElement) {
		const ac = new AbortController()
		const { signal } = ac
		const passive = { passive: true, signal }

		strip.addEventListener("wheel", this.onWheel, {
			passive: false,
			signal,
		})
		strip.addEventListener("focusin", this.onFocusIn, {
			signal,
		})
		strip.addEventListener("click", this.onClick, {
			signal,
		})
		strip.addEventListener("scroll", this.onScroll, passive)
		if (supportsSnapChanging()) {
			strip.addEventListener(
				"scrollsnapchanging",
				this.onSnapChanging,
				passive,
			)
		}
		if (supportsScrollEnd()) {
			strip.addEventListener(
				"scrollend",
				this.onScrollEnd,
				passive,
			)
		}
		// A finger on the strip takes it over from the engine. Past the last
		// spawned column there is nothing to swipe to (the strip ends there),
		// so a sideways swipe that starts at the end spawns the next column
		// and brings it in, as the wheel does at an edge.
		let touch: {
			x: number
			y: number
			dx: number
			dy: number
			atEnd: boolean
			inner: boolean
			/** Two samples of the finger, some 30ms apart: its speed at release. */
			was: { x: number; t: number }
			now: { x: number; t: number }
		} | null = null
		const atEnd = () =>
			strip.scrollLeft >=
			strip.scrollWidth - strip.clientWidth - 1
		strip.addEventListener(
			"touchstart",
			(event) => {
				this.stopStrip()
				const point = event.touches[0]
				touch =
					event.touches.length === 1 && point
						? {
								x: point.clientX,
								y: point.clientY,
								dx: 0,
								dy: 0,
								atEnd: atEnd(),
								inner: canScrollFrom(
									event.target as Element,
									"x",
									1,
									strip,
								),
								was: {
									x: point.clientX,
									t: event.timeStamp,
								},
								now: {
									x: point.clientX,
									t: event.timeStamp,
								},
							}
						: null
			},
			passive,
		)
		strip.addEventListener(
			"touchmove",
			(event) => {
				const point = event.touches[0]
				if (!touch || !point) return
				touch.dx = point.clientX - touch.x
				touch.dy = point.clientY - touch.y
				if (event.timeStamp - touch.now.t >= 30) {
					touch.was = touch.now
					touch.now = {
						x: point.clientX,
						t: event.timeStamp,
					}
				}
				// A sideways swipe with nowhere for the strip to go would
				// become the browser's back/forward gesture (CSS overscroll
				// rules don't stop it everywhere): keep it on the desktop.
				const sideways =
					Math.abs(touch.dx) > Math.abs(touch.dy)
				const pastStart =
					touch.dx > 0 && strip.scrollLeft <= 0
				const pastEnd = touch.dx < 0 && atEnd()
				if (
					event.cancelable &&
					sideways &&
					(pastStart || pastEnd) &&
					!canScrollFrom(
						event.target as Element,
						"x",
						touch.dx > 0 ? -1 : 1,
						strip,
					)
				) {
					event.preventDefault()
				}
			},
			{ passive: false, signal },
		)
		strip.addEventListener(
			"touchend",
			(event) => {
				const swipe = touch
				touch = null
				if (
					swipe &&
					!swipe.inner &&
					Math.abs(swipe.dx) > Math.abs(swipe.dy) &&
					// A finger that stopped before lifting is not a flick.
					event.timeStamp - swipe.now.t < 100 &&
					swipe.now.t > swipe.was.t
				) {
					this.flickLanding(
						strip,
						(swipe.now.x - swipe.was.x) /
							(swipe.now.t - swipe.was.t),
					)
				}
				if (
					!swipe ||
					swipe.inner ||
					!swipe.atEnd ||
					!atEnd() ||
					swipe.dx > -SWIPE_THRESHOLD ||
					Math.abs(swipe.dx) < 1.5 * Math.abs(swipe.dy)
				) {
					return
				}
				this.spawnNext()
			},
			passive,
		)
		strip.addEventListener(
			"touchcancel",
			() => {
				touch = null
			},
			passive,
		)
		document.addEventListener(
			"pointerdown",
			() => {
				this.pointerDown = true
			},
			{ capture: true, passive: true, signal },
		)
		const release = () => {
			this.pointerDown = false
			const fit = this.deferredFit
			this.deferredFit = null
			// After the click this pointerup belongs to.
			if (fit) window.setTimeout(fit, 0)
		}
		document.addEventListener("pointerup", release, {
			capture: true,
			passive: true,
			signal,
		})
		document.addEventListener("pointercancel", release, {
			capture: true,
			passive: true,
			signal,
		})
		// The mouse moving over a window focuses it. Only real mouse
		// movement counts: a still pointer that content scrolls under
		// gets events at the same place, which `hoverAfter` ignores. Into a
		// frame (a map) or off the page the document sees only a pointerout
		// with no element to go to: what is at that point decides (nothing,
		// off the page).
		document.addEventListener(
			"pointermove",
			(event) => {
				if (event.pointerType !== "mouse") return
				this.pointerHover({
					kind: "move",
					x: event.clientX,
					y: event.clientY,
					window: this.windowOf(event.target as Element),
					moving: this.animating || this.swipe !== null,
				})
			},
			passive,
		)
		// A click inside a frame (a map) never reaches this page: the window
		// loses focus to the frame instead. Its window is the focused one.
		window.addEventListener(
			"blur",
			() => {
				const frame = document.activeElement
				if (!(frame instanceof HTMLIFrameElement)) return
				const id = this.windowOf(frame)
				if (!id) return
				if (id !== this.focusedId) {
					this.focus(id, { keepDom: true })
				}
			},
			passive,
		)
		document.addEventListener(
			"pointerout",
			(event) => {
				if (event.pointerType !== "mouse") return
				// Onto a frame in this page (a map): the frame takes the
				// moves from here on, so this is the crossing onto its
				// window.
				if (
					event.relatedTarget instanceof HTMLIFrameElement
				) {
					this.pointerHover({
						kind: "move",
						x: event.clientX,
						y: event.clientY,
						window: this.windowOf(event.relatedTarget),
					})
					return
				}
				if (event.relatedTarget !== null) return
				const under = document.elementFromPoint(
					event.clientX,
					event.clientY,
				)
				this.pointerHover(
					under
						? {
								kind: "move",
								x: event.clientX,
								y: event.clientY,
								window: this.windowOf(under),
							}
						: {
								kind: "leave",
								x: event.clientX,
								y: event.clientY,
							},
				)
			},
			passive,
		)
		window.addEventListener("keydown", this.onKeyDown, {
			signal,
		})
		window.addEventListener(
			"hashchange",
			() => {
				this.lastHash = location.hash
				this.followHash()
			},
			{ signal },
		)

		// A new width (a resize, a phone turned): the focused column fits
		// again. Where the columns the workspace arrives with now fit
		// beside the first, they come in (simply there), as they would
		// have on a load at this width; where ones that arrived no longer
		// do, they leave again (unless focus has reached them).
		let width = strip.clientWidth
		const observer = new ResizeObserver(() => {
			if (strip.clientWidth === width) return
			width = strip.clientWidth
			const fits = this.fittingLead(strip)
			let changed = false
			for (const w of this.order) {
				if (!fits.has(w.id) || this.spawned.has(w.id))
					continue
				this.spawned.add(w.id)
				this.arrived.add(w.id)
				changed = true
			}
			if (this.leaveUnfit(fits)) changed = true
			if (changed) {
				this.spawnWholeColumns()
				this.commit()
				this.save()
			}
			const focused = this.focusedElement()
			if (focused) this.place(this.fitFor(focused))
		})
		observer.observe(strip)

		return () => {
			ac.abort()
			observer.disconnect()
			window.clearTimeout(this.scrollEndTimer)
		}
	}

	private onWheel = (event: WheelEvent) => {
		const strip = this.mounted?.strip
		if (
			!strip ||
			this.snap.launcherOpen ||
			event.ctrlKey ||
			event.defaultPrevented
		) {
			return
		}
		let { dx, dy } = wheelPixels(
			event.deltaX,
			event.deltaY,
			event.deltaMode,
			strip.clientHeight,
		)
		if (event.shiftKey && dx === 0) {
			dx = dy
			dy = 0
		}
		const target = event.target as Element
		const verdict = this.wheel.input(
			event.timeStamp,
			dx,
			dy,
			(axis, dir) =>
				canScrollFrom(target, axis, dir, strip),
			isDetent(
				event as WheelEvent & { wheelDeltaY?: number },
			),
		)
		if (verdict.kind === "native") return
		event.preventDefault()
		if (verdict.kind === "step") this.step(verdict.dir)
	}

	private onFocusIn = (event: FocusEvent) => {
		const target = event.target as HTMLElement
		const win = target.closest<HTMLElement>(
			"[data-strip-window]",
		)
		if (
			!win ||
			win.id === this.focusedId ||
			!this.spawned.has(win.id)
		) {
			return
		}
		// Tab (or a click) into another window: it takes focus, DOM focus
		// stays where it landed.
		this.focus(win.id, { keepDom: true })
	}

	/**
	 * A link to a window or an anchor on this page (`<a href="#events">`):
	 * the engine goes there with its own motion instead of the browser's
	 * jump (which would scroll the strip and the window at once).
	 */
	private onClick = (event: MouseEvent) => {
		if (
			event.defaultPrevented ||
			event.button !== 0 ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		) {
			return
		}
		const link = (event.target as Element).closest(
			"a[href]",
		)
		if (
			!(link instanceof HTMLAnchorElement) ||
			(link.target && link.target !== "_self") ||
			link.hasAttribute("download")
		) {
			return
		}
		const url = new URL(link.href)
		if (
			!url.hash ||
			url.origin !== location.origin ||
			url.pathname !== location.pathname ||
			url.search !== location.search
		) {
			return
		}
		const target = this.hashTarget(decodeHash(url.hash))
		if (!target) return
		event.preventDefault()
		replaceAddress(url)
		this.lastHash = location.hash
		this.focus(target.id, { inner: target.inner })
	}

	private onScroll = () => {
		const strip = this.mounted?.strip
		if (!strip || this.animating) return
		const left = strip.scrollLeft
		if (
			this.placedAt !== null &&
			Math.abs(left - this.placedAt) < 1
		) {
			return
		}
		this.spawnInView(strip, left)
		this.followInView(strip, left)
		// The strip is moving under the mouse: what it is over is unknown.
		this.dropHover()
		// Someone else moved the strip: a swipe, Tab's scroll-into-view,
		// find in page. Where it comes to rest decides the focus.
		this.swipe ??= { from: this.placedAt ?? left }
		this.placedAt = null
		if (!supportsScrollEnd()) {
			window.clearTimeout(this.scrollEndTimer)
			this.scrollEndTimer = window.setTimeout(
				this.onScrollEnd,
				140,
			)
		}
	}

	/**
	 * Under a finger every column is already in the strip, whole: a window
	 * that comes half on screen is spawned there and then (it joins the
	 * taskbar and takes input), while the swipe is still landing, and so is
	 * everything before it. Nothing in it changes on screen.
	 */
	private spawnInView(strip: HTMLElement, left: number) {
		if (!touchStrip()) return
		const view = strip.clientWidth
		let reach = -1
		this.order.forEach((w, i) => {
			if (this.spawned.has(w.id)) return
			const col = columnOf(w.el) as HTMLElement | null
			if (!col) return
			const start = col.offsetLeft - left
			const shown =
				Math.min(start + col.offsetWidth, view) -
				Math.max(start, 0)
			if (shown >= Math.min(col.offsetWidth, view) / 2) {
				reach = i
			}
		})
		if (reach !== -1) this.spawnThrough(reach)
	}

	/** Spawn every window up to the one at `reach` in the order, as they are. */
	private spawnThrough(reach: number) {
		for (let i = 0; i <= reach; i++) {
			this.spawned.add(this.order[i].id)
		}
		this.spawnWholeColumns()
		this.commit()
		this.save()
	}

	/**
	 * Under a finger, focus follows the swipe: the accent border and the
	 * bar's pager move to the window the swipe is going to, while the strip
	 * is still on its way there, not when it comes to rest. Where that is
	 * known ahead (`landing`: the browser's pending snap target, or the way a
	 * flick was thrown) it is that column from the moment it is known; until
	 * then it is the column that fills the screen's middle. Only what is
	 * drawn moves (`focusedId`); the address, DOM focus and the announcement
	 * wait for the rest (`onScrollEnd`). Only where a column is the screen:
	 * with several columns side by side, where the strip rests decides.
	 */
	private followInView(strip: HTMLElement, left: number) {
		if (!touchStrip() || this.landing) return
		const mid = left + strip.clientWidth / 2
		const column = this.columns().find(
			(col) =>
				col.offsetLeft <= mid &&
				mid < col.offsetLeft + col.offsetWidth,
		)
		if (column) this.followTo(strip, column)
	}

	private followTo(
		strip: HTMLElement,
		column: HTMLElement,
	) {
		// A column is the screen even with the next one peeking in beside it.
		if (column.offsetWidth < strip.clientWidth * 0.8) return
		const focused = this.focusedElement()
		if (focused && column.contains(focused)) return
		// A column the swipe is going to before it is half on screen: its
		// windows are there (and in the taskbar) from now.
		let reach = -1
		this.order.forEach((w, i) => {
			if (column.contains(w.el)) reach = i
		})
		if (
			reach !== -1 &&
			!this.spawned.has(this.order[reach].id)
		) {
			this.spawnThrough(reach)
		}
		const first = this.order.find(
			(w) =>
				this.spawned.has(w.id) && column.contains(w.el),
		)
		if (!first) return
		if (this.followedFrom === undefined) {
			this.followedFrom = this.focusedId
		}
		this.focusedId = first.id
		this.dropHover()
		this.emit()
	}

	/**
	 * The browser has picked the column the swipe will snap to (it says so
	 * as the finger drags, and again with the fling's target the moment the
	 * finger lifts): focus goes there now.
	 */
	private onSnapChanging = (event: Event) => {
		const strip = this.mounted?.strip
		if (!strip || this.animating || !touchStrip()) return
		const target = (
			event as Event & { snapTargetInline?: Element | null }
		).snapTargetInline
		const column = this.columns().find(
			(col) => col === target,
		)
		if (!column) return
		this.landing = column
		this.followTo(strip, column)
	}

	/**
	 * The finger lifted: one that leaves the strip moving fast enough throws
	 * it to the next column that way, so focus goes there as the fling
	 * starts (the browser names its snap target only once the strip is half
	 * way). A guess; where the strip really rests is settled in `onScrollEnd`.
	 * `velocity` is the finger's, px/ms: negative goes forward.
	 */
	private flickLanding(
		strip: HTMLElement,
		velocity: number,
	) {
		if (!touchStrip() || this.animating) return
		if (Math.abs(velocity) < FLICK_VELOCITY) return
		const left = strip.scrollLeft
		const max = strip.scrollWidth - strip.clientWidth
		const columns = this.columns()
		const column =
			velocity < 0
				? columns.find(
						(col) =>
							Math.min(col.offsetLeft, max) > left + 1,
					)
				: [...columns]
						.reverse()
						.find((col) => col.offsetLeft < left - 1)
		if (!column) return
		this.landing = column
		this.followTo(strip, column)
	}

	private onScrollEnd = () => {
		const strip = this.mounted?.strip
		const swipe = this.swipe
		this.swipe = null
		const followedFrom = this.followedFrom
		this.followedFrom = undefined
		this.landing = null
		if (!strip || !swipe || this.animating) return
		const left = strip.scrollLeft
		this.placedAt = left
		const columns = this.columns()
		const dir = Math.sign(left - swipe.from) as -1 | 0 | 1
		const at = arrivedColumn(
			columns.map(
				(col): Span => ({
					start: col.offsetLeft,
					end: col.offsetLeft + col.offsetWidth,
				}),
			),
			left,
			strip.clientWidth,
			dir,
		)
		const column = columns[at]
		if (!column) return this.save()
		const focused = this.focusedElement()
		if (
			focused &&
			column.contains(focused) &&
			followedFrom === undefined
		) {
			// Still on the focused column: just make it whole.
			this.scrollStripTo(
				this.fitFor(focused, left),
				prefersReducedMotion(),
			)
			return this.save()
		}
		const target = settledWindow(
			this.order.filter((w) => column.contains(w.el)),
			document.activeElement,
		)
		if (target) {
			// Focus followed the finger here already: from where it was when
			// the swipe began, this is the change to settle and announce.
			if (followedFrom !== undefined) {
				this.focusedId = followedFrom
			}
			// DOM focus comes along (without scrolling): it never stays in a
			// window the swipe left off screen. A control in the window that
			// arrived keeps it (moveDomFocus leaves focus inside the window).
			this.focus(target.id)
		}
	}

	private onKeyDown = (event: KeyboardEvent) => {
		if (
			!this.mounted ||
			this.snap.launcherOpen ||
			event.defaultPrevented ||
			event.ctrlKey ||
			event.altKey ||
			event.metaKey
		) {
			return
		}
		// A key sent to the window or the document (not from an element).
		const target =
			event.target instanceof HTMLElement
				? event.target
				: document.body
		if (isTextField(target)) return
		const key = event.key
		const down =
			key === "ArrowDown" ||
			key === "PageDown" ||
			(key === " " && !event.shiftKey)
		const up =
			key === "ArrowUp" ||
			key === "PageUp" ||
			(key === " " && event.shiftKey)
		// Letters are not keys of the desktop: they are typed at the focused
		// terminal's prompt (components/terminal/shell.ts).
		const right = key === "ArrowRight"
		const left = key === "ArrowLeft"
		if (key === " " && isControl(target)) return
		if ((left || right) && ownsArrows(target)) return
		if (
			(up || down) &&
			ownsArrows(target) &&
			key.startsWith("Arrow")
		)
			return

		if (key === "Home" || key === "End") {
			event.preventDefault()
			if (event.repeat) return
			const home = key === "Home"
			const edge = home ? this.order[0] : this.order.at(-1)
			const win = this.focusedElement()
			if (edge && win && edge.el === win) {
				// Already at the first (last) window, or it is the workspace's
				// only one: the top (end) of its text, as in a pager.
				const scroller =
					scrollableAncestor(
						scrollerFor(target, win) ?? win,
						"y",
						win,
					) ?? win
				scroller.scrollTo({
					top: home ? 0 : scroller.scrollHeight,
					behavior: prefersReducedMotion()
						? "auto"
						: "smooth",
				})
				return
			}
			if (home) this.first()
			else this.last()
			return
		}
		if (left || right) {
			const dir = right ? 1 : -1
			const from = scrollerFor(
				target,
				this.focusedElement(),
			)
			if (
				key.startsWith("Arrow") &&
				from &&
				canScrollFrom(from, "x", dir, this.mounted.strip)
			) {
				return
			}
			event.preventDefault()
			if (!event.repeat) this.step(dir)
			return
		}
		if (!up && !down) return
		const dir = down ? 1 : -1
		const win = this.focusedElement()
		const from = scrollerFor(target, win) ?? win
		if (
			from &&
			win &&
			canScrollFrom(from, "y", dir, this.mounted.strip)
		) {
			// The window still has text that way: read on.
			const native = win.contains(document.activeElement)
			if (native) return
			event.preventDefault()
			const page = key.startsWith("Page") || key === " "
			const scroller =
				scrollableAncestor(from, "y", win) ?? win
			scroller.scrollBy({
				top:
					dir * (page ? scroller.clientHeight * 0.85 : 64),
				behavior: prefersReducedMotion()
					? "auto"
					: "smooth",
			})
			return
		}
		event.preventDefault()
		if (!event.repeat) this.step(dir)
	}
}

// --- helpers ----------------------------------------------------------------------

/**
 * How a workspace comes up (pure; `DesktopEngine.plan` feeds it):
 * - a revisit (`session`) as it was left, plus what a deep link names;
 * - a deep link (`target`): everything up to it spawned at once, it focused;
 * - else its first window, focused, entering with the page load's boot
 *   (`boot`: a page load with motion) or simply there (opened from another
 *   page, or reduced motion).
 * `lead` (on a screen at least 64rem wide; empty under it): the windows of
 * the columns the workspace arrives with. They come with the first window
 * every time, as one: spawned, and entering as it does.
 */
export function planWorkspace({
	ids,
	session,
	target,
	lead,
	boot,
}: {
	ids: readonly string[]
	session: {
		spawned: ReadonlySet<string>
		focusedId: string | null
		scrollLeft: number
	} | null
	target: string | null
	lead: readonly string[]
	boot: boolean
}): {
	spawned: Set<string>
	focusedId: string | null
	scrollLeft: number
	entering: Record<string, EnterMode>
} {
	const upTo = (id: string) =>
		ids.slice(0, ids.indexOf(id) + 1)
	const first = ids[0]
	if (session) {
		const spawned = new Set(
			[...session.spawned].filter((id) => ids.includes(id)),
		)
		let focusedId =
			session.focusedId && ids.includes(session.focusedId)
				? session.focusedId
				: (first ?? null)
		if (target) {
			for (const id of upTo(target)) spawned.add(id)
			focusedId = target
		}
		if (first) spawned.add(first)
		for (const id of lead) spawned.add(id)
		return {
			spawned,
			focusedId,
			scrollLeft: session.scrollLeft,
			entering: {},
		}
	}
	if (target) {
		return {
			spawned: new Set([...upTo(target), ...lead]),
			focusedId: target,
			scrollLeft: 0,
			entering: {},
		}
	}
	if (!first) {
		return {
			spawned: new Set(),
			focusedId: null,
			scrollLeft: 0,
			entering: {},
		}
	}
	const arriving = [...new Set([first, ...lead])]
	return {
		spawned: new Set(arriving),
		focusedId: first,
		scrollLeft: 0,
		// Opened from another page, the workspace comes up whole: the page
		// change is its entrance, and nothing in it pops in.
		entering: boot
			? Object.fromEntries(
					arriving.map((id) => [id, "boot" as const]),
				)
			: {},
	}
}

/**
 * The screen narrowed: the lead windows that leave the strip again, last
 * first. One leaves when it no longer fits beside the first column
 * (`fits`), is open only because the workspace arrived with it
 * (`arrived`), and is in a column after the focused window's (`columns`:
 * each window's column, in strip order); the run stops at the first
 * window open for another reason, so no open window is ever left past a
 * hole. The first column never leaves.
 */
export function leavingLead({
	ids,
	columns,
	fits,
	spawned,
	arrived,
	focusedId,
}: {
	ids: readonly string[]
	columns: readonly number[]
	fits: ReadonlySet<string>
	spawned: ReadonlySet<string>
	arrived: ReadonlySet<string>
	focusedId: string | null
}): string[] {
	const focusAt = focusedId ? ids.indexOf(focusedId) : -1
	const keep = Math.max(
		columns[0] ?? 0,
		columns[focusAt] ?? 0,
	)
	const leaving: string[] = []
	for (let i = ids.length - 1; i >= 0; i--) {
		const id = ids[i]
		if (columns[i] <= keep) break
		if (!spawned.has(id)) continue
		if (!arrived.has(id) || fits.has(id)) break
		leaving.push(id)
	}
	return leaving
}

/** Where the mouse is, for hover. */
export type Hover = {
	/** The spawned strip window the mouse has just moved over (null: none). The engine focuses it and clears this. */
	id: string | null
	/**
	 * The window the mouse is over as last seen (null: none; undefined: not
	 * known, since the page loaded or the strip moved under it).
	 */
	over: string | null | undefined
	/** Where the mouse was when last handled (null: not yet). */
	at: { x: number; y: number } | null
}

export const NO_HOVER: Hover = {
	id: null,
	over: undefined,
	at: null,
}

export type HoverInput =
	/**
	 * The mouse at a point, over a spawned window or none (a gap, the bar).
	 * `moving`: the strip is moving under it.
	 */
	| {
			kind: "move"
			x: number
			y: number
			window: string | null
			moving?: boolean
	  }
	/** The mouse left the page. */
	| { kind: "leave"; x: number; y: number }
	/** Position focus was set, or the strip moved, by something other than the mouse moving. */
	| { kind: "focus" }

/**
 * The window the mouse made active, after an input (pure; the engine feeds
 * it real mouse events only, never touch or pen). The mouse **moving** over
 * a window makes it active: going onto it, and moving about inside it too,
 * so a window the keys or the wheel moved focus away from is taken back by
 * the next move of the mouse over it. Only real movement counts: an event
 * at the same place as the last (content scrolling under a still mouse),
 * events while the strip moves, and the first event since the page loaded
 * (where the mouse was is not known) only record where the mouse is. Over
 * a gap, the bar or off the page nothing changes.
 */
export function hoverAfter(
	hover: Hover,
	input: HoverInput,
): Hover {
	if (input.kind === "focus") {
		return hover.id === null && hover.over === undefined
			? hover
			: { id: null, over: undefined, at: hover.at }
	}
	const at = { x: input.x, y: input.y }
	if (input.kind === "leave") {
		return { id: null, over: null, at }
	}
	if (input.moving) {
		return { id: hover.id, over: undefined, at }
	}
	const moved =
		hover.at !== null &&
		(hover.at.x !== input.x || hover.at.y !== input.y)
	if (!moved) {
		return hover.over === input.window && hover.at !== null
			? hover
			: { id: hover.id, over: input.window, at }
	}
	if (input.window === null) {
		return { id: hover.id, over: null, at }
	}
	return { id: input.window, over: input.window, at }
}

/** Whether a snapshot's window list still says what the engine has. */
export function sameWindows(
	list: readonly WindowInfo[] | undefined,
	order: readonly { id: string; title: string }[],
	spawned: ReadonlySet<string>,
) {
	if (!list || list.length !== order.length) return false
	return list.every(
		(win, i) =>
			win.id === order[i].id &&
			win.title === order[i].title &&
			win.spawned === spawned.has(win.id),
	)
}

/** Shallow equality of two records. */
export function sameRecord<T>(
	a: Readonly<Record<string, T>> | undefined,
	b: Readonly<Record<string, T>>,
) {
	if (!a) return false
	const keys = Object.keys(a)
	return (
		keys.length === Object.keys(b).length &&
		keys.every((key) => key in b && a[key] === b[key])
	)
}

/**
 * Where a swipe comes to rest on a column: the window in it that holds DOM
 * focus already (a control tapped in it), else its first window.
 */
export function settledWindow<
	W extends { el: { contains(other: unknown): boolean } },
>(windows: readonly W[], active: unknown): W | undefined {
	return (
		windows.find(
			(w) => active != null && w.el.contains(active),
		) ?? windows[0]
	)
}

/** `scrollend` (where missing, a short silence after the last scroll stands in). */
/** A finger leaving the strip at this speed (px/ms) throws it to the next column. */
const FLICK_VELOCITY = 0.4

/** The browser tells which column a scroll will snap to, before it gets there. */
function supportsSnapChanging(): boolean {
	return (
		typeof window !== "undefined" &&
		"onscrollsnapchanging" in window
	)
}

function supportsScrollEnd(): boolean {
	return "onscrollend" in (window as object)
}

const TEXT_INPUT_TYPES = new Set([
	"button",
	"checkbox",
	"color",
	"file",
	"image",
	"radio",
	"range",
	"reset",
	"submit",
])

function isTextField(el: HTMLElement) {
	if (el.isContentEditable) return true
	if (el instanceof HTMLTextAreaElement) return true
	if (el instanceof HTMLSelectElement) return true
	if (el instanceof HTMLInputElement) {
		return !TEXT_INPUT_TYPES.has(el.type)
	}
	const role = el.getAttribute("role")
	return role === "textbox" || role === "searchbox"
}

/** Space activates these. */
function isControl(el: HTMLElement) {
	return (
		el.closest(
			'a[href], button, summary, input, select, textarea, label, [role="button"], [role="link"], [role="checkbox"], [role="switch"], [role="tab"], [role="menuitem"], [role="option"]',
		) !== null
	)
}

/** These use the arrow keys themselves. */
function ownsArrows(el: HTMLElement) {
	return (
		el.closest(
			'input, select, textarea, [role="listbox"], [role="menu"], [role="menubar"], [role="tablist"], [role="radiogroup"], [role="slider"], [role="spinbutton"], [role="tree"], [role="grid"], [role="combobox"]',
		) !== null
	)
}

/** The strip column an element is in. */
function columnOf(el: Element) {
	return el.closest(".column")
}

/** Where keyboard scrolling starts: the focused element if it is in the window, else the window. */
function scrollerFor(
	target: HTMLElement,
	win: HTMLElement | null,
) {
	if (win?.contains(target)) return target
	return win
}

function scrollsOn(el: Element, axis: Axis) {
	const style = getComputedStyle(el)
	const overflow =
		axis === "y" ? style.overflowY : style.overflowX
	if (overflow !== "auto" && overflow !== "scroll")
		return false
	return axis === "y"
		? el.scrollHeight > el.clientHeight + 1
		: el.scrollWidth > el.clientWidth + 1
}

/** Whether `el` can move further that way (both scroll origins handled). */
function hasRoom(el: Element, axis: Axis, dir: 1 | -1) {
	if (axis === "y") {
		return dir > 0
			? el.scrollTop + el.clientHeight < el.scrollHeight - 1
			: el.scrollTop > 1
	}
	const max = el.scrollWidth - el.clientWidth
	const style = getComputedStyle(el)
	const fromRight =
		(style.direction === "rtl") !==
		style.flexDirection.endsWith("reverse")
	// Position from the left edge, 0..max, whichever side scrolling starts.
	const pos = fromRight
		? max + el.scrollLeft
		: el.scrollLeft
	return dir > 0 ? pos < max - 1 : pos > 1
}

/** The nearest scroll container on that axis between `from` and `stop`. */
function scrollableAncestor(
	from: Element,
	axis: Axis,
	stop: Element,
) {
	for (
		let el: Element | null = from;
		el && el !== stop.parentElement;
		el = el.parentElement
	) {
		if (scrollsOn(el, axis)) return el as HTMLElement
		if (el === stop) break
	}
	return null
}

/**
 * Whether a scroll that way from `from` would move something inside the
 * strip (not the strip itself): any scroll container between them with
 * room left, as the browser would chain it.
 */
export function canScrollFrom(
	from: Element,
	axis: Axis,
	dir: 1 | -1,
	strip: Element,
) {
	for (
		let el: Element | null = from;
		el && el !== strip;
		el = el.parentElement
	) {
		if (scrollsOn(el, axis) && hasRoom(el, axis, dir)) {
			return true
		}
	}
	return false
}

/**
 * When a spawning window starts popping in, in ms from the moment it is
 * told to spawn (for the boot, from first paint). Its command and output
 * are there with it.
 */
export function enterAt(mode: EnterMode | null): number {
	return mode === "boot" ? BOOT_MS : 0
}

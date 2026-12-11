import { describe, expect, it } from "vitest"
import { WINDOWS } from "#/lib/windows"
import {
	bootRender,
	cwdOf,
	enterAt,
	type Hover,
	hoverAfter,
	leavingLead,
	NO_HOVER,
	planWorkspace,
	sameRecord,
	sameWindows,
	settledWindow,
} from "./engine"
import { BOOT_MS } from "./timing"

describe("enterAt", () => {
	it("boots after first paint; a step, or a window shown at once, at once", () => {
		expect(enterAt("boot")).toBe(BOOT_MS)
		expect(enterAt("run")).toBe(0)
		expect(enterAt(null)).toBe(0)
	})
})

describe("bootRender", () => {
	const ids = (WINDOWS["/"] ?? []).map((w) => w.id)

	it("boots the manifest's first window and arms the rest", () => {
		const first = bootRender("/", ids[0])
		expect(first).toMatchObject({
			enter: "run",
			mode: "boot",
			focused: true,
			index: 0,
			count: ids.length,
			inert: false,
		})
		const second = bootRender("/", ids[1])
		expect(second).toMatchObject({
			enter: "armed",
			mode: null,
			focused: false,
			index: 1,
			inert: false,
		})
	})
})

describe("bootRender, with columns the workspace arrives with", () => {
	const ids = (WINDOWS["/account"] ?? []).map((w) => w.id)

	it("boots every window of the leading columns with the first, in the first paint", () => {
		expect(
			bootRender("/account", ids[0], true),
		).toMatchObject({
			enter: "run",
			mode: "boot",
			focused: true,
		})
		for (const id of ids.slice(1)) {
			expect(
				bootRender("/account", id, true),
			).toMatchObject({
				enter: "run",
				mode: "boot",
				focused: false,
				inert: false,
			})
		}
	})

	it("arms a window that is not in them", () => {
		expect(bootRender("/account", ids[1])).toMatchObject({
			enter: "armed",
			mode: null,
		})
	})

	it("matches the manifest's lead marks for the pages that arrive together", () => {
		const lead = (path: string) =>
			(WINDOWS[path] ?? [])
				.filter((w) => w.lead)
				.map((w) => w.id)
		expect(lead("/account")).toEqual([
			"account-username",
			"account-request",
		])
		expect(lead("/contact")).toEqual(["contact-where"])
		expect(lead("/events")).toEqual(["archive"])
		for (const path of [
			"/",
			"/committee",
			"/constitution",
			"404",
		]) {
			expect(lead(path)).toEqual([])
		}
	})
})

describe("planWorkspace (how a workspace comes up)", () => {
	const ids = ["get", "username", "request", "later"]
	const lead = ["get", "username", "request"]

	it("a page load arrives with its leading columns, all booting, the first focused", () => {
		const plan = planWorkspace({
			ids,
			session: null,
			target: null,
			lead,
			boot: true,
		})
		expect([...plan.spawned]).toEqual(lead)
		expect(plan.focusedId).toBe("get")
		expect(plan.entering).toEqual({
			get: "boot",
			username: "boot",
			request: "boot",
		})
	})

	it("under 64rem (no lead) it is the first window alone, as before", () => {
		const plan = planWorkspace({
			ids,
			session: null,
			target: null,
			lead: [],
			boot: true,
		})
		expect([...plan.spawned]).toEqual(["get"])
		expect(plan.entering).toEqual({ get: "boot" })
	})

	it("reduced motion, or a workspace opened from another page: all simply there", () => {
		const plan = planWorkspace({
			ids,
			session: null,
			target: null,
			lead,
			boot: false,
		})
		expect([...plan.spawned]).toEqual(lead)
		expect(plan.entering).toEqual({})
	})

	it("a deep link to a later window: everything up to it and the leading columns, at once, it focused", () => {
		const plan = planWorkspace({
			ids,
			session: null,
			target: "later",
			lead,
			boot: true,
		})
		expect(new Set(plan.spawned)).toEqual(new Set(ids))
		expect(plan.focusedId).toBe("later")
		expect(plan.entering).toEqual({})
	})

	it("a deep link to a window of the leading columns: they all come, it focused", () => {
		const plan = planWorkspace({
			ids,
			session: null,
			target: "username",
			lead,
			boot: true,
		})
		expect(new Set(plan.spawned)).toEqual(new Set(lead))
		expect(plan.focusedId).toBe("username")
		expect(plan.entering).toEqual({})
	})

	it("a revisit keeps its state, and brings the leading columns if they were missing (left under 64rem)", () => {
		const plan = planWorkspace({
			ids,
			session: {
				spawned: new Set(["get"]),
				focusedId: "get",
				scrollLeft: 0,
			},
			target: null,
			lead,
			boot: true,
		})
		expect(new Set(plan.spawned)).toEqual(new Set(lead))
		expect(plan.focusedId).toBe("get")
		expect(plan.entering).toEqual({})
	})
})

describe("cwdOf", () => {
	it("is home for / and a directory under it otherwise", () => {
		expect(cwdOf("/")).toBe("~")
		expect(cwdOf("/events")).toBe("~/events")
	})
})

describe("settledWindow (where a swipe comes to rest)", () => {
	// A window that "contains" exactly the nodes listed.
	const win = (id: string, ...inside: object[]) => ({
		id,
		el: {
			contains: (node: unknown) =>
				inside.includes(node as object),
		},
	})
	const button = {}
	const elsewhere = {}

	it("is the column's first window when DOM focus is not in the column", () => {
		const column = [win("events", button), win("where")]
		expect(settledWindow(column, elsewhere)?.id).toBe(
			"events",
		)
		expect(settledWindow(column, null)?.id).toBe("events")
	})

	it("is the window holding DOM focus, when it is in the column", () => {
		const column = [win("events"), win("where", button)]
		expect(settledWindow(column, button)?.id).toBe("where")
	})

	it("is nothing for an empty column", () => {
		expect(settledWindow([], button)).toBeUndefined()
	})
})

describe("snapshot sharing", () => {
	const order = [
		{ id: "hello", title: "fastfetch" },
		{ id: "about", title: "about.md" },
	]
	const list = [
		{ id: "hello", title: "fastfetch", spawned: true },
		{ id: "about", title: "about.md", spawned: false },
	]

	it("keeps a window list that still says what the engine has", () => {
		expect(
			sameWindows(list, order, new Set(["hello"])),
		).toBe(true)
	})

	it("replaces it when a window spawns, or the windows change", () => {
		expect(
			sameWindows(list, order, new Set(["hello", "about"])),
		).toBe(false)
		expect(
			sameWindows(
				list,
				order.slice(0, 1),
				new Set(["hello"]),
			),
		).toBe(false)
		expect(sameWindows(undefined, order, new Set())).toBe(
			false,
		)
	})

	it("compares records shallowly", () => {
		expect(sameRecord({ a: "run" }, { a: "run" })).toBe(
			true,
		)
		expect(sameRecord({}, {})).toBe(true)
		expect(sameRecord({ a: "run" }, { a: "boot" })).toBe(
			false,
		)
		expect(sameRecord({ a: "run" }, {})).toBe(false)
		expect(sameRecord({}, { a: "run" })).toBe(false)
		expect(sameRecord(undefined, {})).toBe(false)
	})
})

describe("leavingLead (the screen narrows under columns that arrived together)", () => {
	// /account/: account.md, then one column of username.md over request.txt.
	const ids = ["account", "username", "request"]
	const columns = [0, 1, 1]
	const all = new Set(ids)
	const arrived = new Set(["username", "request"])

	it("arrived and no longer fitting: they leave, last first", () => {
		expect(
			leavingLead({
				ids,
				columns,
				fits: new Set(["account"]),
				spawned: all,
				arrived,
				focusedId: "account",
			}),
		).toEqual(["request", "username"])
	})

	it("still fitting: nothing leaves", () => {
		expect(
			leavingLead({
				ids,
				columns,
				fits: all,
				spawned: all,
				arrived,
				focusedId: "account",
			}),
		).toEqual([])
	})

	it("reached by focus (not arrived only): it stays", () => {
		expect(
			leavingLead({
				ids,
				columns,
				fits: new Set(["account"]),
				spawned: all,
				arrived: new Set(),
				focusedId: "account",
			}),
		).toEqual([])
	})

	it("the focused window's column and everything before it stay, whole", () => {
		expect(
			leavingLead({
				ids,
				columns,
				fits: new Set(["account"]),
				spawned: all,
				arrived,
				focusedId: "username",
			}),
		).toEqual([])
		const four = ["a", "b", "c", "d"]
		expect(
			leavingLead({
				ids: four,
				columns: [0, 1, 2, 2],
				fits: new Set(["a"]),
				spawned: new Set(four),
				arrived: new Set(["b", "c", "d"]),
				focusedId: "b",
			}),
		).toEqual(["d", "c"])
	})

	it("never leaves a hole: a window opened past them keeps them", () => {
		const more = [...ids, "faq"]
		expect(
			leavingLead({
				ids: more,
				columns: [0, 1, 1, 2],
				fits: new Set(["account"]),
				spawned: new Set(more),
				arrived,
				focusedId: "account",
			}),
		).toEqual([])
	})

	it("the first window never leaves", () => {
		expect(
			leavingLead({
				ids,
				columns,
				fits: new Set(),
				spawned: new Set(["account"]),
				arrived: new Set(["account"]),
				focusedId: null,
			}),
		).toEqual([])
	})
})

describe("the mouse moving over a window (hoverAfter)", () => {
	const move = (
		x: number,
		y: number,
		window: string | null,
	) => ({ kind: "move", x, y, window }) as const
	// `hover.id` is the window the mouse has just moved over: the engine
	// focuses it and clears it. Here it is read without clearing.
	const active = (focused: string | null, hover: Hover) =>
		hover.id ?? focused

	// The mouse seen on a gap first, so where it is is known.
	const onGap = hoverAfter(NO_HOVER, move(10, 10, null))

	it("is the focused window while the mouse is over none", () => {
		expect(active("about", NO_HOVER)).toBe("about")
		expect(active("about", onGap)).toBe("about")
		expect(active(null, onGap)).toBeNull()
	})

	it("is the window the mouse moves over; off it to no window, the focused one stays", () => {
		const over = hoverAfter(onGap, move(900, 400, "join"))
		expect(active("intro", over)).toBe("join")
		// Moving about inside it: still that one.
		expect(
			active(
				"intro",
				hoverAfter(over, move(905, 420, "join")),
			),
		).toBe("join")
		// Straight onto another window: that one.
		const next = hoverAfter(over, move(300, 400, "intro"))
		expect(active("join", next)).toBe("intro")
		// Off it onto a gap, the bar, or off the page.
		const gap = hoverAfter(
			{ ...over, id: null },
			move(720, 400, null),
		)
		expect(active("intro", gap)).toBe("intro")
		const left = hoverAfter(over, {
			kind: "leave",
			x: -1,
			y: 400,
		})
		expect(active("intro", left)).toBe("intro")
	})

	it("only records where the mouse is on the first event since the page loaded", () => {
		// The page loaded with the mouse resting on a window.
		const first = hoverAfter(
			NO_HOVER,
			move(900, 400, "join"),
		)
		expect(active("intro", first)).toBe("intro")
		// It moves: now it is active.
		const within = hoverAfter(first, move(910, 410, "join"))
		expect(active("intro", within)).toBe("join")
	})

	it("ignores events where the mouse has not moved (content scrolling under it)", () => {
		const over = hoverAfter(onGap, move(900, 400, "join"))
		const used = { ...over, id: null }
		// Another window slid under the still pointer.
		const still = hoverAfter(used, move(900, 400, "events"))
		expect(active("join", still)).toBe("join")
		// Then the mouse moves inside the window that is under it now.
		const within = hoverAfter(
			still,
			move(902, 400, "events"),
		)
		expect(active("join", within)).toBe("events")
	})

	it("is dropped when focus is set by anything but the mouse, until the mouse moves over a window", () => {
		const over = hoverAfter(onGap, move(900, 400, "join"))
		const dropped = hoverAfter(over, { kind: "focus" })
		// A key or wheel step to the next window: it is the active one.
		expect(active("events", dropped)).toBe("events")
		expect(active("intro", dropped)).toBe("intro")
		// The strip moving under the still mouse does not bring it back.
		const synthetic = hoverAfter(
			dropped,
			move(900, 400, "events"),
		)
		expect(active("events", synthetic)).toBe("events")
		// Nor does the mouse moving while the strip moves.
		const during = hoverAfter(synthetic, {
			...move(901, 400, "about"),
			moving: true,
		})
		expect(active("events", during)).toBe("events")
		// Once the strip has stopped, moving over the window under it,
		// even within it, makes that one active.
		const after = hoverAfter(during, move(902, 400, "join"))
		expect(active("events", after)).toBe("join")
	})

	it("dropping an empty hover changes nothing", () => {
		expect(hoverAfter(NO_HOVER, { kind: "focus" })).toBe(
			NO_HOVER,
		)
		const dropped = hoverAfter(onGap, { kind: "focus" })
		expect(hoverAfter(dropped, { kind: "focus" })).toBe(
			dropped,
		)
	})
})

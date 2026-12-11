/**
 * The wheel/trackpad rule, as a pure state machine (no DOM, no clock):
 *
 * - A gesture is a run of wheel events with less than `silence` ms between
 *   them (a trackpad's momentum included). Its axis is the one its first
 *   event leans on.
 * - If, when the gesture starts, what is under the pointer can still scroll
 *   that way, the whole gesture scrolls it natively, even once it reaches
 *   the edge: a long read never jumps away mid-flick. A mouse wheel has no
 *   momentum to protect, though, and a hand that keeps turning it at the
 *   edge means to go on: after `EDGE_HOLD_MS` of detents against the edge
 *   the gesture moves the strip.
 * - Otherwise the gesture moves the strip: its travel adds up until it
 *   passes `threshold` px, which makes one step, at once. One push is one
 *   step, however long its momentum runs on. The same gesture steps again
 *   for a wheel's next detent or a fresh push of the fingers (the deltas
 *   climbing again out of a decaying tail), but never sooner than
 *   `cooldown` ms after the last step: a wheel spun fast walks the strip a
 *   window at a time instead of being swallowed.
 */

export type Axis = "x" | "y"
export type WheelVerdict =
	| { kind: "native" }
	| { kind: "hold" }
	| { kind: "step"; dir: 1 | -1 }

const NATIVE: WheelVerdict = { kind: "native" }
const HOLD: WheelVerdict = { kind: "hold" }

/** A delta at least this big that is also well over the recent ones is a new push. */
const PUSH_MIN = 20
const PUSH_RATIO = 2.5
/** A trackpad reports every frame or two; a wheel's detents come further apart. */
const DETENT_GAP_MS = 24
/** A wheel kept turning against a window's edge this long steps past it. */
const EDGE_HOLD_MS = 250

export class WheelGesture {
	private mode: "idle" | "native" | "step" = "idle"
	private axis: Axis = "y"
	private last = Number.NEGATIVE_INFINITY
	private travel = 0
	private recent: number[] = []
	/** This push has made its step. */
	private spent = false
	private steppedAt = Number.NEGATIVE_INFINITY
	/** Native mode: when a wheel's detents first met the content's edge. */
	private edgeAt: number | null = null

	constructor(
		private readonly threshold: number,
		private readonly silence: number,
		private readonly cooldown: number,
	) {}

	/**
	 * One wheel event. `canScroll(axis, dir)` says whether the content under
	 * the pointer can scroll that way now; it is asked when a gesture starts,
	 * and for a wheel's detents while the gesture scrolls natively.
	 * `discrete`: the device reports whole detents (a mouse wheel), as far
	 * as the event can tell.
	 */
	input(
		time: number,
		dx: number,
		dy: number,
		canScroll: (axis: Axis, dir: 1 | -1) => boolean,
		discrete = false,
	): WheelVerdict {
		const gap = time - this.last
		if (gap > this.silence) this.reset()
		this.last = time

		if (this.mode === "idle") {
			if (dx === 0 && dy === 0) return HOLD
			this.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y"
		}
		const delta = this.axis === "x" ? dx : dy
		if (delta === 0) {
			return this.mode === "native" ? NATIVE : HOLD
		}
		const dir = delta > 0 ? 1 : -1
		if (this.mode === "idle") {
			this.mode = canScroll(this.axis, dir)
				? "native"
				: "step"
			if (this.mode === "native") return NATIVE
		}
		if (this.mode === "native") {
			if (!discrete || gap < DETENT_GAP_MS) return NATIVE
			if (canScroll(this.axis, dir)) {
				this.edgeAt = null
				return NATIVE
			}
			if (this.edgeAt === null) {
				this.edgeAt = time
				return NATIVE
			}
			if (time - this.edgeAt < EDGE_HOLD_MS) return NATIVE
			// Still turning against the edge: the strip's from here.
			this.mode = "step"
			this.spent = false
			this.travel = 0
			this.recent = []
		}

		const size = Math.abs(delta)
		const before = this.recent
		this.recent = [...before.slice(-2), size]
		if (this.spent) {
			if (time - this.steppedAt < this.cooldown) return HOLD
			const detent = discrete && gap >= DETENT_GAP_MS
			if (!detent && !isNewPush(size, before)) return HOLD
			this.spent = false
			this.travel = 0
		}
		// Changing direction before a step starts the count again.
		if (
			this.travel !== 0 &&
			Math.sign(this.travel) !== dir
		) {
			this.travel = 0
		}
		this.travel += delta
		if (Math.abs(this.travel) < this.threshold) return HOLD
		this.spent = true
		this.steppedAt = time
		this.travel = 0
		return { kind: "step", dir }
	}

	/** Forget the gesture (e.g. the workspace changed under it). */
	reset() {
		this.mode = "idle"
		this.travel = 0
		this.recent = []
		this.spent = false
		this.edgeAt = null
	}
}

function isNewPush(
	size: number,
	before: readonly number[],
) {
	if (size < PUSH_MIN || before.length === 0) return false
	const average =
		before.reduce((sum, value) => sum + value, 0) /
		before.length
	return size > PUSH_RATIO * average
}

/**
 * Whether a wheel event comes from a wheel with detents, as far as it can
 * tell: it counts in lines or pages, or its legacy `wheelDelta` is a whole
 * number of the 120 units a detent has always been (a trackpad's is a
 * fraction of one).
 */
export function isDetent(event: {
	deltaMode: number
	deltaX: number
	wheelDeltaY?: number
}) {
	if (event.deltaMode !== 0) return true
	const legacy = event.wheelDeltaY
	return (
		typeof legacy === "number" &&
		legacy !== 0 &&
		legacy % 120 === 0 &&
		event.deltaX === 0
	)
}

/** A wheel event's deltas in px, whatever unit the device reports. */
export function wheelPixels(
	deltaX: number,
	deltaY: number,
	deltaMode: number,
	page: number,
): { dx: number; dy: number } {
	// 0: pixels, 1: lines (Firefox's mouse wheel), 2: pages.
	const unit =
		deltaMode === 1 ? 40 : deltaMode === 2 ? page : 1
	return { dx: deltaX * unit, dy: deltaY * unit }
}

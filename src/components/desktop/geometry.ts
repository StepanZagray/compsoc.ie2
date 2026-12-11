/**
 * Pure geometry of the strip (no DOM): where it scrolls to show a column,
 * which column a swipe arrived at, and the easing curves the strip moves on.
 */

/** A column's extent in the strip's content coordinates (px). */
export type Span = { start: number; end: number }

const clamp = (value: number, min: number, max: number) =>
	Math.min(Math.max(value, min), max)

/**
 * Hyprland's `focus_fit_method = fit` (niri's default): the least scroll
 * that shows the column whole, `gutter` clear of the screen's edges. A
 * column already in view leaves the strip where it is; one off to the right
 * comes in to the right edge (so the one before stays partly visible), one
 * off to the left to the left edge. A column wider than the view aligns its
 * start. The first column, `gutter` from the strip's start, sits flush with
 * the left gutter.
 */
export function fitScroll({
	scroll,
	view,
	col,
	gutter,
	max,
}: {
	/** The strip's scrollLeft now. */
	scroll: number
	/** The strip's visible width (clientWidth). */
	view: number
	col: Span
	gutter: number
	/** scrollWidth - clientWidth. */
	max: number
}): number {
	const left = col.start - gutter
	const right = col.end + gutter - view
	let next = scroll
	if (col.end - col.start > view - 2 * gutter) {
		next = left
	} else if (left < scroll - 0.5) {
		next = left
	} else if (right > scroll + 0.5) {
		next = right
	}
	return clamp(next, 0, Math.max(0, max))
}

/**
 * The column a free scroll (a swipe) came to rest on: going right, the
 * furthest column at least half in view; going left, the nearest such
 * column; standing still, the one most in view. -1 if none is half in view.
 */
export function arrivedColumn(
	cols: readonly Span[],
	scroll: number,
	view: number,
	dir: -1 | 0 | 1,
): number {
	const shown = cols.map((col) => {
		const width = col.end - col.start
		if (width <= 0) return 0
		const visible =
			Math.min(col.end, scroll + view) -
			Math.max(col.start, scroll)
		// A column wider than the view counts as whole when it fills it.
		return Math.max(0, visible) / Math.min(width, view)
	})
	let best = -1
	for (let i = 0; i < cols.length; i++) {
		if (shown[i] < 0.5) continue
		if (best === -1) {
			best = i
			continue
		}
		if (dir > 0) best = i
		else if (dir === 0 && shown[i] > shown[best]) best = i
	}
	return best
}

/** A column width (`<Column width>`): its share of the usable width, from 64rem up. */
export const COLUMN_FRACTION = {
	"1/3": 1 / 3,
	"1/2": 1 / 2,
	"2/3": 2 / 3,
	full: 1,
} as const

export type ColumnWidth = keyof typeof COLUMN_FRACTION

/**
 * The columns a workspace arrives with on a screen at least 64rem wide: the
 * longest run of columns from the first whose widths add up to at most the
 * whole usable width. A run of one (a `full` first column, or a next column
 * that does not fit beside it) is the first column alone, which then takes
 * the whole width. `rest` is the share a run of two or more leaves empty
 * (0 when it fills the width exactly): its last column takes it, so the
 * screen is full of windows from the first paint.
 */
export function arrivingColumns(
	widths: readonly ColumnWidth[],
): { count: number; rest: number } {
	const eps = 1e-6
	let sum = 0
	let count = 0
	for (const width of widths) {
		const next = sum + COLUMN_FRACTION[width]
		if (next > 1 + eps) break
		sum = next
		count++
	}
	if (count < 2) {
		return { count: Math.min(widths.length, 1), rest: 0 }
	}
	const rest = 1 - sum
	return { count, rest: rest > eps ? rest : 0 }
}

/**
 * How many of a workspace's leading columns fit the screen together, as
 * laid out: the run from the first column whose right edges (`ends`, in
 * the strip's content coordinates, in strip order) are within the strip's
 * visible width (`view`) less its right gutter, give or take a pixel's
 * rounding. A page's CSS may re-share its columns per screen (`--col`), so
 * `arrivingColumns` (the declared widths) says which columns may arrive
 * together and this says which of them do on this screen. At least the
 * first, when there is one.
 */
export function fittingColumns(
	ends: readonly number[],
	view: number,
	gutter: number,
): number {
	const edge = view - gutter + 1
	let count = 0
	for (const end of ends) {
		if (end > edge) break
		count++
	}
	return ends.length === 0 ? 0 : Math.max(1, count)
}

/** `cubic-bezier(a, b, c, d)` as numbers. */
export function parseBezier(
	css: string,
): [number, number, number, number] {
	const values =
		css.match(/-?\d*\.?\d+/g)?.map(Number) ?? []
	if (values.length !== 4) return [0.25, 0.1, 0.25, 1]
	return values as [number, number, number, number]
}

/**
 * A CSS cubic-bezier timing function: progress in time (0..1) to progress
 * in value. Newton steps on x(t), with bisection as the fallback.
 */
export function cubicBezier(
	x1: number,
	y1: number,
	x2: number,
	y2: number,
): (p: number) => number {
	const cx = 3 * x1
	const bx = 3 * (x2 - x1) - cx
	const ax = 1 - cx - bx
	const cy = 3 * y1
	const by = 3 * (y2 - y1) - cy
	const ay = 1 - cy - by
	const x = (t: number) => ((ax * t + bx) * t + cx) * t
	const y = (t: number) => ((ay * t + by) * t + cy) * t
	const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx
	const solve = (p: number) => {
		let t = p
		for (let i = 0; i < 8; i++) {
			const err = x(t) - p
			if (Math.abs(err) < 1e-6) return t
			const slope = dx(t)
			if (Math.abs(slope) < 1e-6) break
			t -= err / slope
		}
		let lo = 0
		let hi = 1
		t = p
		for (let i = 0; i < 40; i++) {
			const value = x(t)
			if (Math.abs(value - p) < 1e-6) return t
			if (value < p) lo = t
			else hi = t
			t = (lo + hi) / 2
		}
		return t
	}
	return (p: number) => {
		if (p <= 0) return 0
		if (p >= 1) return 1
		return y(solve(p))
	}
}

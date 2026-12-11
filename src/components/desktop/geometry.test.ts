import { describe, expect, it } from "vitest"
import {
	arrivedColumn,
	arrivingColumns,
	cubicBezier,
	fitScroll,
	fittingColumns,
	parseBezier,
} from "./geometry"

// A 1000px view, 16px gutter, columns of 476px (1/2) with 16px gaps.
const gutter = 16
const view = 1000
const cols = [0, 1, 2, 3].map((i) => ({
	start: gutter + i * 492,
	end: gutter + i * 492 + 476,
}))
const max = cols[3].end + gutter - view

describe("fitScroll", () => {
	it("keeps the first column flush with the left gutter", () => {
		expect(
			fitScroll({
				scroll: 0,
				view,
				col: cols[0],
				gutter,
				max,
			}),
		).toBe(0)
	})

	it("does not move for a column already in view", () => {
		expect(
			fitScroll({
				scroll: 0,
				view,
				col: cols[1],
				gutter,
				max,
			}),
		).toBe(0)
	})

	it("brings a column on the right in to the right gutter", () => {
		expect(
			fitScroll({
				scroll: 0,
				view,
				col: cols[2],
				gutter,
				max,
			}),
		).toBe(cols[2].end + gutter - view)
	})

	it("brings a column on the left in to the left gutter", () => {
		const scroll = cols[3].end + gutter - view
		expect(
			fitScroll({
				scroll,
				view,
				col: cols[1],
				gutter,
				max,
			}),
		).toBe(cols[1].start - gutter)
	})

	it("aligns a column wider than the view at its start", () => {
		const wide = { start: 16, end: 16 + 1400 }
		expect(
			fitScroll({
				scroll: 300,
				view,
				col: wide,
				gutter,
				max: 2000,
			}),
		).toBe(0)
	})

	it("never scrolls past either end", () => {
		expect(
			fitScroll({
				scroll: 0,
				view,
				col: cols[3],
				gutter,
				max: 100,
			}),
		).toBe(100)
		expect(
			fitScroll({
				scroll: 50,
				view,
				col: { start: 0, end: 10 },
				gutter,
				max,
			}),
		).toBe(0)
	})

	it("fits full-width columns exactly (phones)", () => {
		const phone = 390
		const width = phone - 2 * gutter
		const full = [0, 1, 2].map((i) => ({
			start: gutter + i * (width + 16),
			end: gutter + i * (width + 16) + width,
		}))
		expect(
			fitScroll({
				scroll: 0,
				view: phone,
				col: full[1],
				gutter,
				max: 10_000,
			}),
		).toBe(full[1].start - gutter)
	})
})

describe("arrivedColumn", () => {
	it("going right, picks the furthest column at least half in view", () => {
		// Columns 1 and 2 fully in view, column 3 a quarter.
		const scroll = cols[1].start - gutter
		expect(arrivedColumn(cols, scroll, view, 1)).toBe(2)
	})

	it("going left, picks the nearest column at least half in view", () => {
		const scroll = cols[1].start - gutter - 200
		expect(arrivedColumn(cols, scroll, view, -1)).toBe(1)
	})

	it("standing still, picks the one most in view", () => {
		const scroll = cols[1].start - gutter - 100
		expect(arrivedColumn(cols, scroll, view, 0)).toBe(1)
	})

	it("returns -1 when nothing is half in view", () => {
		expect(arrivedColumn(cols, 100_000, view, 1)).toBe(-1)
	})
})

describe("cubicBezier", () => {
	it("matches the endpoints and a linear curve", () => {
		const linear = cubicBezier(0, 0, 1, 1)
		expect(linear(0)).toBe(0)
		expect(linear(1)).toBe(1)
		expect(linear(0.3)).toBeCloseTo(0.3, 4)
	})

	it("front-loads md3_decel", () => {
		const md3 = cubicBezier(
			...parseBezier("cubic-bezier(0.05, 0.7, 0.1, 1)"),
		)
		expect(md3(0.25)).toBeGreaterThan(0.75)
		expect(md3(0.5)).toBeGreaterThan(0.93)
		expect(md3(0.5)).toBeLessThan(1)
	})

	it("is monotonic for the strip curve", () => {
		const md3 = cubicBezier(0.05, 0.7, 0.1, 1)
		let prev = 0
		for (let i = 1; i <= 100; i++) {
			const value = md3(i / 100)
			expect(value).toBeGreaterThanOrEqual(prev)
			prev = value
		}
	})
})

describe("parseBezier", () => {
	it("reads a CSS cubic-bezier", () => {
		expect(
			parseBezier("cubic-bezier(0.05, 0.9, 0.1, 1.05)"),
		).toEqual([0.05, 0.9, 0.1, 1.05])
	})
})

describe("arrivingColumns (what a workspace arrives with from 64rem)", () => {
	it("is the first column alone when it is full", () => {
		expect(arrivingColumns(["full", "1/2", "1/2"])).toEqual(
			{
				count: 1,
				rest: 0,
			},
		)
		expect(arrivingColumns(["full"])).toEqual({
			count: 1,
			rest: 0,
		})
	})

	it("is every leading column that fits the width together", () => {
		expect(arrivingColumns(["1/2", "1/2"])).toEqual({
			count: 2,
			rest: 0,
		})
		expect(arrivingColumns(["1/3", "2/3", "1/3"])).toEqual({
			count: 2,
			rest: 0,
		})
		expect(
			arrivingColumns(["1/3", "1/3", "1/3", "1/2"]),
		).toEqual({ count: 3, rest: 0 })
	})

	it("stops at the first column that does not fit", () => {
		expect(arrivingColumns(["1/2", "2/3", "1/3"])).toEqual({
			count: 1,
			rest: 0,
		})
		expect(
			arrivingColumns(["1/3", "1/2", "1/2"]).count,
		).toBe(2)
	})

	it("leaves the share a short run does not fill to its last column", () => {
		const { count, rest } = arrivingColumns([
			"1/3",
			"1/3",
			"1/2",
		])
		expect(count).toBe(2)
		expect(rest).toBeCloseTo(1 / 3, 6)
		const half = arrivingColumns(["1/3", "1/2", "2/3"])
		expect(half.count).toBe(2)
		expect(half.rest).toBeCloseTo(1 / 6, 6)
	})

	it("is nothing for a workspace without columns", () => {
		expect(arrivingColumns([])).toEqual({
			count: 0,
			rest: 0,
		})
	})
})

describe("fittingColumns (which lead columns arrive together on this screen)", () => {
	// A 1024px strip, 8px gutters and gap: 1008px usable.
	const view = 1024
	const g = 8
	const usable = view - 2 * g
	const end = (share: number, start = g) =>
		start + share * (usable + g) - g

	it("two halves fill the screen exactly: both", () => {
		const first = end(1 / 2)
		expect(
			fittingColumns(
				[first, end(1 / 2, first + g)],
				view,
				g,
			),
		).toBe(2)
	})

	it("2/3 beside 1/3: both", () => {
		const first = end(2 / 3)
		expect(
			fittingColumns(
				[first, end(1 / 3, first + g)],
				view,
				g,
			),
		).toBe(2)
	})

	it("a first column re-shared to the whole width: it alone (the second is off screen)", () => {
		const first = end(1)
		expect(
			fittingColumns(
				[first, end(1 / 2, first + g)],
				view,
				g,
			),
		).toBe(1)
	})

	it("stops at the first that does not fit, even if a later one would", () => {
		expect(fittingColumns([500, 1100, 900], view, g)).toBe(
			1,
		)
		expect(fittingColumns([300, 600, 1016], view, g)).toBe(
			3,
		)
	})

	it("forgives a pixel's rounding, not more", () => {
		expect(
			fittingColumns([500, view - g + 0.9], view, g),
		).toBe(2)
		expect(
			fittingColumns([500, view - g + 2], view, g),
		).toBe(1)
	})

	it("always the first column; none without columns", () => {
		expect(fittingColumns([2000], view, g)).toBe(1)
		expect(fittingColumns([], view, g)).toBe(0)
	})
})

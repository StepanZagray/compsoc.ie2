import { describe, expect, it } from "vitest"
import {
	isDetent,
	WheelGesture,
	wheelPixels,
} from "./wheel"

const cannot = () => false

/** Feeds events `gap` ms apart; returns the verdict kinds (steps as +1/-1). */
function run(
	gesture: WheelGesture,
	start: number,
	deltas: number[],
	canScroll: () => boolean,
	{
		gap = 16,
		discrete = false,
		axis = "y" as "x" | "y",
	} = {},
) {
	return deltas.map((delta, i) => {
		const verdict = gesture.input(
			start + i * gap,
			axis === "x" ? delta : 0,
			axis === "y" ? delta : 0,
			canScroll,
			discrete,
		)
		return verdict.kind === "step"
			? verdict.dir
			: verdict.kind
	})
}

describe("WheelGesture", () => {
	it("scrolls a window that can scroll, natively, for the whole gesture", () => {
		const gesture = new WheelGesture(50, 150, 140)
		let left = 3
		// The window reaches its end on the third event; the flick goes on.
		const canScroll = () => left-- > 0
		const out = run(
			gesture,
			0,
			[40, 40, 40, 40, 40, 30, 20, 10, 5],
			canScroll,
		)
		expect(out.every((kind) => kind === "native")).toBe(
			true,
		)
	})

	it("steps once when a gesture starts at the edge, after the threshold", () => {
		const gesture = new WheelGesture(50, 150, 140)
		const out = run(
			gesture,
			0,
			[20, 20, 20, 30, 40, 30, 20, 10],
			cannot,
		)
		expect(out).toEqual([
			"hold",
			"hold",
			1,
			"hold",
			"hold",
			"hold",
			"hold",
			"hold",
		])
	})

	it("starts a new gesture after silence", () => {
		const gesture = new WheelGesture(50, 150, 140)
		expect(run(gesture, 0, [60], cannot)).toEqual([1])
		expect(run(gesture, 100, [60], cannot)).toEqual([
			"hold",
		])
		expect(run(gesture, 400, [60], cannot)).toEqual([1])
	})

	it("steps backwards on upward travel", () => {
		const gesture = new WheelGesture(50, 150, 140)
		expect(run(gesture, 0, [-30, -30], cannot)).toEqual([
			"hold",
			-1,
		])
	})

	it("restarts the count when the direction changes before a step", () => {
		const gesture = new WheelGesture(50, 150, 140)
		expect(
			run(gesture, 0, [30, -10, -30, -20], cannot),
		).toEqual(["hold", "hold", "hold", -1])
	})

	it("treats a fresh push out of a momentum tail as a new step", () => {
		const gesture = new WheelGesture(50, 150, 140)
		const tail = [60, 40, 20, 10, 6, 4, 3, 3, 2, 2]
		const push = [8, 30, 60]
		expect(
			run(gesture, 0, [...tail, ...push], cannot),
		).toEqual([
			1,
			...tail.slice(1).map(() => "hold"),
			"hold",
			"hold",
			1,
		])
	})

	it("holds a push that comes sooner than the cooldown", () => {
		const gesture = new WheelGesture(50, 150, 140)
		const out = run(gesture, 0, [60, 4, 3, 30, 60], cannot)
		expect(out).toEqual([1, "hold", "hold", "hold", "hold"])
	})

	it("steps once for a long steady swipe and its momentum", () => {
		const gesture = new WheelGesture(30, 150, 140)
		const swipe = [
			4, 9, 18, 30, 42, 50, 52, 50, 48, 44, 40, 36, 32, 28,
			24, 20, 17, 14, 11, 9, 7, 5, 4, 3, 2, 1,
		]
		const out = run(gesture, 0, swipe, cannot)
		expect(out.filter((kind) => kind === 1)).toHaveLength(1)
		expect(out.indexOf(1)).toBe(2)
	})

	it("steps for each detent of a wheel, a cooldown apart", () => {
		const gesture = new WheelGesture(30, 150, 140)
		// A wheel turned steadily: a detent every 60ms.
		const out = run(
			gesture,
			0,
			[120, 120, 120, 120, 120, 120, 120],
			cannot,
			{ gap: 60, discrete: true },
		)
		expect(out).toEqual([
			1,
			"hold",
			"hold",
			1,
			"hold",
			"hold",
			1,
		])
	})

	it("does not take a trackpad's stream for detents", () => {
		const gesture = new WheelGesture(30, 150, 140)
		// Every event claims to be a detent, but they come a frame apart.
		const out = run(
			gesture,
			0,
			Array.from({ length: 20 }, () => 40),
			cannot,
			{ gap: 16, discrete: true },
		)
		expect(out.filter((kind) => kind === 1)).toHaveLength(1)
	})

	it("decides the axis on the gesture's first event", () => {
		const gesture = new WheelGesture(50, 150, 140)
		const seen: string[] = []
		const verdict = gesture.input(
			0,
			-70,
			10,
			(axis, dir) => {
				seen.push(`${axis}${dir}`)
				return false
			},
		)
		expect(seen).toEqual(["x-1"])
		expect(verdict).toEqual({ kind: "step", dir: -1 })
	})

	it("asks a trackpad whether the content can scroll only when a gesture starts", () => {
		const gesture = new WheelGesture(50, 150, 140)
		let asked = 0
		run(gesture, 0, [10, 10, 10, 10], () => {
			asked++
			return true
		})
		expect(asked).toBe(1)
	})

	it("lets a wheel kept turning against a window's edge step past it", () => {
		const gesture = new WheelGesture(30, 150, 140)
		// Two detents of content left, then the edge; the hand keeps turning.
		let left = 2
		const out = run(
			gesture,
			0,
			[-120, -120, -120, -120, -120, -120, -120],
			() => left-- > 0,
			{ gap: 100, discrete: true },
		)
		// 0, 100: scrolls. 200: meets the edge. 300, 400: still the
		// window's (under 250ms at the edge). 500: 300ms at the edge, the
		// strip steps. 600: sooner than the cooldown after that step.
		expect(out).toEqual([
			"native",
			"native",
			"native",
			"native",
			"native",
			-1,
			"hold",
		])
	})

	it("starts the edge's hold again if the content can scroll once more", () => {
		const gesture = new WheelGesture(30, 150, 140)
		const answers = [true, false, true, false, false]
		const out = run(
			gesture,
			0,
			[120, 120, 120, 120, 120],
			() => answers.shift() ?? false,
			{ gap: 100, discrete: true },
		)
		expect(out.every((kind) => kind === "native")).toBe(
			true,
		)
	})

	it("never steps a trackpad's flick past the edge it reached", () => {
		const gesture = new WheelGesture(30, 150, 140)
		let left = 3
		const out = run(
			gesture,
			0,
			Array.from({ length: 40 }, () => 30),
			() => left-- > 0,
		)
		expect(out.every((kind) => kind === "native")).toBe(
			true,
		)
	})
})

describe("wheelPixels", () => {
	it("converts lines and pages to px", () => {
		expect(wheelPixels(0, 3, 1, 800)).toEqual({
			dx: 0,
			dy: 120,
		})
		expect(wheelPixels(0, 1, 2, 800)).toEqual({
			dx: 0,
			dy: 800,
		})
		expect(wheelPixels(4, 5, 0, 800)).toEqual({
			dx: 4,
			dy: 5,
		})
	})
})

describe("isDetent", () => {
	it("knows a wheel from a trackpad by its units", () => {
		expect(isDetent({ deltaMode: 1, deltaX: 0 })).toBe(true)
		expect(
			isDetent({
				deltaMode: 0,
				deltaX: 0,
				wheelDeltaY: -120,
			}),
		).toBe(true)
		expect(
			isDetent({
				deltaMode: 0,
				deltaX: 0,
				wheelDeltaY: -240,
			}),
		).toBe(true)
		expect(
			isDetent({
				deltaMode: 0,
				deltaX: 0,
				wheelDeltaY: -22,
			}),
		).toBe(false)
		expect(
			isDetent({
				deltaMode: 0,
				deltaX: 3,
				wheelDeltaY: -120,
			}),
		).toBe(false)
		expect(isDetent({ deltaMode: 0, deltaX: 0 })).toBe(
			false,
		)
	})
})

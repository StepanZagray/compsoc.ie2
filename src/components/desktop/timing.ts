/**
 * Every duration and curve the desktop engine uses, in one place. The CSS
 * reads the same values as custom properties (`timingStyle()`, set on
 * <html> by __root.tsx), so the prerendered page, the stylesheet and the
 * engine's own animation loop can never disagree.
 *
 * One curve for everything that moves: a plain ease-out, quick off the mark
 * without the jump a steeper curve makes in its first frame (md3_decel
 * covers a third of the way in one frame at 60Hz).
 */
export const EASE_OUT = "cubic-bezier(0.2, 0.8, 0.2, 1)"

/** The first window starts popping in this long after first paint. */
export const BOOT_MS = 40

/**
 * A window's pop-in: Hyprland's `popin`, at 96%. A window here is most of
 * the screen, so it grows a few pixels as it fades in, not a fifth of
 * itself, and is whole in under a fifth of a second.
 */
export const POPIN_MS = 180
export const POPIN_SCALE = 0.96
export const EASE_POPIN = EASE_OUT

/** The strip scrolling to a window (focus moves). */
export const STRIP_MS = 340
export const EASE_STRIP = EASE_OUT

/**
 * A workspace change (page change): one still dissolve from the workspace on
 * screen to the new one, which comes up whole (nothing in it pops in: its
 * windows are simply there).
 */
export const WS_MS = 160

/**
 * Wheel/trackpad: px of travel that make a step, the silence that ends a
 * gesture, and the least time between two steps of one gesture.
 */
export const WHEEL_THRESHOLD = 30
export const WHEEL_SILENCE_MS = 150
export const WHEEL_COOLDOWN_MS = 140

/**
 * The block cursor at a terminal's foot, in the active window: one blink
 * cycle (on for half, off for half, in steps).
 */
export const BLINK_MS = 1100

/** Touch: a sideways swipe this long (px) at the end of the spawned strip brings the next column. */
export const SWIPE_THRESHOLD = 40

/** The engine's timings as CSS custom properties (set on <html>). */
export function timingStyle(): Record<string, string> {
	return {
		"--boot-at": `${BOOT_MS}ms`,
		"--popin": `${POPIN_MS}ms`,
		"--popin-scale": String(POPIN_SCALE),
		"--ease-popin": EASE_POPIN,
		"--strip-ms": `${STRIP_MS}ms`,
		"--ease-strip": EASE_STRIP,
		"--ws-duration": `${WS_MS}ms`,
		"--blink": `${BLINK_MS}ms`,
	}
}

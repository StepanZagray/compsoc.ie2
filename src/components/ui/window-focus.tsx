import { useLocation } from "@tanstack/react-router"
import { useEffect } from "react"

/** The bar listens for this to show the focused window's title. */
export const WINDOW_FOCUS_EVENT = "compsoc:window-focus"

/**
 * Focus, the Hyprland way. With a mouse, focus follows it (`follow_mouse = 1`)
 * and stays on the last window when the pointer leaves for the gaps; scrolling
 * under a still pointer refocuses whatever is now beneath it. On touch, the
 * window under the middle of the screen has focus. Exactly one window carries
 * `data-focused`; its `data-window-title` is announced to the bar.
 */
export function WindowFocus() {
	const path = useLocation().pathname

	// biome-ignore lint/correctness/useExhaustiveDependencies: rerun on each new page (workspace)
	useEffect(() => {
		const fine = window.matchMedia(
			"(hover: hover) and (pointer: fine)",
		).matches
		let pointer: { x: number; y: number } | null = null
		let current: HTMLElement | null = null
		let frame = 0

		const announce = () =>
			window.dispatchEvent(
				new CustomEvent(WINDOW_FOCUS_EVENT, {
					detail: current?.dataset.windowTitle ?? "",
				}),
			)
		// A focused window can retitle itself (a tab switch): keep the bar in step.
		const titles = new MutationObserver(announce)
		const focus = (el: HTMLElement | null) => {
			if (!el || el === current) return
			current?.removeAttribute("data-focused")
			el.setAttribute("data-focused", "")
			current = el
			titles.disconnect()
			titles.observe(el, {
				attributes: true,
				attributeFilter: ["data-window-title"],
			})
			announce()
		}
		const at = (x: number, y: number) =>
			document
				.elementFromPoint(x, y)
				?.closest<HTMLElement>(".window") ?? null

		const update = () => {
			frame = 0
			if (fine && pointer) focus(at(pointer.x, pointer.y))
			else if (!fine)
				focus(
					at(window.innerWidth / 2, window.innerHeight / 2),
				)
		}
		const schedule = () => {
			frame ||= requestAnimationFrame(update)
		}
		const onMove = (event: PointerEvent) => {
			if (event.pointerType !== "mouse") return
			pointer = { x: event.clientX, y: event.clientY }
			schedule()
		}

		// A new workspace opens with its first window focused.
		for (const el of document.querySelectorAll(
			"[data-focused]",
		))
			el.removeAttribute("data-focused")
		focus(
			document.querySelector<HTMLElement>("main .window"),
		)
		if (!fine) schedule()

		window.addEventListener("pointermove", onMove, {
			passive: true,
		})
		window.addEventListener("scroll", schedule, {
			passive: true,
		})
		return () => {
			titles.disconnect()
			cancelAnimationFrame(frame)
			window.removeEventListener("pointermove", onMove)
			window.removeEventListener("scroll", schedule)
		}
	}, [path])

	return null
}

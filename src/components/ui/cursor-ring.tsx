import { useEffect, useRef } from "react"
import { prefersReducedMotion } from "#/lib/motion"

const INTERACTIVE =
	"a, button, [role='button'], input, textarea, select, label"

/**
 * A ring that trails the pointer and swells over anything clickable. It's an
 * addition, not a replacement: the system cursor stays. Mouse and trackpad
 * only, and off under reduced motion. One rAF loop eases the ring toward the
 * pointer and stops itself once it has caught up.
 */
export function CursorRing() {
	const ref = useRef<HTMLDivElement>(null)

	useEffect(() => {
		const ring = ref.current
		if (
			!ring ||
			prefersReducedMotion() ||
			!window.matchMedia(
				"(hover: hover) and (pointer: fine)",
			).matches
		) {
			return
		}
		let x = -100
		let y = -100
		let rx = x
		let ry = y
		let frame = 0
		const step = () => {
			rx += (x - rx) * 0.2
			ry += (y - ry) * 0.2
			ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`
			frame =
				Math.abs(x - rx) + Math.abs(y - ry) > 0.1
					? requestAnimationFrame(step)
					: 0
		}
		const onMove = (event: PointerEvent) => {
			if (event.pointerType !== "mouse") return
			x = event.clientX
			y = event.clientY
			ring.dataset.visible = ""
			const target = event.target as Element | null
			if (target?.closest(INTERACTIVE))
				ring.dataset.hover = ""
			else delete ring.dataset.hover
			frame ||= requestAnimationFrame(step)
		}
		const onLeave = () => {
			delete ring.dataset.visible
		}
		const onDown = () => {
			ring.dataset.down = ""
		}
		const onUp = () => {
			delete ring.dataset.down
		}
		window.addEventListener("pointermove", onMove, {
			passive: true,
		})
		document.documentElement.addEventListener(
			"pointerleave",
			onLeave,
		)
		window.addEventListener("pointerdown", onDown)
		window.addEventListener("pointerup", onUp)
		return () => {
			cancelAnimationFrame(frame)
			window.removeEventListener("pointermove", onMove)
			document.documentElement.removeEventListener(
				"pointerleave",
				onLeave,
			)
			window.removeEventListener("pointerdown", onDown)
			window.removeEventListener("pointerup", onUp)
		}
	}, [])

	return (
		<div
			ref={ref}
			aria-hidden
			className="pointer-events-none fixed top-0 left-0 z-1500 cursor-ring"
		>
			<span />
		</div>
	)
}

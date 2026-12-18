/**
 * A phone's on-screen keyboard. While a text field has focus under a finger
 * the bar steps aside and the workspace ends at the keyboard's top edge
 * (`data-typing` and `--kb` on <html>; styles/desktop.css, styles/bar.css),
 * and the field is brought to the middle of what is left, so what is typed
 * is always in sight.
 *
 * `--kb` is what the keyboard covers of the layout viewport: Android resizes
 * the page itself (the viewport meta's `interactive-widget=resizes-content`,
 * so it is 0 there), iOS lays the keyboard over it (the visual viewport says
 * by how much).
 *
 * Typing is the keyboard being up, not a field having focus: a keyboard put
 * away (Android's back, iOS's Done) leaves its field focused, and the page
 * is then whole again, bar and all. Up is what the screen has lost against
 * its height with no field focused (`full`).
 */

/** Less of the screen gone than this (px) is a browser's own bars, not a keyboard. */
const KEYBOARD_MIN = 120

/** A field that raises the keyboard. */
function typesText(target: Element | null) {
	if (!(target instanceof HTMLElement)) return false
	if (target.isContentEditable) return true
	if (target instanceof HTMLTextAreaElement) return true
	if (target instanceof HTMLInputElement) {
		return [
			"text",
			"search",
			"email",
			"url",
			"tel",
			"number",
			"password",
		].includes(target.type)
	}
	return false
}

/** Start watching; returns the cleanup. */
export function watchKeyboard() {
	const html = document.documentElement
	const viewport = window.visualViewport
	const coarse = matchMedia("(pointer: coarse)")
	let shown: Element | null = null
	let covered = -1
	let frame = 0
	// The screen's height with no keyboard, at this width (a turned phone
	// starts over).
	let full = window.innerHeight
	let width = window.innerWidth

	const sync = () => {
		const field = document.activeElement
		const focused = coarse.matches && typesText(field)
		if (window.innerWidth !== width) {
			width = window.innerWidth
			full = window.innerHeight
		} else if (!focused) {
			full = Math.max(full, window.innerHeight)
		}
		const left = viewport
			? viewport.height * viewport.scale
			: window.innerHeight
		const typing = focused && full - left > KEYBOARD_MIN
		const kb =
			typing && viewport
				? Math.max(
						0,
						Math.round(
							window.innerHeight -
								viewport.height -
								viewport.offsetTop,
						),
					)
				: 0
		html.toggleAttribute("data-typing", typing)
		html.style.setProperty("--kb", `${kb}px`)
		if (!typing) {
			shown = null
			covered = -1
			return
		}
		// Bring the field into view when it takes focus and again as the
		// keyboard arrives (the room changes); not on every keystroke. The
		// launcher's prompt is at the top of its sheet already.
		if (shown === field && covered === kb) return
		shown = field
		covered = kb
		if (field?.closest(".launcher")) return
		cancelAnimationFrame(frame)
		frame = requestAnimationFrame(() =>
			field?.scrollIntoView({
				block: "center",
				inline: "nearest",
			}),
		)
	}
	// Focus leaving a field passes through <body> for a moment.
	const later = () => setTimeout(sync, 0)
	// The keyboard arriving on Android resizes the window, not only the
	// visual viewport.
	const resized = () => {
		covered = -1
		sync()
	}

	document.addEventListener("focusin", sync)
	document.addEventListener("focusout", later)
	viewport?.addEventListener("resize", resized)
	viewport?.addEventListener("scroll", sync)
	window.addEventListener("resize", resized)
	return () => {
		cancelAnimationFrame(frame)
		document.removeEventListener("focusin", sync)
		document.removeEventListener("focusout", later)
		viewport?.removeEventListener("resize", resized)
		viewport?.removeEventListener("scroll", sync)
		window.removeEventListener("resize", resized)
		html.removeAttribute("data-typing")
		html.style.removeProperty("--kb")
	}
}

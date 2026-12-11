import { useSyncExternalStore } from "react"

/**
 * Two themes, as `.dark` / `.light` on <html> (styles.css: `:root` is the
 * light token set, `.dark` the dark one), each over its own wallpaper: the
 * Quadrangle by day for light, the cherry tree under the street lamp for
 * dark (__root.tsx, styles/workspace.css).
 *
 * The stored choice wins; with none, the system's `prefers-color-scheme`
 * decides, and keeps deciding while nothing is stored. `THEME_BOOT` puts it
 * on <html> before first paint (in __root.tsx's head), so no frame shows the
 * other theme, and preloads only that theme's wallpaper. Without
 * JS the prerendered `dark` stays.
 */

export type Theme = "light" | "dark"

export const THEME_KEY = "compsoc-theme"

/** The browser's chrome around the page: each theme's --background
    (gray 50, gray 950). */
export const THEME_COLOR: Record<Theme, string> = {
	light: "#f9fafb",
	dark: "#030712",
}

/** What the head script preloads for a theme: its wallpaper. */
export type ThemeAssets = Record<Theme, { srcset: string }>

/**
 * The head script: the theme on <html> (its class, the theme-color and
 * color-scheme metas) and a preload for its wallpaper, before
 * first paint.
 */
export const themeBoot = (assets: ThemeAssets) =>
	`(function(){var h=document.documentElement,t,a=${JSON.stringify(assets)},c=${JSON.stringify(THEME_COLOR)};try{t=localStorage.getItem(${JSON.stringify(THEME_KEY)})}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";h.classList.remove("light","dark");h.classList.add(t);var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=c[t];m=document.querySelector('meta[name="color-scheme"]');if(m)m.content=t;var l=document.createElement("link");l.rel="preload";l.as="image";l.type="image/webp";l.imageSrcset=a[t].srcset;l.imageSizes="100vw";document.head.appendChild(l)})()`

const read = (): Theme =>
	document.documentElement.classList.contains("light")
		? "light"
		: "dark"

const stored = (): Theme | null => {
	try {
		const value = localStorage.getItem(THEME_KEY)
		return value === "light" || value === "dark"
			? value
			: null
	} catch {
		return null
	}
}

const listeners = new Set<() => void>()

/**
 * Put a theme on the page. A cut: for the frame that changes it nothing
 * transitions (`data-theme-cut`, styles.css), so no colour fades.
 */
function apply(theme: Theme) {
	const html = document.documentElement
	if (read() === theme && html.classList.contains(theme))
		return
	html.setAttribute("data-theme-cut", "")
	html.classList.remove("light", "dark")
	html.classList.add(theme)
	document
		.querySelector('meta[name="theme-color"]')
		?.setAttribute("content", THEME_COLOR[theme])
	document
		.querySelector('meta[name="color-scheme"]')
		?.setAttribute("content", theme)
	// Styles computed with transitions off, then on again.
	void document.body.offsetHeight
	requestAnimationFrame(() =>
		html.removeAttribute("data-theme-cut"),
	)
	for (const listener of listeners) listener()
}

/** Choose a theme: stored, and on the page at once. */
export function setTheme(theme: Theme) {
	try {
		localStorage.setItem(THEME_KEY, theme)
	} catch {}
	apply(theme)
}

/** The other one. */
export const toggleTheme = () =>
	setTheme(read() === "dark" ? "light" : "dark")

const subscribe = (listener: () => void) => {
	listeners.add(listener)
	// With nothing stored, the system decides, also while the page is open.
	const query = matchMedia("(prefers-color-scheme: light)")
	const onSystem = () => {
		if (!stored()) apply(query.matches ? "light" : "dark")
	}
	query.addEventListener("change", onSystem)
	return () => {
		listeners.delete(listener)
		query.removeEventListener("change", onSystem)
	}
}

/** The theme on the page (the prerendered `dark` until hydrated). */
export const useTheme = (): Theme =>
	useSyncExternalStore(subscribe, read, () => "dark")

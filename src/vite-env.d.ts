/// <reference types="vite/client" />

declare module "*?format=webp&w=100" {
	const src: string
	export default src
}

declare module "*?format=webp&w=200" {
	const src: string
	export default src
}

declare module "*?format=webp&w=400" {
	const src: string
	export default src
}

declare module "*?format=webp&w=1000" {
	const src: string
	export default src
}

declare module "*?format=webp&w=1400" {
	const src: string
	export default src
}

declare module "*?format=webp&w=96&blur=2&quality=50" {
	const src: string
	export default src
}

/** vite-imagetools `as=img`: largest variant plus a srcset across all widths. */
declare module "*&as=img" {
	const img: {
		src: string
		w: number
		h: number
		srcset?: string
	}
	export default img
}

/** Injected by `define` in vite.config.ts from committee.json. */
declare const __COMMITTEE_SIZE__: string
declare const __BUILD_YEAR__: number
declare const __EVENT_STATS__: {
	total: number
	since: number
	/** [year, events that year], oldest first. */
	perYear: Array<[number, number]>
	/** [month "YYYY-MM" in Irish time, events that month], oldest first; empty months are absent. */
	perMonth: Array<[string, number]>
}
declare const __HOME_EVENTS__: {
	builtAt: string
	/**
	 * The weekly hack night as its last eight meetings actually ran (weekday
	 * and time shared by at least six of them), or null when there is no such
	 * pattern. `place` is null when the building varied.
	 */
	regular: {
		title: string
		weekday: string
		time: string
		place: string | null
		held: number
		last: string
	} | null
	upcoming: Array<import("#/hooks/useHomeEvents").HomeEvent>
	recent: Array<import("#/hooks/useHomeEvents").HomeEvent>
}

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
	perYear: Array<{ year: number; count: number }>
	latest: Array<{
		Title: string
		StartDatetime: string
		EndDatetime: string
		Location: string
		EventURL: string
	}>
}

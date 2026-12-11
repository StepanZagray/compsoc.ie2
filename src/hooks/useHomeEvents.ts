import { useEffect, useState } from "react"

export type HomeEvent = {
	id: number
	title: string
	location: string
	start: string
	end: string
	url: string
}

const data = __HOME_EVENTS__

/**
 * What's on next, what was on last, and the weekly hack night as it has
 * actually been running (`regular`, null when its slot isn't settled), for the
 * home page.
 *
 * The build inlines the few events that could be either (vite.config.ts).
 * Which side of "now" each falls on is decided by the visitor's clock, but
 * only after hydration: the prerendered HTML and the first client render both
 * use the build time, so they always agree.
 */
export function useHomeEvents() {
	const [now, setNow] = useState(() =>
		Date.parse(data.builtAt),
	)
	useEffect(() => setNow(Date.now()), [])

	const upcoming = data.upcoming.filter(
		(event) => Date.parse(event.end) >= now,
	)
	const passed = data.upcoming
		.filter((event) => Date.parse(event.end) < now)
		.reverse()
	return {
		upcoming,
		recent: [...passed, ...data.recent].slice(0, 4),
		regular: data.regular,
	}
}

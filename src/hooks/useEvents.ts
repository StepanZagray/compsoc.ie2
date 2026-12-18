import { useEffect, useState } from "react"
import { useIsHydrating } from "#/hooks/useIsHydrating"
import {
	type EventsScope,
	type EventType,
	getEvents,
} from "#/services/events"

/**
 * Events for one snapshot scope, fetched once per page load and shared by
 * every caller. The snapshots only change on rebuild, so nothing is refetched.
 *
 * Only runs in the browser (inside an effect), so prerendered HTML and the
 * first client render both show the loading state and hydrate cleanly.
 */

const RETRY_DELAYS_MS = [1000, 2000, 4000]

const resolved = new Map<EventsScope, Array<EventType>>()
const pending = new Map<
	EventsScope,
	Promise<Array<EventType>>
>()

async function fetchWithRetry(
	scope: EventsScope,
): Promise<Array<EventType>> {
	for (let attempt = 0; ; attempt++) {
		try {
			return await getEvents(scope)
		} catch (error) {
			const delay = RETRY_DELAYS_MS[attempt]
			if (delay === undefined) throw error
			await new Promise((resolve) =>
				setTimeout(resolve, delay),
			)
		}
	}
}

function loadEvents(
	scope: EventsScope,
): Promise<Array<EventType>> {
	let request = pending.get(scope)
	if (!request) {
		request = fetchWithRetry(scope).then(
			(events) => {
				resolved.set(scope, events)
				return events
			},
			(error) => {
				// Let a later visit to the tab try again.
				pending.delete(scope)
				throw error
			},
		)
		pending.set(scope, request)
	}
	return request
}

/**
 * Start fetching a scope before anything renders it (the events page does,
 * as its code loads), so the archive is there with the page and is not seen
 * arriving after it. A failure is left for the hook to retry.
 */
export function preloadEvents(scope: EventsScope) {
	loadEvents(scope).catch(() => {})
}

type EventsState = {
	scope: EventsScope
	events?: Array<EventType>
	failed?: boolean
}

export function useEvents(scope: EventsScope) {
	const [state, setState] = useState<EventsState | null>(
		null,
	)
	// Bumped by `retry`: re-runs the effect, which starts a fresh request
	// because a failed scope has already been dropped from `pending`.
	const [attempt, setAttempt] = useState(0)

	// biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` only triggers a re-run.
	useEffect(() => {
		// No early return for cached scopes: the fetch may have finished between
		// this render and the effect, and only setState re-renders the page.
		// A settled scope resolves from `pending` without a network request.
		let active = true
		loadEvents(scope).then(
			(events) => {
				if (active) setState({ scope, events })
			},
			() => {
				if (active) setState({ scope, failed: true })
			},
		)
		return () => {
			active = false
		}
	}, [scope, attempt])

	// A scope fetched earlier renders straight from the cache, without a
	// loading frame. Never while hydrating (a preload may have filled the
	// cache by then), so this never disagrees with the prerendered HTML.
	const hydrating = useIsHydrating()
	const cached = hydrating ? undefined : resolved.get(scope)
	const current = state?.scope === scope ? state : null
	const events = cached ?? current?.events
	return {
		events: events ?? [],
		isLoading: !events && !current?.failed,
		isError: !events && !!current?.failed,
		/** After a failure: back to loading, and fetch again. */
		retry: () => {
			setState(null)
			setAttempt((n) => n + 1)
		},
	}
}

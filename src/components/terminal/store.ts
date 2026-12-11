/**
 * What the shell has printed live: one entry per file opened at a prompt.
 * The shell (plain DOM) adds a slot under the command and names the window
 * it wants there; `ShellViews` (React) renders that window into the slot.
 */
export type View = {
	key: number
	/** The element in the terminal's scrollback the window is rendered into. */
	slot: HTMLElement
	/** The page the window belongs to, and the window. */
	path: string
	id: string
	/** The window whose terminal it was opened in. */
	host: string
}

let views: readonly View[] = []
let nextKey = 1
const listeners = new Set<() => void>()

function set(next: readonly View[]) {
	views = next
	for (const listener of listeners) listener()
}

export function openView(
	slot: HTMLElement,
	path: string,
	id: string,
	host: string,
) {
	set([...views, { key: nextKey++, slot, path, id, host }])
}

/** Close every view printed inside `within` (a scrollback being cleared). */
export function closeViews(within: HTMLElement) {
	const kept = views.filter(
		(view) => !within.contains(view.slot),
	)
	if (kept.length !== views.length) set(kept)
}

export function subscribeViews(listener: () => void) {
	listeners.add(listener)
	return () => {
		listeners.delete(listener)
	}
}

export const currentViews = () => views

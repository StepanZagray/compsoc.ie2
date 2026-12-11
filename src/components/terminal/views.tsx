import { useRouter } from "@tanstack/react-router"
import {
	Component,
	type ComponentType,
	type ReactNode,
	Suspense,
	useEffect,
	useSyncExternalStore,
} from "react"
import { createPortal } from "react-dom"
import { Embed } from "#/components/desktop/desktop"
import {
	closeViews,
	currentViews,
	subscribeViews,
	type View,
} from "./store"

const NONE: readonly View[] = []

/** A printed window that threw: the terminal says so, the page carries on. */
class Guard extends Component<
	{ name: string; children: ReactNode },
	{ failed: boolean }
> {
	state = { failed: false }
	static getDerivedStateFromError() {
		return { failed: true }
	}
	render() {
		if (this.state.failed)
			return (
				<div className="term-out term-error">
					{this.props.name}: Input/output error
				</div>
			)
		return this.props.children
	}
}

/**
 * Every window the shell has printed, each rendered into its slot in a
 * terminal's scrollback: the page it belongs to, embedded for that one
 * window. Mounted by DesktopProvider when the shell arrives.
 */
export function ShellViews() {
	const router = useRouter()
	const views = useSyncExternalStore(
		subscribeViews,
		currentViews,
		() => NONE,
	)

	// A slot whose terminal has gone (its page was left) is closed.
	useEffect(() => {
		for (const view of views)
			if (!view.slot.isConnected) closeViews(view.slot)
	})

	const routes = router.routesByPath as unknown as Record<
		string,
		{ options: { component?: ComponentType } } | undefined
	>
	return views.map((view) => {
		const Page = routes[view.path]?.options.component
		if (!Page || !view.slot.isConnected) return null
		return createPortal(
			<Guard name={view.id}>
				<Suspense
					fallback={
						<div className="term-out term-muted">
							reading…
						</div>
					}
				>
					<Embed
						path={view.path}
						only={view.id}
						host={view.host}
					>
						<Page />
					</Embed>
				</Suspense>
			</Guard>,
			view.slot,
			String(view.key),
		)
	})
}

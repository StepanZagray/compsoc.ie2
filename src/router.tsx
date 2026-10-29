import { createRouter as createTanStackRouter } from "@tanstack/react-router"
import { workspaceOf } from "./constants/workspaces"
import { routeTree } from "./routeTree.gen"

export function getRouter() {
	const router = createTanStackRouter({
		routeTree,

		// Pages are prerendered as <route>/index.html, which static hosts
		// (Cloudflare Pages, GitHub Pages) serve at <route>/ and 308/301-redirect
		// to from <route>. Linking to the slash form avoids that redirect on every
		// hard load and keeps links consistent with the canonical URLs.
		trailingSlash: "always",

		scrollRestoration: true,
		defaultPreload: "intent",
		defaultPreloadStaleTime: 0,
		// Pages are workspaces: navigation slides like a Hyprland workspace
		// switch (see "Workspace switch" in styles.css).
		defaultViewTransition: true,
	})

	// Slide toward the workspace being opened: a higher number comes in from
	// the right, a lower one from the left.
	if (typeof document !== "undefined") {
		router.subscribe(
			"onBeforeNavigate",
			({ fromLocation, toLocation }) => {
				if (!fromLocation) return
				const from = workspaceOf(fromLocation.pathname)
				const to = workspaceOf(toLocation.pathname)
				// Same page (a tab or search change): no slide.
				document.documentElement.dataset.wsDir =
					fromLocation.pathname === toLocation.pathname
						? "none"
						: to < from
							? "prev"
							: "next"
			},
		)
	}

	return router
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>
	}
}

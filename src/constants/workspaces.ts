/** The bar's workspaces, in order: each page is one. */
export const WORKSPACES: ReadonlyArray<{
	n: number
	name: string
	link: string
}> = [
	{ n: 1, name: "Home", link: "/" },
	{ n: 2, name: "Events", link: "/events" },
	{ n: 3, name: "Account", link: "/account" },
	{ n: 4, name: "Committee", link: "/committee" },
	{ n: 5, name: "Contact", link: "/contact" },
]

/** Workspace number for a path; pages off the bar (constitution, 404) sit after them. */
export function workspaceOf(pathname: string): number {
	const path = pathname.replace(/\/$/, "") || "/"
	return (
		WORKSPACES.find((ws) => ws.link === path)?.n ??
		WORKSPACES.length + 1
	)
}

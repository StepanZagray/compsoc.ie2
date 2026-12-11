/**
 * The desktop engine: workspaces are pages, windows sit in a horizontal
 * strip of columns (Hyprland's scrolling layout), one is focused, the
 * strip scrolls to it. See docs/design-tokens.md, "The desktop".
 */
export {
	Column,
	type ColumnWidth,
	type DesktopApi,
	DesktopProvider,
	useDesktop,
	useEmbed,
	useRouteSearch,
	useWindowState,
	type WindowState,
	Workspace,
} from "./desktop"
export { cwdOf } from "./engine"
export * from "./timing"

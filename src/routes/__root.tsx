import { TanStackDevtools } from "@tanstack/react-devtools"
import {
	createRootRoute,
	HeadContent,
	Scripts,
	useRouter,
} from "@tanstack/react-router"
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools"
import {
	type CSSProperties,
	useEffect,
	useState,
} from "react"
import appleTouchIconUrl from "#/assets/img/compsoc/apple-touch-icon.png?format=webp&w=200"
import faviconUrl from "#/assets/img/compsoc/favicon.png?format=webp&w=200"
// Each theme's wallpaper (light: the Quadrangle by day; dark: the cherry
// tree under the street lamp). The windows' glass blurs it live
// (styles.css, --glass and --blur).
import wallpaperLight from "#/assets/img/university/UoG.jpg?format=webp&w=640;1024;1440;1920&quality=60&as=img"
import wallpaperDark from "#/assets/img/university/UoG3.jpg?format=webp&w=640;1024;1440;1920&quality=60&as=img"
import {
	DesktopProvider,
	timingStyle,
	useDesktop,
	WS_MS,
} from "#/components/desktop"
import {
	isNotFound,
	useShownPath,
} from "#/components/desktop/desktop"
import { NotFound } from "#/components/NotFound"
import { NavigationMenuComponent } from "#/components/ui/navigation-menu"
import { watchKeyboard } from "#/lib/keyboard"
import {
	canonicalUrl,
	DEFAULT_DESCRIPTION,
	DEFAULT_TITLE,
	SITE_NAME,
	SOCIAL_IMAGE,
	SOCIAL_IMAGE_ALT,
} from "#/lib/seo"
import { type Theme, themeBoot } from "#/lib/theme"
import appCss from "../styles.css?url"

export const Route = createRootRoute({
	notFoundComponent: NotFound,
	head: ({ matches }) => {
		const notFound = isNotFound(matches)
		return {
			meta: [
				{
					charSet: "utf-8",
				},
				{
					name: "viewport",
					// A phone's keyboard resizes the page (Android; iOS lays it
					// over the page: src/lib/keyboard.ts), so a field being
					// typed in is never under it.
					content:
						"width=device-width, initial-scale=1.0, interactive-widget=resizes-content",
				},
				// The browser chrome around the page matches the bar (--background):
				// dark here, for a page without JS; the theme's own from the head
				// script (src/lib/theme.ts).
				{
					name: "theme-color",
					content: "#030712",
				},
				{
					name: "color-scheme",
					content: "dark",
				},
				// Site-wide defaults. Individual routes override title/description/
				// canonical via seo() in their own head(); router merges leaf-first.
				// A 404 has no route of its own, so its title and noindex are here.
				{
					title: notFound
						? "Not found | CompSoc"
						: DEFAULT_TITLE,
				},
				...(notFound
					? [{ name: "robots", content: "noindex" }]
					: []),
				{
					name: "title",
					content: DEFAULT_TITLE,
				},
				{
					name: "description",
					content: DEFAULT_DESCRIPTION,
				},
				{
					property: "og:type",
					content: "website",
				},
				{
					property: "og:site_name",
					content: SITE_NAME,
				},
				{
					property: "og:locale",
					content: "en_IE",
				},
				{
					property: "og:url",
					content: canonicalUrl("/"),
				},
				{
					property: "og:title",
					content: DEFAULT_TITLE,
				},
				{
					property: "og:description",
					content: DEFAULT_DESCRIPTION,
				},
				{
					property: "og:image",
					content: SOCIAL_IMAGE,
				},
				{
					property: "og:image:alt",
					content: SOCIAL_IMAGE_ALT,
				},
				{
					property: "twitter:card",
					content: "summary_large_image",
				},
				{
					property: "twitter:url",
					content: canonicalUrl("/"),
				},
				{
					property: "twitter:title",
					content: DEFAULT_TITLE,
				},
				{
					property: "twitter:description",
					content: DEFAULT_DESCRIPTION,
				},
				{
					property: "twitter:image",
					content: SOCIAL_IMAGE,
				},
				{
					property: "twitter:image:alt",
					content: SOCIAL_IMAGE_ALT,
				},
			],
			links: [
				{
					rel: "stylesheet",
					href: appCss,
				},
				// All body text is JetBrains Mono. Without a preload the browser only
				// discovers the file after parsing the stylesheet.
				{
					rel: "preload",
					href: "/fonts/jetbrains-mono/jetbrains-mono-v24-latin-variable.woff2",
					as: "font",
					type: "font/woff2",
					crossOrigin: "anonymous",
				},
				// The theme's wallpaper is preloaded by the head script,
				// which knows the theme: only that one is downloaded.
				{
					rel: "icon",
					href: faviconUrl,
				},
				{
					rel: "apple-touch-icon",
					href: appleTouchIconUrl,
				},
			],
		}
	},
	shellComponent: RootDocument,
})

const WALLPAPERS = {
	light: wallpaperLight,
	dark: wallpaperDark,
}

/** The head script's theme and preload (src/lib/theme.ts). */
const THEME_BOOT = themeBoot({
	light: {
		srcset: wallpaperLight.srcset ?? "",
	},
	dark: {
		srcset: wallpaperDark.srcset ?? "",
	},
})

/**
 * One wallpaper per theme, only the theme's shown (styles/workspace.css).
 * Lazy, so the hidden one is never fetched until a switch shows it; the
 * head script preloads the shown one, so it is not late.
 */
function Wallpaper() {
	return (
		<div className="wallpaper" aria-hidden>
			{(["light", "dark"] as Theme[]).map((theme) => (
				<img
					key={theme}
					data-theme={theme}
					src={WALLPAPERS[theme].src}
					srcSet={WALLPAPERS[theme].srcset}
					sizes="100vw"
					width={WALLPAPERS[theme].w}
					height={WALLPAPERS[theme].h}
					alt=""
					loading="lazy"
					decoding="async"
				/>
			))}
		</div>
	)
}

function RootDocument({
	children,
}: {
	children: React.ReactNode
}) {
	const router = useRouter()

	// The workspace on screen is the page the router has rendered: keyed to
	// the committed matches, so a new page mounts once, in a new workspace,
	// in the same commit that renders it. A 404 is one workspace past the
	// last, whatever the path.
	const shownPath = useShownPath()
	// A page opened from another one (not the page that was loaded, which is
	// simply there): its windows are in place at once and what is in them
	// fades in (`.workspace[data-ws]`, styles/workspace.css). Derived while
	// rendering, so it is on the element the new page first paints in, and
	// dropped once that has played, so a window spawned later pops in as
	// usual.
	const [workspace, setWorkspace] = useState({
		path: shownPath,
		opened: false,
	})
	if (workspace.path !== shownPath) {
		setWorkspace({ path: shownPath, opened: true })
	}
	useEffect(() => {
		if (!workspace.opened) return
		const timer = window.setTimeout(
			() =>
				setWorkspace((ws) =>
					ws.opened ? { ...ws, opened: false } : ws,
				),
			WS_MS + 100,
		)
		return () => window.clearTimeout(timer)
	}, [workspace])

	// A phone's keyboard: the bar steps aside and the field stays in sight.
	useEffect(() => watchKeyboard(), [])

	// The desktop scrolls to what a hash names itself (it is inside a window,
	// in the strip), so the router's own hash scrolling is off.
	useEffect(() => {
		router.update({
			...router.options,
			defaultHashScrollIntoView: false,
		})
	}, [router])

	return (
		<html
			lang="en"
			// The theme: dark in the prerendered HTML (and without JS); the
			// head script puts the chosen one here before first paint, so
			// React is told not to mind (src/lib/theme.ts).
			className="dark"
			suppressHydrationWarning
			// The engine's clock (timing.ts) for the stylesheet, in the
			// prerendered HTML so the first window's boot plays before any JS,
			style={
				{
					...timingStyle(),
				} as CSSProperties
			}
		>
			<head>
				<HeadContent />
				<script
					// The theme on <html>, and its wallpaper preloaded, before
					// first paint.
					// biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string, no user input.
					dangerouslySetInnerHTML={{ __html: THEME_BOOT }}
				/>
			</head>
			<body>
				<DesktopProvider>
					<SkipLink />
					{/* One wallpaper behind every workspace. */}
					<Wallpaper />
					<NavigationMenuComponent />
					<div
						key={shownPath}
						data-ws={workspace.opened ? "" : undefined}
						className="workspace"
					>
						<main
							id="main"
							tabIndex={-1}
							// Each page's scroller is its own to the router's scroll
							// restoration, never another page's.
							data-scroll-restoration-id={`main:${shownPath}`}
							className="flex w-full flex-col items-center outline-none"
						>
							{children}
						</main>
					</div>
				</DesktopProvider>
				<TanStackDevtools
					config={{
						position: "bottom-right",
					}}
					plugins={[
						{
							name: "Tanstack Router",
							render: <TanStackRouterDevtoolsPanel />,
						},
					]}
				/>
				<Scripts />
			</body>
		</html>
	)
}

/**
 * The keyboard's first stop: straight to the focused window (or, on a page
 * that is not a strip yet, the page).
 */
function SkipLink() {
	const { running, focusedId, focus } = useDesktop()
	const target = running && focusedId ? focusedId : "main"
	return (
		<a
			href={`#${target}`}
			onClick={(event) => {
				if (!running || !focusedId) return
				event.preventDefault()
				focus(focusedId)
			}}
			className="skip-link window sr-only focus:not-sr-only"
		>
			Skip to content
		</a>
	)
}

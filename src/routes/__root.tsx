import { TanStackDevtools } from "@tanstack/react-devtools"
import {
	createRootRoute,
	HeadContent,
	Scripts,
	useLocation,
} from "@tanstack/react-router"
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools"
import { useEffect, useState } from "react"
import appleTouchIconUrl from "#/assets/img/compsoc/apple-touch-icon.png?format=webp&w=200"
import faviconUrl from "#/assets/img/compsoc/favicon.png?format=webp&w=200"
import wallpaper from "#/assets/img/university/UoG.jpg?format=webp&w=640;1024;1600&quality=60&as=img"
import { NotFound } from "#/components/NotFound"
import { Footer } from "#/components/ui/footer"
import { NavigationMenuComponent } from "#/components/ui/navigation-menu"
import { WindowFocus } from "#/components/ui/window-focus"
import { ActiveSectionProvider } from "#/contexts/active-section"
import {
	canonicalUrl,
	DEFAULT_DESCRIPTION,
	DEFAULT_TITLE,
	SITE_NAME,
	SOCIAL_IMAGE,
	SOCIAL_IMAGE_ALT,
} from "#/lib/seo"
import appCss from "../styles.css?url"

export const Route = createRootRoute({
	notFoundComponent: NotFound,
	head: () => ({
		meta: [
			{
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1.0",
			},
			{
				name: "theme-color",
				content: "#000000",
			},
			// Site-wide defaults. Individual routes override title/description/
			// canonical via seo() in their own head(); router merges leaf-first.
			{
				title: DEFAULT_TITLE,
			},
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
			// Body and display text is Geist, labels are JetBrains Mono. Without
			// a preload the browser only discovers them after the stylesheet.
			{
				rel: "preload",
				href: "/fonts/geist/geist-latin-wght-normal.woff2",
				as: "font",
				type: "font/woff2",
				crossOrigin: "anonymous",
			},
			{
				rel: "preload",
				href: "/fonts/jetbrains-mono/jetbrains-mono-v24-latin-variable.woff2",
				as: "font",
				type: "font/woff2",
				crossOrigin: "anonymous",
			},
			{
				rel: "icon",
				href: faviconUrl,
			},
			{
				rel: "apple-touch-icon",
				href: appleTouchIconUrl,
			},
		],
	}),
	shellComponent: RootDocument,
})

function RootDocument({
	children,
}: {
	children: React.ReactNode
}) {
	const currentPath =
		useLocation().pathname.replace(/\/$/, "") || "/"
	const DESKTOP_BREAKPOINT = 768
	const [isDesktop, setIsDesktop] = useState(() => {
		if (typeof window !== "undefined") {
			return window.innerWidth >= DESKTOP_BREAKPOINT
		}
		return true
	})

	useEffect(() => {
		const onResize = () => {
			setIsDesktop(window.innerWidth >= DESKTOP_BREAKPOINT)
		}
		window.addEventListener("resize", onResize)
		return () =>
			window.removeEventListener("resize", onResize)
	}, [])

	return (
		<html lang="en" className="dark">
			<head>
				<HeadContent />
			</head>
			<body>
				<ActiveSectionProvider
					scrollFocus={currentPath === "/"}
				>
					<NavigationMenuComponent
						currentPath={currentPath}
						isDesktop={isDesktop}
					/>
					{/* The wallpaper: the Quadrangle, dimmed so windows read on it.
					    Fixed, so it stays put while workspaces scroll and slide. */}
					<div
						className="wallpaper pointer-events-none fixed inset-0 -z-10 bg-background"
						aria-hidden
					>
						<img
							src={wallpaper.src}
							srcSet={wallpaper.srcset}
							sizes="100vw"
							width={wallpaper.w}
							height={wallpaper.h}
							alt=""
							fetchPriority="high"
							decoding="async"
							className="h-full w-full select-none object-cover opacity-45"
						/>
					</div>
					<div className="flex min-h-svh w-full flex-col pt-[calc(var(--gap-out)*2+var(--bar-h))]">
						{children}
						<Footer currentPath={currentPath} />
					</div>
					<WindowFocus />
				</ActiveSectionProvider>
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

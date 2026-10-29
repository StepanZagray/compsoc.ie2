import { Link } from "@tanstack/react-router"
import { Clock } from "lucide-react"
import { useEffect, useState } from "react"
import { CompSocLogo } from "#/components/icons"
import {
	WORKSPACES,
	workspaceOf,
} from "#/constants/workspaces"
import { useActiveSection } from "#/contexts/active-section"
import { cn } from "#/lib/utils"
import { LocalTime } from "./local-time"
import { WINDOW_FOCUS_EVENT } from "./window-focus"

export const JOIN_URL =
	"https://socs.universityofgalway.ie/societies/compsoc"

/** One group of the bar, floating on the wallpaper like a waybar module. */
function Module({
	className,
	children,
}: {
	className?: string
	children: React.ReactNode
}) {
	return (
		<div
			className={cn(
				"flex h-full items-center rounded-(--radius) border-2 border-border bg-background/88 px-1.5 shadow-[0_2px_20px_rgb(0_0_0/0.25)] backdrop-blur-md",
				className,
			)}
		>
			{children}
		</div>
	)
}

/**
 * The bar: a floating waybar. Left, the CompSoc lockup (the launcher) and the
 * workspaces, one per page, the current one showing its name. Middle, the
 * focused window's title. Right, the time in Galway and Join.
 */
function NavigationMenuComponent({
	currentPath,
}: {
	isDesktop?: boolean
	currentPath: string
}) {
	const {
		activeSectionId,
		setMenuHovered,
		setTapOverride,
	} = useActiveSection()

	// On the home page the logo lives in the hero and flies up into the bar
	// as the hero scrolls away (useLogoFlight, run by the hero).
	const heroTop =
		currentPath === "/" &&
		(activeSectionId === "hero" || activeSectionId === null)

	const current = workspaceOf(currentPath)

	const [title, setTitle] = useState("")
	useEffect(() => {
		const onFocus = (event: Event) =>
			setTitle((event as CustomEvent<string>).detail)
		window.addEventListener(WINDOW_FOCUS_EVENT, onFocus)
		return () =>
			window.removeEventListener(
				WINDOW_FOCUS_EVENT,
				onFocus,
			)
	}, [])

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: hover only for active-section state
		<header
			className="intro-bar bar fixed inset-x-(--gap-out) top-(--gap-out) z-1000 flex h-(--bar-h) items-stretch justify-between gap-(--gap-in) font-mono text-[0.8125rem]"
			onMouseEnter={() => setMenuHovered(true)}
			onMouseLeave={() => setMenuHovered(false)}
			onTouchEnd={() => setTapOverride("menu")}
		>
			<div className="flex min-w-0 items-stretch gap-(--gap-in)">
				<Module className="px-2.5">
					<Link
						to="/"
						aria-label="CompSoc home"
						data-hero-top={heroTop || undefined}
						className="nav-logo flex h-full items-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
					>
						<CompSocLogo />
					</Link>
				</Module>

				<Module>
					<nav aria-label="Workspaces">
						<ul className="flex items-center gap-0.5">
							{WORKSPACES.map((ws) => {
								const active = ws.n === current
								return (
									<li key={ws.link}>
										<Link
											to={ws.link}
											aria-current={
												active ? "page" : undefined
											}
											aria-label={`${ws.n}: ${ws.name}`}
											className={cn(
												"flex h-7 min-w-7 items-center justify-center gap-1.5 rounded-[calc(var(--radius)-4px)] px-2 outline-none transition-colors duration-300",
												"focus-visible:ring-2 focus-visible:ring-ring",
												active
													? "bg-accent font-semibold text-background"
													: "text-muted-foreground hover:bg-muted hover:text-foreground",
											)}
										>
											<span>{ws.n}</span>
											<span
												className={cn(
													active
														? "inline"
														: "hidden lg:inline",
												)}
											>
												{ws.name.toLowerCase()}
											</span>
										</Link>
									</li>
								)
							})}
						</ul>
					</nav>
				</Module>
			</div>

			{/* The focused window's title, like waybar's hyprland/window. */}
			<Module className="hidden min-w-0 flex-1 justify-center px-4 xl:flex">
				<p
					className="truncate text-muted-foreground"
					aria-live="off"
				>
					{title || "compsoc@galway"}
				</p>
			</Module>

			<div className="flex items-stretch gap-(--gap-in)">
				<Module className="hidden px-3 text-muted-foreground sm:flex">
					<Clock
						className="mr-2 size-3.5 text-accent"
						aria-hidden
					/>
					<span className="sr-only">Time in Galway </span>
					<LocalTime className="tabular-nums" />
				</Module>
				<a
					href={JOIN_URL}
					target="_blank"
					rel="noopener noreferrer"
					className="flex items-center rounded-(--radius) border-2 border-accent bg-accent px-3 font-semibold text-background shadow-[0_2px_20px_rgb(0_0_0/0.25)] outline-none transition-colors duration-300 hover:border-border-accent hover:bg-border-accent focus-visible:ring-2 focus-visible:ring-ring"
				>
					join
				</a>
			</div>
		</header>
	)
}

export { NavigationMenuComponent }

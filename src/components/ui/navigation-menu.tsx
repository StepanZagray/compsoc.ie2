import { Link } from "@tanstack/react-router"
import { Menu, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { CompSocLogo } from "#/components/icons"
import {
	WORKSPACES,
	workspaceOf,
} from "#/constants/workspaces"
import { useActiveSection } from "#/contexts/active-section"
import { cn } from "#/lib/utils"

export const JOIN_URL =
	"https://socs.universityofgalway.ie/societies/compsoc"

/**
 * The bar: one floating strip. The CompSoc lockup, the pages by name, and
 * Join. Below md the pages fold into a menu button that drops a panel of
 * large, labelled rows under the bar.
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
	const [open, setOpen] = useState(false)
	const toggleRef = useRef<HTMLButtonElement>(null)
	const panelRef = useRef<HTMLDivElement>(null)

	// Close on navigation.
	// biome-ignore lint/correctness/useExhaustiveDependencies: close whenever the page changes
	useEffect(() => setOpen(false), [currentPath])

	// While open: Escape closes and returns focus to the button; a tap
	// outside closes.
	useEffect(() => {
		if (!open) return
		panelRef.current
			?.querySelector<HTMLElement>("a")
			?.focus()
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return
			setOpen(false)
			toggleRef.current?.focus()
		}
		const onDown = (event: PointerEvent) => {
			const target = event.target as Node
			if (
				!panelRef.current?.contains(target) &&
				!toggleRef.current?.contains(target)
			)
				setOpen(false)
		}
		document.addEventListener("keydown", onKey)
		document.addEventListener("pointerdown", onDown)
		return () => {
			document.removeEventListener("keydown", onKey)
			document.removeEventListener("pointerdown", onDown)
		}
	}, [open])

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: hover only for active-section state
		<header
			className="intro-bar bar fixed inset-x-(--gap-out) top-(--gap-out) z-1000"
			onMouseEnter={() => setMenuHovered(true)}
			onMouseLeave={() => setMenuHovered(false)}
			onTouchEnd={() => setTapOverride("menu")}
		>
			<div className="flex h-(--bar-h) items-center justify-between gap-3 rounded-(--radius) border-2 border-border bg-background/90 pr-1.5 pl-3 shadow-[0_2px_20px_rgb(0_0_0/0.25)] backdrop-blur-md">
				<Link
					to="/"
					aria-label="CompSoc home"
					data-hero-top={heroTop || undefined}
					className="nav-logo flex h-full items-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					<CompSocLogo />
				</Link>

				<nav aria-label="Main" className="hidden md:block">
					<ul className="flex items-center gap-1">
						{WORKSPACES.map((ws) => {
							const active = ws.n === current
							return (
								<li key={ws.link}>
									<Link
										to={ws.link}
										aria-current={
											active ? "page" : undefined
										}
										className={cn(
											"flex h-8 items-center rounded-[calc(var(--radius)-4px)] px-3 text-sm outline-none transition-colors duration-300",
											"focus-visible:ring-2 focus-visible:ring-ring",
											active
												? "bg-muted font-medium text-foreground-light"
												: "text-muted-foreground hover:text-foreground-light",
										)}
									>
										{ws.name}
									</Link>
								</li>
							)
						})}
					</ul>
				</nav>

				<div className="flex items-center gap-1.5">
					<a
						href={JOIN_URL}
						target="_blank"
						rel="noopener noreferrer"
						className="flex h-8 items-center rounded-[calc(var(--radius)-4px)] bg-accent px-3 font-semibold text-background text-sm outline-none transition-colors duration-300 hover:bg-border-accent focus-visible:ring-2 focus-visible:ring-ring"
					>
						Join
					</a>
					<button
						ref={toggleRef}
						type="button"
						aria-expanded={open}
						aria-controls="mobile-menu"
						aria-label={open ? "Close menu" : "Open menu"}
						onClick={() => setOpen((o) => !o)}
						className="flex size-10 items-center justify-center rounded-[calc(var(--radius)-4px)] text-foreground-light outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
					>
						{open ? (
							<X className="size-5" aria-hidden />
						) : (
							<Menu className="size-5" aria-hidden />
						)}
					</button>
				</div>
			</div>

			{/* Phones: the pages as a panel under the bar, one big row each. */}
			<div
				ref={panelRef}
				id="mobile-menu"
				data-open={open || undefined}
				inert={!open}
				className="mobile-menu mt-(--gap-in) rounded-(--radius) border-2 border-border bg-background/95 p-1.5 shadow-[0_2px_20px_rgb(0_0_0/0.35)] backdrop-blur-md md:hidden"
			>
				<nav aria-label="Main">
					<ul>
						{WORKSPACES.map((ws) => {
							const active = ws.n === current
							return (
								<li key={ws.link}>
									<Link
										to={ws.link}
										aria-current={
											active ? "page" : undefined
										}
										className={cn(
											"flex h-12 items-center justify-between rounded-[calc(var(--radius)-4px)] px-3 text-base outline-none",
											"focus-visible:ring-2 focus-visible:ring-ring",
											active
												? "bg-muted font-medium text-foreground-light"
												: "text-foreground",
										)}
									>
										{ws.name}
										{active && (
											<span className="size-1.5 rounded-full bg-accent" />
										)}
									</Link>
								</li>
							)
						})}
					</ul>
				</nav>
			</div>
		</header>
	)
}

export { NavigationMenuComponent }

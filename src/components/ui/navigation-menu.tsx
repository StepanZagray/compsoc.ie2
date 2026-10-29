import { Link } from "@tanstack/react-router"
import { ArrowUpRight } from "lucide-react"
import {
	type CSSProperties,
	useEffect,
	useRef,
	useState,
} from "react"
import {
	CompSocLogo,
	HamburgerMenuIcon,
} from "#/components/icons"
import { useActiveSection } from "#/contexts/active-section"
import { cn } from "#/lib/utils"
import { LocalTime } from "./local-time"
import { RollText } from "./roll-text"

export const JOIN_URL =
	"https://socs.universityofgalway.ie/societies/compsoc"

const mainMenuItems = [
	{ text: "Home", link: "/" },
	{ text: "Events", link: "/events" },
	{ text: "Account", link: "/account" },
	{ text: "Committee", link: "/committee" },
	{ text: "Contact", link: "/contact" },
]

function NavigationMenuComponent({
	isDesktop,
	currentPath,
}: {
	isDesktop: boolean
	currentPath: string
}) {
	const {
		activeSectionId,
		setMenuHovered,
		setTapOverride,
	} = useActiveSection()
	const menuActive = activeSectionId === "menu"

	// On the home page the logo lives in the hero and flies up into the bar as
	// the hero scrolls away (useLogoFlight, run by the hero). `heroTop` drives
	// the CSS state before hydration and under reduced motion (null: before the first scroll
	// measurement, when a home page load is always at the hero).
	const heroTop =
		currentPath === "/" &&
		(activeSectionId === "hero" || activeSectionId === null)

	const [isFullscreenMenuOpen, setisFullscreenMenuOpen] =
		useState(false)

	// Close mobile overlay when resizing to desktop
	useEffect(() => {
		if (isDesktop) setisFullscreenMenuOpen(false)
	}, [isDesktop])

	const toggleRef = useRef<HTMLButtonElement>(null)
	const menuRef = useRef<HTMLDivElement>(null)
	const open = isFullscreenMenuOpen

	// While open: Escape closes, Tab stays within the toggle and the menu
	// links, and the page behind doesn't scroll.
	useEffect(() => {
		if (!open) return
		const menu = menuRef.current
		const toggle = toggleRef.current
		if (!menu || !toggle) return

		const links = () =>
			Array.from(
				menu.querySelectorAll<HTMLElement>("a[href]"),
			)
		links()[0]?.focus()

		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setisFullscreenMenuOpen(false)
				toggle.focus()
				return
			}
			if (event.key !== "Tab") return
			const order = [toggle, ...links()]
			const at = order.indexOf(
				document.activeElement as HTMLElement,
			)
			const next = event.shiftKey
				? (at - 1 + order.length) % order.length
				: (at + 1) % order.length
			event.preventDefault()
			order[at === -1 ? 0 : next].focus()
		}
		document.addEventListener("keydown", onKeyDown)
		const root = document.documentElement
		const overflow = root.style.overflow
		root.style.overflow = "hidden"
		return () => {
			document.removeEventListener("keydown", onKeyDown)
			root.style.overflow = overflow
		}
	}, [open])

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: hover only for active-section state
		<div
			className="intro-bar fixed top-0 left-0 z-1000 w-screen"
			onMouseEnter={() => setMenuHovered(true)}
			onMouseLeave={() => setMenuHovered(false)}
			onTouchEnd={() => setTapOverride("menu")}
		>
			<div
				className={cn(
					"absolute inset-0 border-b bg-background/70 backdrop-blur-xl backdrop-saturate-150 transition-colors duration-500",
					menuActive
						? "border-border-secondary"
						: "border-border/70",
				)}
				aria-hidden
			/>
			<div className="shell relative flex h-16 items-center justify-between gap-6">
				<Link
					to="/"
					aria-label="CompSoc home"
					data-hero-top={heroTop || undefined}
					className="nav-logo flex h-full items-center rounded-md focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
				>
					<CompSocLogo />
				</Link>

				{/* Where and when: a quiet line of metadata, like a status bar. */}
				<p className="label hidden items-center gap-3 text-muted-foreground xl:flex">
					<span className="relative flex size-1.5">
						<span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-60 motion-reduce:animate-none" />
						<span className="relative size-1.5 rounded-full bg-accent" />
					</span>
					<span>Galway, IE</span>
					<span className="text-border-secondary">/</span>
					<LocalTime className="tabular-nums" />
					<span className="text-border-secondary">/</span>
					<span>53.28°N 9.06°W</span>
				</p>

				{/* Desktop navigation — visible from md up via CSS only (no flicker on load) */}
				<nav
					aria-label="Main"
					className="hidden items-center gap-1 md:flex"
				>
					<ul className="flex list-none items-center">
						{mainMenuItems.map((item) => {
							const current = currentPath === item.link
							return (
								<li key={item.link}>
									<Link
										to={item.link}
										aria-current={
											current ? "page" : undefined
										}
										className={cn(
											"group/roll relative flex h-10 items-center gap-2 rounded-full px-3.5 text-[0.875rem] outline-none transition-colors lg:px-4",
											"focus-visible:ring-3 focus-visible:ring-ring/50",
											current
												? "text-foreground-light"
												: "text-muted-foreground hover:text-foreground-light",
										)}
									>
										<span
											className={cn(
												"size-1 rounded-full bg-accent transition-[opacity,scale] duration-500",
												current
													? "opacity-100"
													: "scale-0 opacity-0",
											)}
											aria-hidden
										/>
										<RollText>{item.text}</RollText>
									</Link>
								</li>
							)
						})}
					</ul>
					<a
						href={JOIN_URL}
						target="_blank"
						rel="noopener noreferrer"
						className="group/roll ml-3 inline-flex h-10 items-center gap-2 rounded-full bg-foreground-light pr-2 pl-4 font-medium text-[0.875rem] text-background outline-none transition-[background-color] duration-500 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
					>
						<RollText>Join CompSoc</RollText>
						<span className="flex size-6 items-center justify-center overflow-hidden rounded-full bg-background text-foreground-light">
							<ArrowUpRight className="size-3.5 transition-transform duration-500 ease-(--ease-out-expo) group-hover/roll:rotate-45" />
						</span>
					</a>
				</nav>

				{/* Mobile toggle — visible below md via CSS only */}
				<button
					ref={toggleRef}
					type="button"
					aria-expanded={open}
					aria-controls="mobile-menu"
					onClick={() => setisFullscreenMenuOpen(!open)}
					className="label relative z-40 -mr-2 flex h-11 items-center gap-2 rounded-full px-2 text-foreground-light outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden"
				>
					<span className="relative inline-flex h-[1.4em] overflow-hidden">
						<span
							className={cn(
								"block transition-transform duration-500 ease-(--ease-out-expo)",
								open && "-translate-y-full",
							)}
						>
							Menu
						</span>
						<span
							aria-hidden
							className={cn(
								"absolute top-full block transition-transform duration-500 ease-(--ease-out-expo)",
								open && "-translate-y-full",
							)}
						>
							Close
						</span>
					</span>
					<HamburgerMenuIcon isOpen={open} />
				</button>
			</div>

			{/* Mobile menu: a full-screen sheet over the page, bar included (the
			    toggle stays on top). Always mounted so it can animate out as
			    well as in; `inert` takes it out of focus and the a11y tree while
			    closed. md:hidden so it never shows on desktop. */}
			<div
				ref={menuRef}
				id="mobile-menu"
				data-open={open || undefined}
				inert={!open}
				className="mobile-menu absolute top-0 left-0 z-30 flex h-dvh w-screen flex-col bg-background md:hidden"
			>
				<nav
					aria-label="Main"
					className="shell flex flex-1 flex-col justify-end pt-24 pb-8"
				>
					<ul className="flex list-none flex-col">
						{mainMenuItems.map((item, i) => {
							const current = currentPath === item.link
							return (
								<li
									key={item.link}
									className="mobile-menu-item overflow-hidden border-border border-b first:border-t"
									style={{ "--i": i } as CSSProperties}
								>
									<Link
										to={item.link}
										onClick={() =>
											setisFullscreenMenuOpen(false)
										}
										aria-current={
											current ? "page" : undefined
										}
										className={cn(
											"flex items-baseline justify-between py-3 outline-none",
											"focus-visible:text-accent",
											current
												? "text-foreground-light"
												: "text-muted-foreground",
										)}
									>
										<span className="display text-[min(3.25rem,13vw)]">
											{item.text}
										</span>
										<span className="label text-muted-foreground">
											{String(i + 1).padStart(2, "0")}
										</span>
									</Link>
								</li>
							)
						})}
					</ul>
					<div
						className="mobile-menu-item mt-8 overflow-hidden"
						style={
							{
								"--i": mainMenuItems.length,
							} as CSSProperties
						}
					>
						<div className="flex items-center justify-between">
							<a
								href={JOIN_URL}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex h-12 items-center gap-2 rounded-full bg-foreground-light pr-2 pl-5 font-medium text-background"
							>
								Join CompSoc
								<span className="flex size-8 items-center justify-center rounded-full bg-background text-foreground-light">
									<ArrowUpRight className="size-4" />
								</span>
							</a>
							<LocalTime className="label text-muted-foreground tabular-nums" />
						</div>
					</div>
				</nav>
			</div>
		</div>
	)
}

export { NavigationMenuComponent }

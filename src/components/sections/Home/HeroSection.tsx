import { ArrowDown, ArrowUpRight } from "lucide-react"
import {
	type CSSProperties,
	type ReactNode,
	type Ref,
	useEffect,
	useRef,
	useState,
} from "react"
import { DiscordIcon } from "#/components/icons/DiscordIcon"
import { InstagramIcon } from "#/components/icons/InstagramIcon"
import { RollText } from "#/components/ui/roll-text"
import { useActiveSection } from "#/contexts/active-section"
import { useIsHydrating } from "#/hooks/useIsHydrating"
import { useLogoFlight } from "#/hooks/useLogoFlight"
import { useMagnetic } from "#/hooks/useMagnetic"
import { useTypewriter } from "#/hooks/useTypewriter"
import { prefersReducedMotion } from "#/lib/motion"
import { cn } from "#/lib/utils"
import { ASCII_LOGO, ASCII_LOGO_COLS } from "./ascii-logo"
import { StatusPanel } from "./StatusPanel"

/** The logo "prints" one terminal row at a time; see .intro-print in styles.css. */
const row = (n: number) => ({ "--row": n }) as CSSProperties
/** Stagger index for the intro's rises and fades. */
const at = (i: number) => ({ "--i": i }) as CSSProperties

const JOIN_URL =
	"https://socs.universityofgalway.ie/societies/compsoc"

/**
 * The home hero: a poster. A row of terminal metadata, the pixel logo (which
 * later flies up into the bar, see useLogoFlight), and the society's name set
 * as large as the screen allows, with the rotating word in the serif italic.
 * The ground is ink with a faint dot grid and a soft light that follows the
 * pointer.
 */
const HeroSection = () => {
	const sectionRef = useRef<HTMLElement>(null)
	const {
		activeSectionId,
		registerSection,
		setTapOverride,
	} = useActiveSection()
	const active =
		activeSectionId === "hero" || activeSectionId === null

	useEffect(
		() => registerSection("hero", sectionRef),
		[registerSection],
	)

	// The CSS intro only plays when home is the page that was loaded (its
	// hydration render), never after client-side navigation. Latched so the
	// class stays for this page view once hydration is over.
	const hydrating = useIsHydrating()
	const [intro] = useState(hydrating)

	// The light follows the pointer (mouse/trackpad only), one write per frame.
	useEffect(() => {
		const section = sectionRef.current
		if (
			!section ||
			prefersReducedMotion() ||
			!window.matchMedia(
				"(hover: hover) and (pointer: fine)",
			).matches
		) {
			return
		}
		let frame = 0
		let x = 0
		let y = 0
		const onMove = (event: PointerEvent) => {
			const rect = section.getBoundingClientRect()
			x = event.clientX - rect.left
			y = event.clientY - rect.top
			frame ||= requestAnimationFrame(() => {
				frame = 0
				section.style.setProperty("--mx", `${x}px`)
				section.style.setProperty("--my", `${y}px`)
			})
		}
		section.addEventListener("pointermove", onMove)
		return () => {
			cancelAnimationFrame(frame)
			section.removeEventListener("pointermove", onMove)
		}
	}, [])

	const word = useTypewriter(
		[
			"Computer",
			"Developer",
			"Technology",
			"AI",
			"Cybersecurity",
		],
		75,
		1800,
		active,
	)
	const logoRef = useRef<SVGSVGElement>(null)
	useLogoFlight(logoRef)

	return (
		<section
			ref={sectionRef}
			className={cn(
				"relative flex min-h-[40rem] w-full flex-col overflow-hidden pt-16 md:h-svh md:min-h-[44rem]",
				intro && "intro",
			)}
			style={
				{
					"--mx": "70%",
					"--my": "30%",
				} as CSSProperties
			}
			onTouchEnd={() => setTapOverride("hero")}
		>
			{/* The ground: a dot grid, faded out toward the edges, and a soft
			    light that follows the pointer. */}
			<div
				className="pointer-events-none absolute inset-0"
				aria-hidden
			>
				<div
					className="absolute inset-0 opacity-[0.35]"
					style={{
						backgroundImage:
							"radial-gradient(circle at 1px 1px, var(--border-secondary) 1px, transparent 0)",
						backgroundSize: "28px 28px",
						maskImage:
							"radial-gradient(ellipse 80% 70% at 50% 40%, black, transparent 85%)",
					}}
				/>
				<div
					className="absolute inset-0 transition-[background] duration-300"
					style={{
						background:
							"radial-gradient(600px circle at var(--mx) var(--my), color-mix(in oklch, var(--accent) 14%, transparent), transparent 70%)",
					}}
				/>
			</div>

			<div className="shell relative flex flex-1 flex-col">
				{/* Metadata row. */}
				<div className="label intro-fade grid grid-cols-2 items-center gap-4 border-border border-b py-4 text-muted-foreground md:grid-cols-12">
					<span className="md:col-span-3">
						(01){" "}
						<span className="text-foreground">Index</span>
					</span>
					<span className="hidden md:col-span-5 md:block">
						Ireland's oldest computer society — est. 1977
					</span>
					<span className="flex items-center justify-end gap-2 md:col-span-4">
						<span className="text-accent">~ ❯</span>
						<span className="intro-command inline-block overflow-hidden whitespace-nowrap align-bottom text-foreground">
							compsoc
						</span>
						<Cursor className="intro-command-cursor" />
					</span>
				</div>

				<div className="flex flex-1 flex-col justify-between gap-8 pt-8 pb-6 md:pt-8">
					{/* Logo and standfirst. */}
					<div className="grid items-start gap-8 md:grid-cols-12">
						<AsciiLogo
							ref={logoRef}
							className="shrink-0 text-[0.5rem] md:col-span-4 md:text-[0.5625rem] lg:text-[0.625rem]"
						/>
						<p
							className="intro-fade max-w-md text-balance text-lg text-muted-foreground leading-snug md:col-span-5 md:col-start-8 md:text-xl lg:col-span-4 lg:col-start-5"
							style={at(4)}
						>
							Workshops, hackathons, Capture the Flag and
							our own servers — run by students, for{" "}
							<span className="text-foreground-light">
								anyone curious about computers
							</span>
							.
						</p>
						<StatusPanel
							className="intro-fade hidden lg:col-span-3 lg:col-start-10 lg:block"
							style={at(5)}
						/>
					</div>

					{/* The name. Each line rises out of its own mask; the
					    rotating word has a line to itself so its changing
					    length can't reflow anything. */}
					<div>
						<h1 className="display text-foreground-light">
							<span className="line-mask rise text-[clamp(1.75rem,4.2vw,4.25rem)] tracking-[-0.035em]">
								<span>University of Galway's</span>
							</span>
							<span className="sr-only">
								Computer Society
							</span>
							<span
								className="line-mask rise text-[clamp(4rem,16.5vw,9.5rem)] md:text-[min(12.5vw,19vh)]"
								aria-hidden
							>
								<span style={at(1)}>
									<span className="serif-accent pr-[0.06em] text-accent">
										{word}
									</span>
									<span className="ml-[0.04em] inline-block h-[0.72em] w-[0.06em] translate-y-[0.04em] cursor-blink bg-accent" />
								</span>
							</span>
							<span
								className="line-mask rise text-[clamp(4rem,16.5vw,9.5rem)] md:-mt-[0.06em] md:text-right md:text-[min(12.5vw,19vh)]"
								aria-hidden
							>
								<span style={at(2)}>Society</span>
							</span>
						</h1>

						<div
							className="intro-fade mt-8 flex flex-wrap items-center justify-between gap-6 border-border border-t pt-6 md:mt-10"
							style={at(6)}
						>
							<div className="flex items-center gap-2">
								<JoinButton />
								<IconLink
									href="https://instagram.com/compsocgalway/"
									label="Instagram"
								>
									<InstagramIcon className="size-[1.125rem]" />
								</IconLink>
								<IconLink
									href="https://discord.compsoc.ie/"
									label="Discord"
								>
									<DiscordIcon className="size-[1.125rem]" />
								</IconLink>
							</div>
							<a
								href="#about"
								className="label group/roll hidden items-center gap-3 text-muted-foreground transition-colors hover:text-foreground-light sm:flex"
							>
								<RollText>Scroll to explore</RollText>
								<span className="flex size-9 items-center justify-center rounded-full border border-border">
									<ArrowDown className="size-3.5 animate-bounce motion-reduce:animate-none" />
								</span>
							</a>
						</div>
					</div>
				</div>
			</div>
		</section>
	)
}

type Pixel = "a" | "f" | "_"

/**
 * One row of half-block text as pixel runs: [colour, first column, width,
 * vertical offset within the row (0 for the top half, 0.5 for the bottom)].
 */
function rowPixels(
	runs: ReadonlyArray<readonly [string, string, string]>,
) {
	const top: Pixel[] = []
	const bottom: Pixel[] = []
	for (const [text, fg, bg] of runs) {
		for (const char of text) {
			const [t, b] =
				char === "█"
					? [fg, fg]
					: char === "▀"
						? [fg, bg]
						: char === "▄"
							? [bg, fg]
							: ["_", "_"]
			top.push(t as Pixel)
			bottom.push(b as Pixel)
		}
	}
	const spans = (line: Pixel[]) => {
		const out: Array<[Pixel, number, number]> = []
		line.forEach((pixel, x) => {
			const last = out[out.length - 1]
			if (
				last &&
				last[0] === pixel &&
				last[1] + last[2] === x
			) {
				last[2]++
			} else if (pixel !== "_") {
				out.push([pixel, x, 1])
			}
		})
		return out
	}
	return [
		...spans(top).map((span) => [...span, 0] as const),
		...spans(bottom).map((span) => [...span, 0.5] as const),
	]
}

const LOGO_ROWS = ASCII_LOGO.map(rowPixels)

/**
 * The CompSoc logo as a fastfetch "image logo": the half-block art from
 * ascii-logo.ts, drawn as SVG pixels so there are no seams between glyphs.
 * Sized in em to sit exactly on the text grid: each cell is 0.6em x 1em, the
 * JetBrains Mono advance at line-height 1. Each text row prints separately.
 */
function AsciiLogo({
	className,
	ref,
}: {
	className?: string
	ref?: Ref<SVGSVGElement>
}) {
	const width = ASCII_LOGO_COLS * 0.6
	return (
		<svg
			viewBox={`0 0 ${width} ${LOGO_ROWS.length}`}
			style={{
				width: `${width}em`,
				height: `${LOGO_ROWS.length}em`,
			}}
			ref={ref}
			shapeRendering="crispEdges"
			className={className}
			aria-hidden
		>
			{LOGO_ROWS.map((pixels, y) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: static generated art
				<g key={y} className="intro-print" style={row(y)}>
					{pixels.map(([pixel, x, w, dy]) => (
						<rect
							key={`${dy}-${x}`}
							x={x * 0.6}
							y={y + dy}
							width={w * 0.6}
							height={0.5}
							className={
								pixel === "a"
									? "fill-accent"
									: "fill-foreground"
							}
						/>
					))}
				</g>
			))}
		</svg>
	)
}

/**
 * Block cursor. Hollow when the window isn't focused, like kitty or foot.
 */
function Cursor({
	hollow = false,
	className,
}: {
	hollow?: boolean
	className?: string
}) {
	return (
		<span
			className={cn(
				"inline-block h-[1.15em] w-[0.6em] translate-y-[0.2em] border-2 border-foreground",
				hollow ? "bg-transparent" : "bg-foreground",
				className,
			)}
			aria-hidden
		/>
	)
}

/** The call to action: a pill that leans toward the pointer. */
function JoinButton() {
	const ref = useRef<HTMLAnchorElement>(null)
	useMagnetic(ref, 0.12)
	return (
		<a
			ref={ref}
			href={JOIN_URL}
			target="_blank"
			rel="noopener noreferrer"
			className={cn(
				"group/roll relative inline-flex h-12 items-center gap-3 overflow-hidden whitespace-nowrap rounded-full bg-foreground-light pr-1.5 pl-5 font-medium text-background outline-none",
				"transition-colors duration-500 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50",
			)}
		>
			<RollText>Join the society</RollText>
			<span className="flex size-9 items-center justify-center rounded-full bg-background text-foreground-light">
				<ArrowUpRight className="size-4 transition-transform duration-500 ease-(--ease-out-expo) group-hover/roll:rotate-45" />
			</span>
		</a>
	)
}

function IconLink({
	href,
	label,
	children,
}: {
	href: string
	label: string
	children: ReactNode
}) {
	const ref = useRef<HTMLAnchorElement>(null)
	useMagnetic(ref, 0.25)
	return (
		<a
			ref={ref}
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			aria-label={label}
			className={cn(
				"relative inline-flex size-12 items-center justify-center rounded-full border border-border text-foreground outline-none",
				"transition-colors duration-500 hover:border-foreground-light hover:bg-foreground-light hover:text-background",
				"focus-visible:ring-3 focus-visible:ring-ring/50",
			)}
		>
			{children}
		</a>
	)
}

export default HeroSection

import { ArrowDown, ArrowUpRight } from "lucide-react"
import {
	type CSSProperties,
	type ReactNode,
	type Ref,
	useEffect,
	useRef,
	useState,
} from "react"
import logoUrl from "#/assets/img/compsoc/compsoc_logo.png?format=webp&w=400"
import { DiscordIcon } from "#/components/icons/DiscordIcon"
import { InstagramIcon } from "#/components/icons/InstagramIcon"
import { RollText } from "#/components/ui/roll-text"
import { Sparkle } from "#/components/ui/sparkle"
import { useActiveSection } from "#/contexts/active-section"
import { useIsHydrating } from "#/hooks/useIsHydrating"
import { useLogoFlight } from "#/hooks/useLogoFlight"
import { useMagnetic } from "#/hooks/useMagnetic"
import { useTypewriter } from "#/hooks/useTypewriter"
import { prefersReducedMotion } from "#/lib/motion"
import { cn } from "#/lib/utils"
import { StatusPanel } from "./StatusPanel"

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
	const logoRef = useRef<HTMLImageElement>(null)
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
						<OrbitLogo
							logoRef={logoRef}
							className="md:col-span-4"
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
								className="line-mask rise text-[clamp(3rem,12.5vw,9.5rem)] md:text-[min(11vw,19vh)]"
								aria-hidden
							>
								<span style={at(1)}>
									<span className="display-accent pr-[0.06em] text-accent">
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

/**
 * The CompSoc hexagon in an orbit, after the CTF poster's globe: a tilted
 * dashed ring that slowly turns, and sparkles that twinkle around it. The
 * logo itself is what flies up into the bar (useLogoFlight).
 */
function OrbitLogo({
	logoRef,
	className,
}: {
	logoRef: Ref<HTMLImageElement>
	className?: string
}) {
	return (
		<div
			className={cn(
				"intro-fade relative flex h-36 w-48 items-center justify-center md:h-44 md:w-60",
				className,
			)}
			style={at(1)}
		>
			<svg
				viewBox="0 0 240 120"
				className="pointer-events-none absolute inset-x-0 top-1/2 h-auto w-full -translate-y-1/2 -rotate-[14deg] overflow-visible text-accent"
				aria-hidden
			>
				{/* Back half of the orbit, behind the logo. */}
				<ellipse
					cx="120"
					cy="60"
					rx="116"
					ry="34"
					fill="none"
					stroke="currentColor"
					strokeOpacity="0.35"
					strokeWidth="1.25"
					strokeDasharray="2 6"
					className="orbit-spin"
				/>
			</svg>
			<img
				ref={logoRef}
				src={logoUrl}
				alt=""
				width={400}
				height={400}
				fetchPriority="high"
				className="relative h-28 w-28 select-none object-contain md:h-32 md:w-32"
			/>
			<svg
				viewBox="0 0 240 120"
				className="pointer-events-none absolute inset-x-0 top-1/2 h-auto w-full -translate-y-1/2 -rotate-[14deg] overflow-visible text-accent"
				aria-hidden
			>
				{/* Front half, over the logo. */}
				<path
					d="M4 60a116 34 0 0 0 232 0"
					fill="none"
					stroke="currentColor"
					strokeWidth="2.5"
					strokeLinecap="round"
				/>
			</svg>
			<Sparkle
				className="absolute -top-1 left-2 size-7 text-accent"
				twinkle
			/>
			<Sparkle
				className="absolute top-6 left-0 size-3 text-accent"
				twinkle
				delay={700}
			/>
			<Sparkle
				className="absolute right-1 bottom-2 size-4 text-foreground-light"
				twinkle
				delay={1400}
			/>
		</div>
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

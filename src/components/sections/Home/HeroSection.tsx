import {
	type CSSProperties,
	useEffect,
	useRef,
	useState,
} from "react"
import logoUrl from "#/assets/img/compsoc/compsoc_logo.png?format=webp&w=400"
import wallpaper from "#/assets/img/university/UoG.jpg?format=webp&w=640;1024;1600&quality=60&as=img"
import { DiscordIcon } from "#/components/icons/DiscordIcon"
import { InstagramIcon } from "#/components/icons/InstagramIcon"
import { Prompt, Window } from "#/components/ui/window"
import { useActiveSection } from "#/contexts/active-section"
import { useIsHydrating } from "#/hooks/useIsHydrating"
import { useLogoFlight } from "#/hooks/useLogoFlight"
import { useTypewriter } from "#/hooks/useTypewriter"
import { cn } from "#/lib/utils"
import { NumberOfCommitteeMembers } from "#/services/committee-size"
import { ActivityWindow } from "./ActivityWindow"
import { UpNextWindow } from "./UpNextSection"

const JOIN_URL =
	"https://socs.universityofgalway.ie/societies/compsoc"
const format = new Intl.NumberFormat("en-IE")
const at = (i: number) => ({ "--i": i }) as CSSProperties

const facts: Array<[string, string]> = [
	["est", "1977, as UCG"],
	["uptime", `${__BUILD_YEAR__ - 1977} years`],
	["members", format.format(1388)],
	["committee", `${NumberOfCommitteeMembers} volunteers`],
	[
		"events",
		`${__EVENT_STATS__.total} since ${__EVENT_STATS__.since}`,
	],
	["host", "Áras na Mac Léinn"],
]

/** fastfetch's colour row: the theme's own colours, nothing added. */
const palette = [
	"bg-background",
	"bg-muted",
	"bg-border",
	"bg-ring",
	"bg-muted-foreground",
	"bg-foreground",
	"bg-secondary",
	"bg-accent",
	"bg-border-accent",
]

/**
 * The first workspace. A kitty window that has just run fastfetch, CompSoc's
 * logo beside its readout and the society's name as the title; tiled next to
 * it, the calendar and a btop-style activity graph. On the first load the
 * windows open one after another (CSS only, from the prerendered HTML).
 */
const HeroSection = () => {
	const sectionRef = useRef<HTMLElement>(null)
	const { activeSectionId, registerSection } =
		useActiveSection()
	const active =
		activeSectionId === "hero" || activeSectionId === null
	useEffect(
		() => registerSection("hero", sectionRef),
		[registerSection],
	)

	const hydrating = useIsHydrating()
	const [intro] = useState(hydrating)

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
				"relative isolate mx-auto grid w-full max-w-[110rem] gap-(--gap-in) px-(--gap-out) pb-(--gap-out) lg:h-[calc(100svh-var(--bar-h)-var(--gap-out)*2)] lg:min-h-[38rem] lg:grid-cols-12 lg:grid-rows-2",
				intro && "intro",
			)}
		>
			{/* The desktop: the hero is the one place the site shows its
			    wallpaper, through the gaps between the windows. It reaches up
			    under the bar and fades out into the page below. */}
			<div
				className="pointer-events-none absolute inset-x-0 -top-[calc(var(--gap-out)*2+var(--bar-h))] bottom-0 -z-10 overflow-hidden"
				style={{
					maskImage:
						"linear-gradient(to bottom, black 75%, transparent)",
				}}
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
					className="h-full w-full select-none object-cover opacity-50"
				/>
			</div>
			<Window
				title="kitty — fastfetch"
				enter={false}
				className="lg:col-span-8 lg:row-span-2"
				style={at(0)}
				bodyClassName="flex flex-col p-5 md:p-7"
			>
				<Prompt command="fastfetch" />

				<div className="flex flex-1 flex-col items-start gap-8 py-8 md:flex-row md:items-center md:gap-12 md:py-10 xl:gap-16">
					<img
						ref={logoRef}
						src={logoUrl}
						alt=""
						width={400}
						height={400}
						fetchPriority="high"
						className="size-32 shrink-0 select-none object-contain md:size-48 xl:size-60"
					/>

					<div className="min-w-0 flex-1">
						<p className="font-mono text-sm">
							<span className="text-accent">compsoc</span>
							<span className="text-muted-foreground">
								@
							</span>
							<span className="text-accent">galway</span>
						</p>
						<p
							className="font-mono text-border text-sm"
							aria-hidden
						>
							──────────────
						</p>
						<h1 className="mt-4 font-semibold text-[clamp(2rem,4.6vw,4.25rem)] text-foreground-light leading-[1.02] tracking-[-0.035em]">
							<span className="block font-medium text-[0.5em] text-muted-foreground tracking-[-0.02em]">
								University of Galway's
							</span>
							<span className="sr-only">
								Computer Society
							</span>
							<span
								aria-hidden
								className="block whitespace-nowrap"
							>
								<span className="text-accent">{word}</span>
								<span className="ml-[0.06em] inline-block h-[0.8em] w-[0.42em] translate-y-[0.1em] cursor-blink bg-accent/80" />
							</span>
							<span aria-hidden className="block">
								Society
							</span>
						</h1>

						<dl className="mt-7 grid max-w-md grid-cols-[6.5rem_1fr] gap-y-0.5 font-mono text-sm">
							{facts.map(([key, value]) => (
								<div key={key} className="contents">
									<dt className="text-accent">{key}</dt>
									<dd className="truncate text-foreground">
										{value}
									</dd>
								</div>
							))}
						</dl>
						<div className="mt-4 flex" aria-hidden>
							{palette.map((swatch) => (
								<span
									key={swatch}
									className={cn(
										"h-4 w-6 first:rounded-l-sm last:rounded-r-sm",
										swatch,
									)}
								/>
							))}
						</div>

						<div className="mt-8 flex flex-wrap items-center gap-2">
							<a
								href={JOIN_URL}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex h-11 items-center rounded-md bg-accent px-5 font-mono font-semibold text-background text-sm outline-none transition-colors duration-300 hover:bg-border-accent focus-visible:ring-2 focus-visible:ring-ring"
							>
								Join the society
							</a>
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
					</div>
				</div>

				<Prompt>
					{" "}
					<span
						className={cn(
							"inline-block h-[1.1em] w-[0.6em] translate-y-[0.2em] bg-foreground",
							active && "cursor-blink",
						)}
						aria-hidden
					/>
				</Prompt>
			</Window>

			<UpNextWindow
				className="lg:col-span-4"
				style={at(1)}
			/>
			<ActivityWindow
				className="lg:col-span-4"
				style={at(2)}
			/>
		</section>
	)
}

function IconLink({
	href,
	label,
	children,
}: {
	href: string
	label: string
	children: React.ReactNode
}) {
	return (
		<a
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			aria-label={label}
			className="inline-flex size-11 items-center justify-center rounded-md border-2 border-border text-foreground outline-none transition-colors duration-300 hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-ring"
		>
			{children}
		</a>
	)
}

export default HeroSection

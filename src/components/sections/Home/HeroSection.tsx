import { Link } from "@tanstack/react-router"
import { useCallback, useEffect, useRef } from "react"
import logoUrl from "#/assets/img/compsoc/compsoc_logo.png?format=webp&w=400"
import quad from "#/assets/img/university/UoG.jpg?format=webp&w=1400"
import { useActiveSection } from "#/contexts/active-section"
import { useLogoFlight } from "#/hooks/useLogoFlight"
import { GlyphCampus } from "./GlyphCampus"

const JOIN_URL =
	"https://socs.universityofgalway.ie/societies/compsoc"

/**
 * The thesis: the Quadrangle as a computer would print it, with a lens onto
 * the real thing. The headline and the two actions sit on the ground colour
 * at the bottom, clear of the picture; the figure caption reports what the
 * lens is over.
 */
const HeroSection = () => {
	const sectionRef = useRef<HTMLElement>(null)
	const readoutRef = useRef<HTMLSpanElement>(null)
	const { registerSection } = useActiveSection()
	useEffect(
		() => registerSection("hero", sectionRef),
		[registerSection],
	)
	const logoRef = useRef<HTMLImageElement>(null)
	useLogoFlight(logoRef)

	const onReadout = useCallback((text: string) => {
		if (readoutRef.current)
			readoutRef.current.textContent = text
	}, [])

	return (
		<section
			ref={sectionRef}
			className="relative isolate -mt-[calc(var(--gap-out)*2+var(--bar-h))] flex h-svh min-h-[38rem] flex-col overflow-hidden md:min-h-[44rem]"
		>
			<GlyphCampus
				src={quad}
				trackRef={sectionRef}
				onReadout={onReadout}
				className="glyph-campus absolute inset-0 -z-20 h-full w-full"
			/>
			{/* Ground under the words: the picture gives way to the page. */}
			<div
				aria-hidden
				className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_top,var(--background)_0%,var(--background)_30%,transparent_72%)] md:bg-[linear-gradient(to_top,var(--background)_0%,var(--background)_18%,transparent_62%)]"
			/>

			<div className="mx-auto mt-auto w-full max-w-6xl px-4 md:px-8">
				<img
					ref={logoRef}
					src={logoUrl}
					alt=""
					width={400}
					height={400}
					fetchPriority="high"
					className="size-16 select-none object-contain md:size-24"
				/>
				<h1 className="display mt-5 max-w-[14ch] text-[clamp(2.5rem,1rem+6.4vw,6.75rem)] text-foreground-light md:mt-7">
					Ireland’s oldest computer society.
				</h1>
				<div className="mt-6 flex flex-col gap-6 md:mt-8 md:flex-row md:items-end md:justify-between">
					<p className="max-w-[46ch] text-base text-muted-foreground leading-relaxed md:text-lg">
						University of Galway's Computer and Networking
						Society, running since 1977. Talks, workshops,
						CTFs and LAN parties, and a server account for
						every member.
					</p>
					<div className="flex shrink-0 flex-wrap gap-2">
						<a
							href={JOIN_URL}
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex h-11 items-center rounded-md bg-accent px-5 font-semibold text-background text-sm outline-none transition-colors duration-300 hover:bg-border-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
						>
							Join CompSoc
						</a>
						<Link
							to="/events/"
							search={{ tab: "upcoming", q: "" }}
							className="inline-flex h-11 items-center rounded-md border border-border bg-background/60 px-5 font-medium text-foreground-light text-sm outline-none backdrop-blur-sm transition-colors duration-300 hover:border-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
						>
							See what's on
						</Link>
					</div>
				</div>
			</div>

			<div className="mx-auto mt-10 flex w-full max-w-6xl items-baseline justify-between gap-4 border-border border-t px-4 py-3 font-mono text-muted-foreground text-xs md:mt-14 md:px-8">
				<p className="min-w-0 truncate">
					Fig. 1 — The Quadrangle, University of Galway
					<span className="max-md:hidden">
						{" "}
						· 53.279° N 9.060° W
					</span>
				</p>
				<span
					ref={readoutRef}
					className="shrink-0 tabular-nums max-sm:hidden"
					aria-hidden
				/>
			</div>
		</section>
	)
}

export default HeroSection

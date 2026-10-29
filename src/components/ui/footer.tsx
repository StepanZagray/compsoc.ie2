import { Link } from "@tanstack/react-router"
import { ArrowUpRight } from "lucide-react"
import {
	type CSSProperties,
	useEffect,
	useRef,
} from "react"
import universityLogoUrl from "#/assets/img/university/universityofgalway.jpg?format=webp&w=100"
import { useActiveSection } from "#/contexts/active-section"
import { useWindowEnter } from "#/hooks/useWindowEnter"
import { LocalTime } from "./local-time"
import { RollText } from "./roll-text"

const JOIN_URL =
	"https://socs.universityofgalway.ie/societies/compsoc"
const EMAIL = "compsoc@socs.universityofgalway.ie"

const pages = [
	{ text: "Home", link: "/" },
	{ text: "Events", link: "/events" },
	{ text: "Account", link: "/account" },
	{ text: "Committee", link: "/committee" },
	{ text: "Contact", link: "/contact" },
	{ text: "Constitution", link: "/constitution" },
]

const elsewhere = [
	{
		text: "Instagram",
		href: "https://instagram.com/compsocgalway/",
	},
	{ text: "Discord", href: "https://discord.compsoc.ie/" },
	{ text: "YourSpace", href: JOIN_URL },
]

const WORDMARK = "CompSoc"

/**
 * Every page ends the same way: a big invitation to join, the index, and the
 * wordmark set edge to edge, cropped by the bottom of the page.
 */
export function Footer(_props: { currentPath?: string }) {
	const footerRef = useRef<HTMLElement>(null)
	const {
		registerSection,
		setFooterHovered,
		setTapOverride,
	} = useActiveSection()

	useEffect(
		() => registerSection("footer", footerRef),
		[registerSection],
	)
	useWindowEnter(footerRef, 0.1)

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: hover only for active-section state, not a control
		<footer
			ref={footerRef}
			className="reveal relative mt-24 w-full overflow-hidden border-border border-t md:mt-40"
			onMouseEnter={() => setFooterHovered(true)}
			onMouseLeave={() => setFooterHovered(false)}
			onTouchEnd={() => setTapOverride("footer")}
		>
			<div className="shell">
				{/* The invitation. */}
				<div className="grid gap-10 pt-16 pb-16 md:grid-cols-12 md:pt-24 md:pb-24">
					<p className="label fade-up text-muted-foreground md:col-span-3">
						<span className="text-accent">~ ❯</span> ./join
					</p>
					<div className="md:col-span-9">
						<h2 className="display text-[clamp(2.75rem,8vw,8.5rem)] text-foreground-light">
							<span className="line-mask rise">
								<span>Come build</span>
							</span>
							<span className="line-mask rise">
								<span style={{ "--i": 1 } as CSSProperties}>
									<span className="display-accent text-accent">
										something
									</span>{" "}
									with us.
								</span>
							</span>
						</h2>
						<div className="fade-up mt-10 flex flex-wrap items-center gap-x-8 gap-y-5 md:mt-14">
							<a
								href={JOIN_URL}
								target="_blank"
								rel="noopener noreferrer"
								className="group/roll inline-flex h-14 items-center gap-3 rounded-full bg-foreground-light pr-2 pl-6 font-medium text-background text-lg outline-none transition-colors duration-500 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
							>
								<RollText>Become a member</RollText>
								<span className="flex size-10 items-center justify-center rounded-full bg-background text-foreground-light">
									<ArrowUpRight className="size-5 transition-transform duration-500 ease-(--ease-out-expo) group-hover/roll:rotate-45" />
								</span>
							</a>
							<a
								href={`mailto:${EMAIL}`}
								className="text-link text-muted-foreground transition-colors hover:text-foreground-light"
							>
								{EMAIL}
							</a>
						</div>
					</div>
				</div>

				{/* The index. */}
				<div className="grid grid-cols-2 gap-x-6 gap-y-10 border-border border-t py-12 md:grid-cols-12">
					<FooterColumn
						title="Index"
						className="md:col-span-3 md:col-start-4"
					>
						{pages.map((page) => (
							<li key={page.link}>
								<Link
									to={page.link}
									className="group/roll text-foreground transition-colors hover:text-accent"
								>
									<RollText>{page.text}</RollText>
								</Link>
							</li>
						))}
					</FooterColumn>
					<FooterColumn
						title="Elsewhere"
						className="md:col-span-3"
					>
						{elsewhere.map((item) => (
							<li key={item.text}>
								<a
									href={item.href}
									target="_blank"
									rel="noopener noreferrer"
									className="group/roll inline-flex items-center gap-1 text-foreground transition-colors hover:text-accent"
								>
									<RollText>{item.text}</RollText>
									<ArrowUpRight
										className="size-3.5 text-muted-foreground"
										aria-hidden
									/>
								</a>
							</li>
						))}
					</FooterColumn>
					<FooterColumn
						title="Find us"
						className="col-span-2 md:col-span-3"
					>
						<li className="text-foreground">
							Áras na Mac Léinn
						</li>
						<li className="text-muted-foreground">
							University of Galway
						</li>
						<li className="text-muted-foreground">
							Galway, Ireland
						</li>
						<li className="label mt-3 text-muted-foreground tabular-nums">
							Local time <LocalTime />
						</li>
					</FooterColumn>
				</div>

				<div className="flex flex-col gap-4 border-border border-t py-6 text-muted-foreground text-sm md:flex-row md:items-center md:justify-between">
					<div className="flex items-center gap-3">
						<img
							src={universityLogoUrl}
							alt="University of Galway"
							width={100}
							height={100}
							loading="lazy"
							decoding="async"
							className="size-7 rounded-sm object-contain"
						/>
						<p>
							© 1977–{__BUILD_YEAR__} University of Galway
							Computer Society
						</p>
					</div>
					<button
						type="button"
						onClick={() =>
							window.scrollTo({
								top: 0,
								behavior: "smooth",
							})
						}
						className="group/roll label self-start text-muted-foreground transition-colors hover:text-foreground-light md:self-auto"
					>
						<RollText>Back to top ↑</RollText>
					</button>
				</div>
			</div>

			{/* The wordmark, edge to edge, its feet cropped by the page. */}
			<div
				className="pointer-events-none select-none overflow-hidden"
				aria-hidden
			>
				<p className="font-(family-name:--font-wide) flex -skew-x-12 justify-center whitespace-nowrap font-extrabold text-[16.5vw] text-foreground-light leading-[0.8] tracking-[-0.07em]">
					{WORDMARK.split("").map((letter, i) => (
						<span
							// biome-ignore lint/suspicious/noArrayIndexKey: static wordmark
							key={i}
							className="line-mask rise"
						>
							<span
								style={{ "--i": i } as CSSProperties}
								className="translate-y-[14%]"
							>
								{letter}
							</span>
						</span>
					))}
				</p>
			</div>
		</footer>
	)
}

function FooterColumn({
	title,
	className,
	children,
}: {
	title: string
	className?: string
	children: React.ReactNode
}) {
	return (
		<div className={className}>
			<p className="label mb-4 text-muted-foreground">
				{title}
			</p>
			<ul className="flex flex-col gap-1.5 text-[0.9375rem]">
				{children}
			</ul>
		</div>
	)
}

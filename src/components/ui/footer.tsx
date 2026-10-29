import { Link } from "@tanstack/react-router"
import { useEffect, useRef } from "react"
import universityLogoUrl from "#/assets/img/university/universityofgalway.jpg?format=webp&w=100"
import { WORKSPACES } from "#/constants/workspaces"
import { useActiveSection } from "#/contexts/active-section"
import { Prompt } from "./window"

const JOIN_URL =
	"https://socs.universityofgalway.ie/societies/compsoc"
const EMAIL = "compsoc@socs.universityofgalway.ie"

const elsewhere = [
	{
		text: "Instagram",
		href: "https://instagram.com/compsocgalway/",
	},
	{ text: "Discord", href: "https://discord.compsoc.ie/" },
	{ text: "YourSpace", href: JOIN_URL },
]

/** Every page ends here: an invitation to join, the pages, and where to find us. */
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

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: hover only for active-section state, not a control
		<footer
			ref={footerRef}
			className="mt-auto w-full border-border border-t bg-menu/40"
			onMouseEnter={() => setFooterHovered(true)}
			onMouseLeave={() => setFooterHovered(false)}
			onTouchEnd={() => setTapOverride("footer")}
		>
			<div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 md:grid-cols-12 md:px-8 md:py-16">
				<div className="col-span-2 md:col-span-5">
					<Prompt command="./join" />
					<p className="heading-2 mt-3 max-w-sm text-foreground-light">
						Bring a laptop, or don't. Everyone's welcome.
					</p>
					<a
						href={JOIN_URL}
						target="_blank"
						rel="noopener noreferrer"
						className="mt-6 inline-flex h-11 items-center rounded-md bg-accent px-5 font-semibold text-background text-sm outline-none transition-colors duration-300 hover:bg-border-accent focus-visible:ring-2 focus-visible:ring-ring"
					>
						Join on YourSpace
					</a>
				</div>

				<FooterColumn
					title="Pages"
					className="md:col-span-2"
				>
					{WORKSPACES.map((ws) => (
						<li key={ws.link}>
							<Link
								to={ws.link}
								className="text-foreground transition-colors hover:text-accent"
							>
								{ws.name}
							</Link>
						</li>
					))}
					<li>
						<Link
							to="/constitution/"
							className="text-foreground transition-colors hover:text-accent"
						>
							Constitution
						</Link>
					</li>
				</FooterColumn>

				<FooterColumn
					title="Elsewhere"
					className="md:col-span-2"
				>
					{elsewhere.map((item) => (
						<li key={item.text}>
							<a
								href={item.href}
								target="_blank"
								rel="noopener noreferrer"
								className="text-foreground transition-colors hover:text-accent"
							>
								{item.text}
							</a>
						</li>
					))}
				</FooterColumn>

				<FooterColumn
					title="Find us"
					className="md:col-span-3"
				>
					<li className="text-foreground">
						Áras na Mac Léinn
					</li>
					<li className="text-muted-foreground">
						University of Galway
					</li>
					<li>
						<a
							href={`mailto:${EMAIL}`}
							className="break-all text-muted-foreground transition-colors hover:text-accent"
						>
							{EMAIL}
						</a>
					</li>
				</FooterColumn>
			</div>
			<div className="mx-auto flex w-full max-w-6xl items-center gap-3 border-border border-t px-4 py-5 text-muted-foreground text-sm md:px-8">
				<img
					src={universityLogoUrl}
					alt="University of Galway"
					width={100}
					height={100}
					loading="lazy"
					decoding="async"
					className="size-8 rounded-sm object-contain"
				/>
				<p>
					© 1977–{__BUILD_YEAR__} University of Galway
					Computer Society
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
			<p className="font-mono text-muted-foreground text-xs">
				{title}
			</p>
			<ul className="mt-2 flex flex-col text-[0.9375rem] [&>li]:py-1.5">
				{children}
			</ul>
		</div>
	)
}

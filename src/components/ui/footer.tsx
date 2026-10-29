import { Link } from "@tanstack/react-router"
import { useEffect, useRef } from "react"
import universityLogoUrl from "#/assets/img/university/universityofgalway.jpg?format=webp&w=100"
import { WORKSPACES } from "#/constants/workspaces"
import { useActiveSection } from "#/contexts/active-section"
import { LocalTime } from "./local-time"
import { Prompt, Window } from "./window"

const JOIN_URL =
	"https://socs.universityofgalway.ie/societies/compsoc"
const EMAIL = "compsoc@socs.universityofgalway.ie"

const elsewhere = [
	{
		text: "instagram",
		href: "https://instagram.com/compsocgalway/",
	},
	{ text: "discord", href: "https://discord.compsoc.ie/" },
	{ text: "yourspace", href: JOIN_URL },
]

/**
 * The bottom row of every workspace: three small windows. A terminal asking
 * you to join, an `ls` of the site, and where to find us.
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

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: hover only for active-section state, not a control
		<footer
			ref={footerRef}
			className="mx-auto mt-(--gap-in) grid w-full max-w-[110rem] gap-(--gap-in) px-(--gap-out) pb-(--gap-out) md:grid-cols-12"
			onMouseEnter={() => setFooterHovered(true)}
			onMouseLeave={() => setFooterHovered(false)}
			onTouchEnd={() => setTapOverride("footer")}
		>
			<Window
				title="kitty — ./join"
				className="md:col-span-5"
				bodyClassName="flex flex-col justify-between gap-8 p-5 md:p-6"
			>
				<div>
					<Prompt command="./join" />
					<p className="heading-2 mt-4 max-w-sm text-foreground-light">
						Bring a laptop, or don't. Everyone's welcome.
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-3">
					<a
						href={JOIN_URL}
						target="_blank"
						rel="noopener noreferrer"
						className="inline-flex h-10 items-center rounded-md bg-accent px-4 font-mono font-semibold text-background text-sm outline-none transition-colors duration-300 hover:bg-border-accent focus-visible:ring-2 focus-visible:ring-ring"
					>
						Join on YourSpace
					</a>
					<a
						href={`mailto:${EMAIL}`}
						className="font-mono text-muted-foreground text-xs transition-colors hover:text-accent"
					>
						{EMAIL}
					</a>
				</div>
			</Window>

			<Window
				title="kitty — ls ~"
				className="md:col-span-4"
				bodyClassName="p-5 font-mono text-sm md:p-6"
			>
				<Prompt command="ls ~" />
				<ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1.5">
					{WORKSPACES.map((ws) => (
						<li key={ws.link}>
							<Link
								to={ws.link}
								className="text-foreground transition-colors hover:text-accent"
							>
								<span className="text-muted-foreground">
									{ws.n}{" "}
								</span>
								{ws.name.toLowerCase()}/
							</Link>
						</li>
					))}
					<li>
						<Link
							to="/constitution/"
							className="text-foreground transition-colors hover:text-accent"
						>
							<span className="text-muted-foreground">
								·{" "}
							</span>
							constitution.md
						</Link>
					</li>
				</ul>
				<ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 border-border border-t pt-4">
					{elsewhere.map((item) => (
						<li key={item.text}>
							<a
								href={item.href}
								target="_blank"
								rel="noopener noreferrer"
								className="text-accent transition-colors hover:text-border-accent"
							>
								{item.text}
							</a>
						</li>
					))}
				</ul>
			</Window>

			<Window
				title="kitty — where"
				className="md:col-span-3"
				bodyClassName="flex h-full flex-col justify-between gap-6 p-5 font-mono text-sm md:p-6"
			>
				<div>
					<Prompt command="where" />
					<p className="mt-4 text-foreground">
						Áras na Mac Léinn
					</p>
					<p className="text-muted-foreground">
						University of Galway
					</p>
					<p className="mt-2 text-muted-foreground tabular-nums">
						<LocalTime /> Galway
					</p>
				</div>
				<div className="flex items-center gap-3 text-muted-foreground text-xs">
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
			</Window>
		</footer>
	)
}

import { Link } from "@tanstack/react-router"
import { useEffect, useRef } from "react"
import universityLogoUrl from "#/assets/img/university/universityofgalway.jpg?format=webp&w=100"
import { WORKSPACES } from "#/constants/workspaces"
import { useActiveSection } from "#/contexts/active-section"

const JOIN_URL =
	"https://socs.universityofgalway.ie/societies/compsoc"
const EMAIL = "compsoc@socs.universityofgalway.ie"

/** Footer links: 44px rows on phones, tighter from md where a pointer is likely. */
const linkClass =
	"flex min-h-11 items-center text-foreground transition-colors hover:text-accent md:inline-flex md:min-h-0 md:py-1.5"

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
			className="mt-auto w-full border-border border-t"
			onMouseEnter={() => setFooterHovered(true)}
			onMouseLeave={() => setFooterHovered(false)}
			onTouchEnd={() => setTapOverride("footer")}
		>
			<div className="mx-auto w-full max-w-6xl px-4 pt-14 md:px-8 md:pt-20">
				<div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-10">
					<p className="heading-2 max-w-2xl text-foreground-light">
						Bring a laptop, or don't. Everyone's welcome.
					</p>
					<a
						href={JOIN_URL}
						target="_blank"
						rel="noopener noreferrer"
						className="inline-flex h-11 shrink-0 items-center self-start rounded-md bg-accent px-5 font-semibold text-background text-sm outline-none transition-colors duration-300 hover:bg-border-accent focus-visible:ring-2 focus-visible:ring-ring md:self-auto"
					>
						Join on YourSpace
					</a>
				</div>

				<div className="mt-12 grid grid-cols-2 border-border border-t md:mt-16 md:grid-cols-12">
					<FooterColumn
						title="Pages"
						className="md:col-span-3"
					>
						{WORKSPACES.map((ws) => (
							<li key={ws.link}>
								<Link to={ws.link} className={linkClass}>
									{ws.name}
								</Link>
							</li>
						))}
						<li>
							<Link
								to="/constitution/"
								className={linkClass}
							>
								Constitution
							</Link>
						</li>
					</FooterColumn>

					<FooterColumn
						title="Elsewhere"
						className="border-border border-l pl-4 md:col-span-3 md:pl-6"
					>
						{elsewhere.map((item) => (
							<li key={item.text}>
								<a
									href={item.href}
									target="_blank"
									rel="noopener noreferrer"
									className={linkClass}
								>
									{item.text}
								</a>
							</li>
						))}
					</FooterColumn>

					<FooterColumn
						title="Find us"
						className="col-span-2 border-border max-md:border-t md:col-span-6 md:border-l md:pl-6"
					>
						<li className="flex min-h-11 items-center text-foreground md:min-h-0 md:py-1.5">
							Áras na Mac Léinn
						</li>
						<li className="flex min-h-11 items-center text-muted-foreground md:min-h-0 md:py-1.5">
							University of Galway
						</li>
						<li>
							<a
								href={`mailto:${EMAIL}`}
								className="flex min-h-11 items-center break-all font-mono text-muted-foreground text-sm transition-colors hover:text-accent md:inline-flex md:min-h-0 md:py-1.5"
							>
								{EMAIL}
							</a>
						</li>
					</FooterColumn>
				</div>
			</div>

			<div className="mx-auto mt-10 flex w-full max-w-6xl items-center gap-3 px-4 pb-8 md:mt-14 md:px-8">
				<div className="flex w-full items-center gap-3 border-border border-t pt-5">
					<img
						src={universityLogoUrl}
						alt="University of Galway"
						width={100}
						height={100}
						loading="lazy"
						decoding="async"
						className="size-8 rounded-sm object-contain"
					/>
					<p className="label text-muted-foreground">
						© 1977–{__BUILD_YEAR__} University of Galway
						Computer Society
					</p>
				</div>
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
		<div className={`pt-5 pb-4 ${className ?? ""}`}>
			<p className="label text-muted-foreground">{title}</p>
			<ul className="mt-2 flex flex-col text-[0.9375rem]">
				{children}
			</ul>
		</div>
	)
}

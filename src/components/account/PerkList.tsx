import { type CSSProperties, useRef } from "react"
import { SectionHead } from "#/components/sections/Home/AboutSection"
import { useWindowEnter } from "#/hooks/useWindowEnter"

const at = (i: number) => ({ "--i": i }) as CSSProperties

const perks = [
	{
		n: "01",
		name: "Storage",
		figure: "5GB",
		title: "Storage space",
		body: "Every account comes provisioned with 5GB of server space by default.",
		meta: "/home/you",
	},
	{
		n: "02",
		name: "Shell",
		figure: "SSH",
		title: "SSH access",
		body: "You get SSH access to your account, with support for tunnelling if you need it.",
		meta: "tunnelling supported",
	},
	{
		n: "03",
		name: "Mail",
		figure: "@",
		title: "Email",
		body: "Members get their own @compsoc.ie email account.",
		meta: "you@compsoc.ie",
	},
]

/**
 * What an account comes with, as an editorial index: one row per perk, the
 * figure set at poster size, the detail hung off the right-hand columns.
 */
export function PerkList() {
	const ref = useRef<HTMLElement>(null)
	useWindowEnter(ref, 0.12)

	return (
		<section ref={ref} className="reveal">
			<SectionHead
				index="01"
				title="What you get"
				command="cat /etc/motd"
			/>
			<ol className="mt-4 md:mt-6">
				{perks.map((perk, i) => (
					<li
						key={perk.n}
						className="group/perk flex flex-col gap-6 border-border border-b py-10 last:border-b-0 md:grid md:grid-cols-12 md:items-end md:gap-6 md:py-14"
					>
						<p
							className="label fade-up self-start text-muted-foreground md:col-span-3"
							style={at(i)}
						>
							<span className="text-accent">
								({perk.n})
							</span>{" "}
							{perk.name}
						</p>
						<p className="display text-[clamp(5rem,13vw,11.5rem)] text-foreground-light tracking-[-0.06em] transition-colors duration-500 group-hover/perk:text-accent md:col-span-5">
							<span className="line-mask rise">
								<span style={at(i * 0.6)}>
									{perk.figure}
								</span>
							</span>
						</p>
						<div
							className="fade-up max-w-sm md:col-span-4 md:pb-3"
							style={at(i + 1)}
						>
							<h3 className="heading-2 text-foreground-light">
								{perk.title}
							</h3>
							<p className="mt-3 text-[0.9375rem] text-muted-foreground leading-relaxed">
								{perk.body}
							</p>
							<p className="label mt-5 text-muted-foreground normal-case tracking-normal">
								<span className="text-accent">~ ❯</span>{" "}
								{perk.meta}
							</p>
						</div>
					</li>
				))}
			</ol>
		</section>
	)
}

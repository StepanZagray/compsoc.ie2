import type { LucideIcon } from "lucide-react"
import {
	HardDrive,
	Mail,
	SquareTerminal,
} from "lucide-react"

const perks: {
	icon: LucideIcon
	title: string
	detail: string
	body: string
}[] = [
	{
		icon: HardDrive,
		title: "Storage space",
		detail: "5 GB in /home/you",
		body: "Every account comes provisioned with 5GB of server space by default.",
	},
	{
		icon: SquareTerminal,
		title: "SSH access",
		detail: "ssh you@compsoc.ie",
		body: "You get SSH access to your account, with support for tunnelling if you need it.",
	},
	{
		icon: Mail,
		title: "Email",
		detail: "you@compsoc.ie",
		body: "Members get their own @compsoc.ie email account.",
	},
]

/** What an account comes with: three plain cards. */
export function PerkList() {
	return (
		<section aria-labelledby="perks-heading">
			<h2
				id="perks-heading"
				className="heading-2 text-foreground-light"
			>
				What you get
			</h2>
			<ul className="mt-6 grid gap-3 md:grid-cols-3 md:gap-4">
				{perks.map(
					({ icon: Icon, title, detail, body }) => (
						<li
							key={title}
							className="flex flex-col rounded-(--radius) border-2 border-border bg-card p-5 md:p-6"
						>
							<div className="flex items-center gap-4">
								<div className="flex size-11 shrink-0 items-center justify-center rounded-md border-2 border-accent/50 text-accent">
									<Icon className="size-5" aria-hidden />
								</div>
								<div className="min-w-0">
									<h3 className="heading-3 text-foreground-light">
										{title}
									</h3>
									<p className="mt-0.5 font-mono text-accent text-sm">
										{detail}
									</p>
								</div>
							</div>
							<p className="mt-4 text-muted-foreground leading-relaxed">
								{body}
							</p>
						</li>
					),
				)}
			</ul>
		</section>
	)
}

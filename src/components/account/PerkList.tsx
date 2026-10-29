/**
 * What an account comes with, set as a spec sheet: one hairline row per
 * perk, a mono key on the left, then the value and a line on what it means.
 */
const perks: {
	key: string
	value: string
	detail: string
	body: string
}[] = [
	{
		key: "storage",
		value: "5 GB",
		detail: "/home/you",
		body: "Every account comes provisioned with 5GB of server space by default.",
	},
	{
		key: "shell",
		value: "SSH access",
		detail: "ssh you@compsoc.ie",
		body: "You get SSH access to your account, with support for tunnelling if you need it.",
	},
	{
		key: "email",
		value: "Your own address",
		detail: "you@compsoc.ie",
		body: "Members get their own @compsoc.ie email account.",
	},
]

export function PerkList() {
	return (
		<section aria-labelledby="perks-heading">
			<h2
				id="perks-heading"
				className="heading-2 text-foreground-light"
			>
				What you get
			</h2>
			<dl className="mt-6 border-border border-t md:mt-8">
				{perks.map(({ key, value, detail, body }) => (
					<div
						key={key}
						className="grid gap-x-8 gap-y-1 border-border border-b py-5 md:grid-cols-[10rem_minmax(0,1fr)_minmax(0,1.4fr)] md:py-6"
					>
						<dt className="label pt-1 text-muted-foreground">
							{key}
						</dt>
						<dd className="min-w-0">
							<span className="block font-semibold text-foreground-light text-lg leading-snug">
								{value}
							</span>
							<span className="mt-0.5 block break-words font-mono text-foreground text-sm">
								{detail}
							</span>
						</dd>
						<dd className="mt-2 max-w-[60ch] text-muted-foreground leading-relaxed md:mt-0 md:pt-0.5">
							{body}
						</dd>
					</div>
				))}
			</dl>
		</section>
	)
}

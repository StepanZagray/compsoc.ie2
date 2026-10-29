import type { ReactNode } from "react"
import { Prompt, Window } from "#/components/ui/window"

/**
 * What an account comes with, as three terminals tiled side by side: each
 * has just run the command that shows the perk, and says what it is under
 * the output.
 */
export function PerkList() {
	return (
		<div className="grid gap-(--gap-in) md:grid-cols-3">
			<Perk
				command="df -h ~"
				title="Storage space"
				body="Every account comes provisioned with 5GB of server space by default."
			>
				<div className="overflow-x-auto">
					<table className="w-full whitespace-nowrap text-left">
						<thead className="text-muted-foreground">
							<tr>
								<th className="pr-4 font-normal">
									Filesystem
								</th>
								<th className="pr-4 text-right font-normal">
									Size
								</th>
								<th className="pr-4 text-right font-normal">
									Used
								</th>
								<th className="text-right font-normal">
									Avail
								</th>
							</tr>
						</thead>
						<tbody className="text-foreground">
							<tr>
								<td className="pr-4">/home/you</td>
								<td className="pr-4 text-right text-foreground-light">
									5.0G
								</td>
								<td className="pr-4 text-right">0</td>
								<td className="text-right">5.0G</td>
							</tr>
						</tbody>
					</table>
				</div>
			</Perk>

			<Perk
				command="ssh you@compsoc.ie"
				title="SSH access"
				body="You get SSH access to your account, with support for tunnelling if you need it."
			>
				<dl className="grid grid-cols-[auto_1fr] gap-x-4">
					<dt className="text-muted-foreground">host</dt>
					<dd className="truncate">compsoc.ie</dd>
					<dt className="text-muted-foreground">user</dt>
					<dd className="truncate">you</dd>
					<dt className="text-muted-foreground">tunnels</dt>
					<dd className="truncate">supported</dd>
				</dl>
				<p className="mt-2 whitespace-nowrap">
					<span className="text-accent">you@compsoc</span>
					<span className="text-muted-foreground">:~$</span>{" "}
					<span
						aria-hidden
						className="inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-foreground"
					/>
				</p>
			</Perk>

			<Perk
				command="mail"
				title="Email"
				body="Members get their own @compsoc.ie email account."
			>
				<dl className="grid grid-cols-[auto_1fr] gap-x-4">
					<dt className="text-muted-foreground">address</dt>
					<dd className="truncate text-foreground-light">
						you@compsoc.ie
					</dd>
					<dt className="text-muted-foreground">domain</dt>
					<dd className="truncate">@compsoc.ie</dd>
				</dl>
				<p className="mt-2 text-muted-foreground">
					No mail for you (yet).
				</p>
			</Perk>
		</div>
	)
}

function Perk({
	command,
	title,
	body,
	children,
}: {
	command: string
	title: string
	body: string
	children: ReactNode
}) {
	return (
		<Window
			title={`kitty — ${command}`}
			as="article"
			className="md:row-span-3 md:grid md:grid-rows-subgrid"
			bodyClassName="flex flex-col p-5 md:row-span-3 md:grid md:grid-rows-subgrid md:gap-0 md:p-6"
		>
			<div className="pb-8">
				<Prompt command={command} />
				<div className="mt-4 font-mono text-[0.8125rem] text-foreground leading-relaxed">
					{children}
				</div>
			</div>
			<h2 className="heading-2 text-foreground-light md:self-end">
				{title}
			</h2>
			<p className="mt-2 text-[0.9375rem] text-muted-foreground leading-relaxed">
				{body}
			</p>
		</Window>
	)
}

import { Link } from "@tanstack/react-router"
import type { ReactNode } from "react"

const JOIN_URL =
	"https://socs.universityofgalway.ie/societies/compsoc"
const DISCORD_URL = "https://discord.compsoc.ie/"

const linkClass =
	"text-accent underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent"

/** Inline literal strings (paths, commands, addresses) in mono. */
function Code({ children }: { children: ReactNode }) {
	return (
		<code className="font-mono text-[0.9em] text-foreground-light">
			{children}
		</code>
	)
}

/**
 * The spec sheet. Server perks are the account page's (PerkList); event
 * kinds and the example titles are real entries from public/events.json.
 */
const rows: { key: string; value: ReactNode }[] = [
	{
		key: "storage",
		value: (
			<>
				5 GB of space on our servers, in{" "}
				<Code>/home/you</Code>, provisioned with every
				account.
			</>
		),
	},
	{
		key: "shell",
		value: (
			<>
				SSH access to your account,{" "}
				<Code>ssh you@compsoc.ie</Code>, with tunnelling if
				you need it.
			</>
		),
	},
	{
		key: "email",
		value: (
			<>
				An address of your own: <Code>you@compsoc.ie</Code>.
			</>
		),
	},
	{
		key: "events",
		value: (
			<>
				Talks, workshops, CTFs, LAN parties and movie
				nights. Past ones include a talk by Richard
				Stallman, 3D printing workshops and CompSoc CTF
				2026.{" "}
				<Link
					to="/events/"
					search={{ tab: "upcoming", q: "" }}
					className={linkClass}
				>
					See what's on
				</Link>
				.
			</>
		),
	},
	{
		key: "discord",
		value: (
			<>
				The society's server, for talking between events.{" "}
				<a
					href={DISCORD_URL}
					target="_blank"
					rel="noopener noreferrer"
					className={linkClass}
				>
					discord.compsoc.ie
				</a>
			</>
		),
	},
]

/** What joining gets you, set as a spec sheet: mono keys, plain values, hairline rows. */
const MembershipSection = () => (
	<section
		aria-labelledby="membership-heading"
		className="mx-auto w-full max-w-6xl px-4 py-16 md:px-8 md:py-24"
	>
		<div className="grid gap-8 border-border border-t pt-8 md:grid-cols-12 md:gap-8 md:pt-10">
			<div className="md:col-span-4">
				<h2
					id="membership-heading"
					className="heading-2 text-foreground-light"
				>
					What joining gets you
				</h2>
				<p className="mt-4 max-w-sm text-muted-foreground leading-relaxed">
					Membership is through YourSpace. Every member can
					also have a free account on our servers.
				</p>
				<div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
					<a
						href={JOIN_URL}
						target="_blank"
						rel="noopener noreferrer"
						className="inline-flex h-11 items-center rounded-md bg-accent px-5 font-semibold text-background text-sm outline-none transition-colors duration-300 hover:bg-border-accent focus-visible:ring-2 focus-visible:ring-ring"
					>
						Join on YourSpace
					</a>
					<Link
						to="/account/"
						className="inline-flex h-11 items-center text-foreground text-sm underline decoration-border underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
					>
						Get a server account
					</Link>
				</div>
			</div>

			<dl className="md:col-span-8">
				{rows.map(({ key, value }) => (
					<div
						key={key}
						className="grid gap-1 border-border border-b py-4 first:pt-0 sm:grid-cols-[8rem_1fr] sm:gap-6 md:first:pt-1"
					>
						<dt className="label pt-0.5 text-muted-foreground">
							{key}
						</dt>
						<dd className="text-foreground leading-relaxed">
							{value}
						</dd>
					</div>
				))}
			</dl>
		</div>
	</section>
)

export default MembershipSection

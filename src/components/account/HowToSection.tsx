import type { ReactNode } from "react"
import { Prompt, Window } from "#/components/ui/window"

const ACCOUNTS_URL = "https://compsoc.ie/accounts"
const ACCOUNTS_EMAIL = "accounts@compsoc.ie"
const JOIN_URL =
	"https://yourspace.universityofgalway.ie/account/index.php?object=VXNlck9yZ2FuaXNhdGlvbk1lbWJlcg==&method=am9pbk9yZ2FuaXNhdGlvblZpZXc=&action=Nw==&actionType=YWRk"

/** What an emailed request needs, in the order we read it. */
const fields = [
	["name", "Your name"],
	["email", "University of Galway email address"],
	["student_id", "University of Galway student ID"],
	["username", "Preferred username"],
] as const

const inlineLink =
	"text-foreground-light underline decoration-accent/40 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"

/**
 * How to get an account, tiled as two windows: the steps (be a member, then
 * ask) with the actions, and beside them the email as a message being
 * composed, one line per field we need.
 */
export function HowToSection() {
	return (
		<div className="grid gap-(--gap-in) lg:grid-cols-12">
			<Window
				title="kitty — cat get-an-account.md"
				as="article"
				className="lg:col-span-7"
				bodyClassName="flex flex-col p-5 md:p-8"
			>
				<Prompt command="cat get-an-account.md" />
				<h2 className="heading-2 mt-5 text-foreground-light">
					How to get an account
				</h2>

				<ol className="mt-6 flex flex-col gap-6 md:mt-8">
					<Step n={1} title="Be a member">
						Accounts are for CompSoc members. To join,{" "}
						<a
							href={JOIN_URL}
							target="_blank"
							rel="noopener noreferrer"
							className={inlineLink}
						>
							log in to YourSpace and join
						</a>
						, or include a membership request in your email.
					</Step>
					<Step n={2} title="Ask for an account">
						Request one through our accounts page, or email
						us at{" "}
						<a
							href={`mailto:${ACCOUNTS_EMAIL}`}
							className={inlineLink}
						>
							{ACCOUNTS_EMAIL}
						</a>{" "}
						with the details listed in the mail window.
					</Step>
				</ol>

				<div className="mt-8 flex flex-wrap items-center gap-2 lg:mt-auto lg:pt-10">
					<a
						href={ACCOUNTS_URL}
						className="inline-flex h-11 items-center rounded-md bg-accent px-5 font-mono font-semibold text-background text-sm outline-none transition-colors duration-300 hover:bg-border-accent focus-visible:ring-2 focus-visible:ring-ring"
					>
						Get an account
					</a>
					<a
						href={`mailto:${ACCOUNTS_EMAIL}`}
						className="inline-flex h-11 items-center rounded-md border-2 border-border px-5 font-mono text-foreground text-sm outline-none transition-colors duration-300 hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-ring"
					>
						Email us
					</a>
				</div>
			</Window>

			<Window
				title={`kitty — mail ${ACCOUNTS_EMAIL}`}
				className="lg:col-span-5"
				bodyClassName="flex flex-col p-5 md:p-8"
			>
				<Prompt command={`mail ${ACCOUNTS_EMAIL}`} />
				<div className="mt-6 font-mono text-[0.8125rem] leading-relaxed md:text-sm">
					<p className="truncate">
						<span className="text-muted-foreground">
							To:{" "}
						</span>
						<span className="text-foreground-light">
							{ACCOUNTS_EMAIL}
						</span>
					</p>
					<p className="truncate">
						<span className="text-muted-foreground">
							Subject:{" "}
						</span>
						<span className="text-foreground">
							Account request
						</span>
					</p>
					<p
						className="my-3 overflow-hidden whitespace-nowrap text-border"
						aria-hidden
					>
						{"─".repeat(60)}
					</p>
					<dl className="grid gap-x-5 sm:grid-cols-[auto_1fr] sm:gap-y-1.5">
						{fields.map(([key, value]) => (
							<div key={key} className="contents">
								<dt className="whitespace-nowrap text-muted-foreground">
									{key}:
								</dt>
								<dd className="text-foreground max-sm:mb-1.5 max-sm:pl-4">
									{value}
								</dd>
							</div>
						))}
					</dl>
					<p className="mt-4">
						<span
							aria-hidden
							className="inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] cursor-blink bg-foreground"
						/>
					</p>
				</div>
			</Window>
		</div>
	)
}

function Step({
	n,
	title,
	children,
}: {
	n: number
	title: string
	children: ReactNode
}) {
	return (
		<li className="grid grid-cols-[1.75rem_1fr] gap-x-3">
			<span className="pt-0.5 font-mono text-muted-foreground text-sm tabular-nums">
				{n}.
			</span>
			<div>
				<h3 className="font-medium text-foreground-light text-lg tracking-[-0.015em]">
					{title}
				</h3>
				<p className="mt-2 max-w-xl text-[0.9375rem] text-muted-foreground leading-relaxed">
					{children}
				</p>
			</div>
		</li>
	)
}

import type { ReactNode } from "react"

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
 * How to get an account: the two steps as hairline rows with the actions
 * under them, and beside them the one terminal-ish block on the site: what
 * an emailed request needs, set as the mail it is.
 */
export function HowToSection() {
	return (
		<section
			aria-labelledby="howto-heading"
			className="grid gap-8 lg:grid-cols-12 lg:gap-12"
		>
			<div className="lg:col-span-7">
				<h2
					id="howto-heading"
					className="heading-2 text-foreground-light"
				>
					How to get an account
				</h2>

				<ol className="mt-6 border-border border-t md:mt-8">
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
							className={`${inlineLink} wrap-break-word`}
						>
							{ACCOUNTS_EMAIL}
						</a>{" "}
						with the details listed below.
					</Step>
				</ol>

				<div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap md:mt-8">
					<a
						href={ACCOUNTS_URL}
						className="inline-flex h-11 items-center justify-center rounded-md bg-accent px-5 font-semibold text-background text-sm outline-none transition-colors duration-200 hover:bg-border-accent focus-visible:ring-2 focus-visible:ring-ring"
					>
						Get an account
					</a>
					<a
						href={`mailto:${ACCOUNTS_EMAIL}`}
						className="inline-flex h-11 items-center justify-center rounded-md border border-border px-5 font-semibold text-foreground-light text-sm outline-none transition-colors duration-200 hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-ring"
					>
						Email {ACCOUNTS_EMAIL}
					</a>
				</div>
			</div>

			<div className="lg:col-span-5">
				<h3 className="heading-3 text-foreground-light lg:pt-1.5">
					What to put in the email
				</h3>
				<div className="mt-4 overflow-hidden rounded-md border border-border bg-card font-mono text-[0.8125rem] leading-relaxed md:mt-6 md:text-sm">
					<p className="wrap-break-word border-border border-b px-4 py-3 text-foreground md:px-5">
						<span
							aria-hidden
							className="text-muted-foreground"
						>
							${" "}
						</span>
						mail {ACCOUNTS_EMAIL}
					</p>
					<div className="px-4 py-3 md:px-5 md:py-4">
						<p>
							<span className="text-muted-foreground">
								Subject:{" "}
							</span>
							<span className="text-foreground-light">
								Account request
							</span>
						</p>
						<dl className="mt-3 grid gap-x-5 sm:grid-cols-[auto_1fr] sm:gap-y-1.5">
							{fields.map(([key, value]) => (
								<div key={key} className="contents">
									<dt className="whitespace-nowrap text-muted-foreground">
										{key}:
									</dt>
									<dd className="text-foreground max-sm:mb-2 max-sm:pl-4">
										{value}
									</dd>
								</div>
							))}
						</dl>
					</div>
				</div>
			</div>
		</section>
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
		<li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-border border-b py-5 md:grid-cols-[3rem_minmax(0,1fr)]">
			<span
				aria-hidden
				className="label pt-1 text-muted-foreground tabular-nums"
			>
				{n}.
			</span>
			<div>
				<h3 className="heading-3 text-foreground-light">
					{title}
				</h3>
				<p className="mt-2 max-w-[60ch] text-muted-foreground leading-relaxed">
					{children}
				</p>
			</div>
		</li>
	)
}

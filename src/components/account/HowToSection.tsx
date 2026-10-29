import { ArrowUpRight, Mail } from "lucide-react"
import {
	type CSSProperties,
	type ReactNode,
	useRef,
} from "react"
import { SectionHead } from "#/components/sections/Home/AboutSection"
import { RollText } from "#/components/ui/roll-text"
import { useWindowEnter } from "#/hooks/useWindowEnter"
import { cn } from "#/lib/utils"

const at = (i: number) => ({ "--i": i }) as CSSProperties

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

/**
 * How to get an account, as two numbered steps: be a member, then ask. The
 * email route is shown as a terminal session listing what to send.
 */
export function HowToSection() {
	const ref = useRef<HTMLElement>(null)
	useWindowEnter(ref, 0.12)

	return (
		<section ref={ref} className="reveal pt-8 md:pt-16">
			<SectionHead
				index="02"
				title="Get one"
				command={`mail ${ACCOUNTS_EMAIL}`}
			/>

			<div className="mt-12 grid gap-12 md:mt-20 md:grid-cols-12 md:gap-6">
				<h2 className="display text-[clamp(2.75rem,5.5vw,5.5rem)] text-foreground-light md:col-span-5">
					<span className="line-mask rise">
						<span>Two steps,</span>
					</span>
					<span className="line-mask rise">
						<span
							className="display-accent text-accent"
							style={at(1)}
						>
							one email.
						</span>
					</span>
				</h2>

				<ol className="flex flex-col md:col-span-7">
					<Step n="01" title="Be a member" i={1}>
						Accounts are for CompSoc members. To join,{" "}
						<a
							href={JOIN_URL}
							target="_blank"
							rel="noopener noreferrer"
							className="text-foreground-light text-link transition-colors hover:text-accent"
						>
							log in to YourSpace and join
						</a>
						, or include a membership request in your email.
					</Step>

					<Step n="02" title="Ask for an account" i={2}>
						Request one through our accounts page, or email
						us at{" "}
						<a
							href={`mailto:${ACCOUNTS_EMAIL}`}
							className="text-foreground-light text-link transition-colors hover:text-accent"
						>
							{ACCOUNTS_EMAIL}
						</a>{" "}
						with the following:
						<Terminal />
						<div className="mt-8 flex flex-wrap items-center gap-3">
							<PrimaryLink href={ACCOUNTS_URL}>
								Get an account
							</PrimaryLink>
							<SecondaryLink
								href={`mailto:${ACCOUNTS_EMAIL}`}
							>
								Email us
							</SecondaryLink>
						</div>
					</Step>
				</ol>
			</div>
		</section>
	)
}

function Step({
	n,
	title,
	i,
	children,
}: {
	n: string
	title: string
	i: number
	children: ReactNode
}) {
	return (
		<li
			className="fade-up grid gap-4 border-border border-t py-8 first:pt-6 sm:grid-cols-[5rem_1fr] md:py-10"
			style={at(i)}
		>
			<p className="label pt-1.5 text-accent">{n}</p>
			<div>
				<h3 className="heading-2 text-foreground-light">
					{title}
				</h3>
				<div className="mt-3 max-w-xl text-[0.9375rem] text-muted-foreground leading-relaxed">
					{children}
				</div>
			</div>
		</li>
	)
}

/** The request as a shell session: the command, then one line per field. */
function Terminal() {
	return (
		<div className="mt-6 overflow-hidden rounded-sm border border-border font-mono text-[0.8125rem] leading-relaxed">
			<div className="label flex items-center justify-between gap-4 border-border border-b px-4 py-2.5 text-muted-foreground">
				<span>new message</span>
				<span className="truncate">
					to: {ACCOUNTS_EMAIL}
				</span>
			</div>
			<div className="overflow-x-auto px-4 py-5">
				<p className="whitespace-nowrap text-foreground-light">
					<span className="text-accent">~ ❯</span> mail{" "}
					{ACCOUNTS_EMAIL}
				</p>
				<dl className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-[auto_1fr]">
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
				<p className="mt-3 text-muted-foreground">
					<span className="text-accent">~ ❯</span>{" "}
					<span
						aria-hidden
						className="inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] cursor-blink bg-foreground-light"
					/>
				</p>
			</div>
		</div>
	)
}

function PrimaryLink({
	href,
	children,
}: {
	href: string
	children: string
}) {
	return (
		<a
			href={href}
			className={cn(
				"group/roll relative inline-flex h-12 items-center gap-3 overflow-hidden whitespace-nowrap rounded-full bg-foreground-light pr-1.5 pl-5 font-medium text-background outline-none",
				"transition-colors duration-500 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50",
			)}
		>
			<RollText>{children}</RollText>
			<span className="flex size-9 items-center justify-center rounded-full bg-background text-foreground-light">
				<ArrowUpRight className="size-4 transition-transform duration-500 ease-(--ease-out-expo) group-hover/roll:rotate-45 motion-reduce:transition-none" />
			</span>
		</a>
	)
}

function SecondaryLink({
	href,
	children,
}: {
	href: string
	children: string
}) {
	return (
		<a
			href={href}
			className={cn(
				"group/roll inline-flex h-12 items-center gap-2.5 whitespace-nowrap rounded-full border border-border px-5 font-medium text-foreground outline-none",
				"transition-colors duration-500 hover:border-foreground-light hover:bg-foreground-light hover:text-background focus-visible:ring-3 focus-visible:ring-ring/50",
			)}
		>
			<Mail className="size-4" />
			<RollText>{children}</RollText>
		</a>
	)
}

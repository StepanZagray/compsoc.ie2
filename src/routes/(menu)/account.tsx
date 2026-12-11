import { createFileRoute } from "@tanstack/react-router"
import {
	type KeyboardEvent,
	type MouseEvent,
	type ReactNode,
	type RefObject,
	useEffect,
	useId,
	useRef,
	useState,
} from "react"
import {
	Column,
	useDesktop,
	Workspace,
} from "#/components/desktop"
import { CopyButton } from "#/components/ui/copy-button"
import { Cursor, Prompt } from "#/components/ui/prompt"
import { SlabLink } from "#/components/ui/slab"
import { Window } from "#/components/ui/window"
import { seo } from "#/lib/seo"
import { ACCOUNTS_EMAIL } from "#/lib/site"
import { cn } from "#/lib/utils"

export const Route = createFileRoute("/(menu)/account")({
	component: AccountPage,
	head: () =>
		seo({
			title: "Member Accounts | CompSoc",
			description:
				"Every CompSoc member gets a free account on our servers, with 5GB of storage, SSH access and email.",
			path: "/account",
		}),
})

/**
 * Straight to YourSpace's "join this society" action, which asks you to sign
 * in first. Not `JOIN_URL` (src/lib/site.ts): that is CompSoc's page on the
 * societies site, whose Join button leads here. This page tells you to sign in
 * to YourSpace, so it skips the extra page.
 */
const YOURSPACE_JOIN_URL =
	"https://yourspace.universityofgalway.ie/account/index.php?object=VXNlck9yZ2FuaXNhdGlvbk1lbWJlcg==&method=am9pbk9yZ2FuaXNhdGlvblZpZXc=&action=Nw==&actionType=YWRk"

/** The placeholder the page shows until a visitor types a username. */
const PLACEHOLDER = "you"

/** Every account's mail domain. */
const DOMAIN = "compsoc.ie"

/** The request's subject line, as `email it` fills it in. */
const SUBJECT = "CompSoc account request"

/** The prompt's directory on this workspace. */
const CWD = "~/account"

/**
 * What the accounts team needs, ready to paste into an email, with the
 * username filled in if the visitor typed one.
 */
function requestText(username: string) {
	return [
		"Name:",
		"University of Galway email address:",
		"University of Galway student ID:",
		`Preferred username:${username ? ` ${username}` : ""}`,
	].join("\n")
}

/** A `mailto:` that opens the request, ready to send. RFC 6068: CRLF breaks. */
function requestMailto(username: string) {
	const subject = encodeURIComponent(SUBJECT)
	const body = encodeURIComponent(
		requestText(username).replaceAll("\n", "\r\n"),
	)
	return `mailto:${ACCOUNTS_EMAIL}?subject=${subject}&body=${body}`
}

const SYSTEM = "Reserved: every Linux system has one."
const MAILBOX = "Reserved: every mail domain keeps one."

/**
 * Names that keep the rules but are already something's: the accounts
 * team's own address, accounts every Linux system has, and the mailboxes
 * a mail domain must answer (RFC 5321, RFC 2142). Not every name that's
 * taken: the preview can't see those.
 */
const RESERVED: ReadonlyMap<string, string> = new Map([
	[
		ACCOUNTS_EMAIL.slice(0, ACCOUNTS_EMAIL.indexOf("@")),
		"Taken: it's the accounts team's address.",
	],
	["root", SYSTEM],
	["bin", SYSTEM],
	["daemon", SYSTEM],
	["mail", SYSTEM],
	["nobody", SYSTEM],
	["postmaster", MAILBOX],
	["abuse", MAILBOX],
])

/**
 * What's wrong with a username, by the rules of a Unix login: lowercase
 * letters, digits, `-` and `_`, starting with a letter, 32 characters at
 * most, and not one of the reserved names. Null when it's fine (or empty).
 */
function usernameProblem(name: string): string | null {
	if (!name) return null
	if (/^[A-Z]/.test(name)) return "Lowercase only."
	if (!/^[a-z]/.test(name)) return "Start with a letter."
	if (/[A-Z]/.test(name)) return "Lowercase only."
	if (!/^[a-z0-9_-]*$/.test(name))
		return "Only a–z, 0–9, - and _."
	if (name.length > 32) return "32 characters at most."
	return RESERVED.get(name) ?? null
}

/**
 * The nearest name that keeps the rules, offered when one is broken: "Aoife
 * Ní Bhriain" → "aoifenibhriain". Accents go, case drops, anything else
 * that isn't allowed is left out. Null when there's nothing to offer.
 */
function usernameFix(name: string): string | null {
	const fixed = name
		.normalize("NFD")
		.toLowerCase()
		.replace(/[^a-z0-9_-]/g, "")
		.replace(/^[^a-z]+/, "")
		.slice(0, 32)
	return fixed && fixed !== name ? fixed : null
}

/**
 * The account workspace, left to right in the order a first-year asks:
 *
 *   account.md   what the account is, how to get one, what you get: the
 *                page on its own
 *   username.md  pick a username: it checks the Unix rule as you type and
 *                shows the address it makes
 *   request.txt  the email the accounts team needs, with that username in
 *                it, to send or copy
 *
 * The last two share a column, the field over the file it fills in, so both
 * are in sight while you type. One username, held here, reprints every row
 * and line that shows it. `src/lib/windows.ts` lists the same windows.
 */
function AccountPage() {
	const [username, setUsername] = useState("")
	const field = useRef<HTMLInputElement>(null)
	// What the other rows print: the name as typed once it keeps the rules,
	// the placeholder while it doesn't (the field says what's wrong).
	const shown =
		username && !usernameProblem(username) ? username : ""

	return (
		<Workspace label="Account">
			<Column width="1/2" className="account-col-doc">
				<Window
					id="account-get"
					title="account"
					command="cat account.md"
				>
					<AccountDoc username={shown} field={field} />
				</Window>
			</Column>
			<Column width="1/2" className="account-col-pick">
				<Window
					id="account-username"
					title="username"
					command="cat username.md"
					className="ac-fit"
				>
					<UsernamePreview
						username={username}
						shown={shown}
						onChange={setUsername}
						field={field}
					/>
				</Window>
				<Window
					id="account-request"
					title="request"
					command="cat request.txt"
				>
					<RequestFile username={shown} />
				</Window>
			</Column>
		</Workspace>
	)
}

/**
 * A window's printout, as a terminal prints it: blocks one empty row apart,
 * the lines of a block touching, the prompt coming back one row under the
 * last block and what is left of the window empty under it
 * (styles/account-contact.css).
 */
function Output({
	className,
	children,
}: {
	className?: string
	children: ReactNode
}) {
	return (
		<div className={cn("ac-text", className)}>
			{children}
		</div>
	)
}

/** A terminal's heading, the way glow shows markdown: it keeps its hashes. */
function Heading({
	id,
	children,
}: {
	id?: string
	children: ReactNode
}) {
	return (
		<h2 id={id} className="ac-h2">
			<span className="text-key" aria-hidden>
				##{" "}
			</span>
			{children}
		</h2>
	)
}

/**
 * The prompt coming back once the file is shown, one row under the
 * output. It takes no input; its cursor is the shell's (filled in the
 * active window, hollow in the others).
 */
function PromptBack() {
	return (
		<div aria-hidden>
			<Prompt cwd={CWD}>
				<Cursor />
			</Prompt>
		</div>
	)
}

/**
 * A link to another window on this workspace: focuses it the way the bar's
 * window list does (spawning its column if it isn't open yet), then puts the
 * keyboard on `then` if given. Without JS, a plain in-page anchor.
 */
function WindowLink({
	to,
	then,
	className,
	children,
}: {
	to: string
	then?: RefObject<HTMLElement | null>
	className?: string
	children: ReactNode
}) {
	const { running, focus } = useDesktop()
	const onClick = (
		event: MouseEvent<HTMLAnchorElement>,
	) => {
		if (
			!running ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		) {
			return
		}
		event.preventDefault()
		focus(to)
		// After the engine's own move of DOM focus to the window (the same
		// frame, queued first).
		if (then) {
			requestAnimationFrame(() =>
				then.current?.focus({ preventScroll: true }),
			)
		}
	}
	return (
		<a
			href={`#${to}`}
			className={className}
			onClick={onClick}
		>
			{children}
		</a>
	)
}

/**
 * account.md, in the order a student asks: what it is (the title and one
 * paragraph), how to get one (two steps, the window's one primary action in
 * the first), then what you get (with the username you pick reprinted in
 * it). In a window wide enough for two measures of text, the two sections
 * sit side by side under the paragraph, how-to on the left.
 */
function AccountDoc({
	username,
	field,
}: {
	username: string
	field: RefObject<HTMLInputElement | null>
}) {
	const name = username || PLACEHOLDER
	const typed = username
		? "text-foreground"
		: "text-muted-foreground"

	return (
		<Output>
			<h1 className="ac-h1">
				<span aria-hidden className="text-key">
					#{" "}
				</span>
				Account
			</h1>
			<p className="ac-lead text-muted-foreground">
				Every member gets a free account on our servers:
				host a site, keep files, learn your way around a
				real Linux box.
			</p>

			<div className="account-panes">
				<section
					className="account-pane"
					aria-labelledby="account-howto"
				>
					<Heading id="account-howto">
						How to get one
					</Heading>
					{/* A sequence, so a real numbered list: accounts are for
					    members, so joining comes first. */}
					<ol className="account-steps">
						<li>
							<h3 className="ac-h3">Join CompSoc</h3>
							<p className="text-muted-foreground">
								Membership is free: sign in to YourSpace and
								join. Already a member? Go to step 2.
							</p>
							<SlabLink
								href={YOURSPACE_JOIN_URL}
								target="_blank"
								rel="noopener noreferrer"
								size="sm"
								className="account-join"
							>
								Join on YourSpace
								<span className="sr-only">
									(opens in a new tab)
								</span>
							</SlabLink>
						</li>
						<li>
							<h3 className="ac-h3">Send your request</h3>
							<p className="text-muted-foreground">
								Email{" "}
								<a
									href={`mailto:${ACCOUNTS_EMAIL}`}
									className="link"
								>
									{ACCOUNTS_EMAIL}
								</a>{" "}
								the four details in{" "}
								<span className="text-foreground">
									request.txt
								</span>
								. Not a member yet? Ask to join in the same
								email.
							</p>
							<WindowLink
								to="account-request"
								className="link-arrow ac-hit"
							>
								open request.txt
							</WindowLink>
						</li>
					</ol>
				</section>

				<section
					className="account-pane"
					aria-labelledby="account-what"
				>
					<Heading id="account-what">What you get</Heading>
					<dl className="kv">
						<Fact name="user">
							<span className={cn("font-bold", typed)}>
								{name}
							</span>
							<WindowLink
								to="account-username"
								then={field}
								className="link-arrow account-pick"
							>
								{username ? "change it" : "pick one"}
							</WindowLink>
						</Fact>
						<Fact name="email">
							<span className="flex min-w-0">
								<span className={cn("truncate", typed)}>
									{name}
								</span>
								<span className="shrink-0 text-foreground">
									@{DOMAIN}
								</span>
							</span>
						</Fact>
						<Fact name="storage">
							<span className="text-foreground">5 GB</span>{" "}
							of server space
						</Fact>
						<Fact name="shell">
							<span className="text-foreground">SSH</span>{" "}
							access, with tunnelling
						</Fact>
					</dl>
				</section>
			</div>

			<PromptBack />
		</Output>
	)
}

/** One `key  value` row of account.md, printed as one line. */
function Fact({
	name,
	children,
}: {
	name: string
	children: ReactNode
}) {
	return (
		<>
			<dt>{name}</dt>
			<dd className="account-fact text-muted-foreground">
				{children}
			</dd>
		</>
	)
}

/**
 * username.md: the one thing you choose. What it is, then the field: under
 * it the Unix rule, then that it's only a preview, or what's wrong and the
 * nearest name that isn't; `email` reprints as you type, with `you` while
 * the name breaks a rule. Without JavaScript the field would do nothing,
 * so the row just says `you`.
 */
function UsernamePreview({
	username,
	shown,
	onChange,
	field,
}: {
	/** As typed. */
	username: string
	/** As the other rows print it: empty while it breaks a rule. */
	shown: string
	onChange: (value: string) => void
	field: RefObject<HTMLInputElement | null>
}) {
	const id = useId()
	const problem = usernameProblem(username)
	const fix = problem ? usernameFix(username) : null
	const name = shown || PLACEHOLDER

	// Anything typed into the prerendered field before the page hydrated
	// is kept, not wiped by the empty first state.
	// biome-ignore lint/correctness/useExhaustiveDependencies: once, on mount
	useEffect(() => {
		const typed = field.current?.value
		if (typed) onChange(typed)
	}, [])

	// "Done" on a phone's keyboard puts it away, so the rows can be seen.
	const onKeyDown = (
		event: KeyboardEvent<HTMLInputElement>,
	) => {
		if (event.key === "Enter") event.currentTarget.blur()
	}

	// One line under the field, in one reserved cell: what the rules are,
	// that it's only a preview, or what's wrong and the nearest fix.
	const note = problem ? "bad" : username ? "ok" : "rule"

	return (
		<Output>
			<div>
				<Heading id="account-username-title">
					Your username
				</Heading>
				<p className="ac-lead text-muted-foreground">
					Your login, and the name in your email address.
				</p>
			</div>
			<dl className="kv account-pick-kv">
				<dt>
					<label htmlFor={`${id}-user`}>
						user
						<span className="sr-only">
							, the username you'd like
						</span>
					</label>
				</dt>
				<dd>
					<span className="ac-no-js font-bold text-muted-foreground">
						{PLACEHOLDER}
					</span>
					<input
						ref={field}
						id={`${id}-user`}
						name="username"
						type="text"
						value={username}
						onChange={(event) =>
							onChange(event.target.value)
						}
						onKeyDown={onKeyDown}
						placeholder={PLACEHOLDER}
						autoComplete="off"
						autoCapitalize="none"
						autoCorrect="off"
						spellCheck={false}
						enterKeyHint="done"
						aria-invalid={problem ? true : undefined}
						aria-describedby={`${id}-note`}
						className="account-username ac-needs-js"
					/>
					<div
						className="account-note ac-needs-js"
						data-note={note}
					>
						<span
							className="account-note-line text-muted-foreground"
							data-shown={note === "rule" || undefined}
						>
							a–z, 0–9, - and _, starting with a letter
						</span>
						<span
							className="account-note-line text-muted-foreground"
							data-shown={note === "ok" || undefined}
						>
							A preview: it can't see taken names
						</span>
						<span
							className="account-note-line"
							data-shown={note === "bad" || undefined}
						>
							<span className="text-foreground">
								{problem}
							</span>
							{fix && (
								<>
									{" "}
									<button
										type="button"
										onClick={() => {
											onChange(fix)
											field.current?.focus()
										}}
										className="ac-control account-fix"
									>
										<span className="text-muted-foreground">
											use{" "}
										</span>
										<span className="account-fix-name">
											{fix}
										</span>
									</button>
								</>
							)}
						</span>
						{/* What a screen reader hears: the line's text, without
						    the offer, which changes with every key. */}
						<span
							id={`${id}-note`}
							className="sr-only"
							aria-live="polite"
						>
							{note === "bad"
								? problem
								: note === "ok"
									? "A preview: it can't see taken names."
									: "Lowercase a to z, digits, hyphen and underscore, starting with a letter."}
						</span>
					</div>
				</dd>

				<dt>email</dt>
				<dd className="flex min-w-0 font-bold">
					<span
						className={cn(
							"truncate",
							shown
								? "text-foreground"
								: "text-muted-foreground",
						)}
					>
						{name}
					</span>
					<span className="shrink-0 text-foreground">
						@{DOMAIN}
					</span>
				</dd>
			</dl>
			<PromptBack />
		</Output>
	)
}

/**
 * request.txt: the email the accounts team asks for, in the order a mail
 * app shows one: where it goes, then the four lines it needs (with the
 * username picked above, once it keeps the rules), then the two ways to
 * send it (open it in your mail app, ready to go, or copy it). The text
 * wraps and is never clipped.
 */
function RequestFile({ username }: { username: string }) {
	const body = useRef<HTMLPreElement>(null)
	const text = requestText(username)

	return (
		<Output>
			<div>
				<Heading id="account-request-title">
					Request email
				</Heading>
				<dl className="kv">
					<dt>to</dt>
					<dd className="text-foreground">
						{ACCOUNTS_EMAIL}
					</dd>
					<dt>subject</dt>
					<dd className="text-foreground">{SUBJECT}</dd>
				</dl>
			</div>
			<pre ref={body} className="ac-file">
				{text}
			</pre>
			<p className="ac-actions">
				<a
					href={requestMailto(username)}
					className="link-arrow ac-hit"
				>
					email it
				</a>
				<CopyButton
					text={text}
					what="the request"
					target={body}
				/>
			</p>
			<PromptBack />
		</Output>
	)
}

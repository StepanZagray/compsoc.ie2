import {
	createFileRoute,
	Link,
} from "@tanstack/react-router"
import {
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react"
import {
	Column,
	useDesktop,
	useWindowState,
	Workspace,
} from "#/components/desktop"
import { CopyButton } from "#/components/ui/copy-button"
import { Cursor, Prompt } from "#/components/ui/prompt"
import { Window } from "#/components/ui/window"
import { seo } from "#/lib/seo"
import {
	DISCORD_URL,
	EMAIL,
	INSTAGRAM_URL,
} from "#/lib/site"

export const Route = createFileRoute("/(menu)/contact")({
	component: ContactPage,
	head: () =>
		seo({
			title: "Contact | CompSoc",
			description:
				"Get in touch with CompSoc, the University of Galway Computer Society, by email, Discord or Instagram, or find us on campus.",
			path: "/contact",
		}),
})

const INSTAGRAM_HANDLE = "compsocgalway"
/** What the account posts, as contact.md and the viewer both say it. */
const INSTAGRAM_NOTE = "posters and announcements"

/** Where the society is based, as the map's status line says it. */
const PLACE = "Áras na Mac Léinn"

/** The pin on the map: CompSoc, in Áras na Mac Léinn. */
const LAT = 53.278063
const LNG = -9.057914

/** The weekly hack night as it has actually run lately (vite.config.ts). */
const REGULAR = __HOME_EVENTS__.regular

/** The prompt's directory on this workspace. */
const CWD = "~/contact"

type Channel = {
	/** The channel's name, as the group's first line says it. */
	name: string
	/** What it is for. */
	note: string
	/** What the link shows: the address or account. */
	detail: ReactNode
	href: string
}

/**
 * Every way to reach us, quickest first: one group each, its name, what it
 * is for and its link.
 */
const CHANNELS: ReadonlyArray<Channel> = [
	{
		name: "Discord",
		note: "where members talk",
		detail: "discord.compsoc.ie",
		href: DISCORD_URL,
	},
	{
		name: "Instagram",
		note: INSTAGRAM_NOTE,
		detail: `@${INSTAGRAM_HANDLE}`,
		href: INSTAGRAM_URL,
	},
	{
		name: "Email",
		note: "anything official",
		// Line breaks only between the address's parts, never mid-word.
		detail: (
			<>
				compsoc@
				<wbr />
				socs.
				<wbr />
				universityofgalway.ie
			</>
		),
		href: `mailto:${EMAIL}`,
	},
]

/**
 * The contact workspace: how to reach the society, then where it is.
 *
 *   contact.md  `cat contact.md`: every channel, one group each (its name,
 *               what it is for, its link), and the weekly hack night. The
 *               page on its own.
 *   map         where we are: Google's map, pinned on CompSoc, with the
 *               place under it. The workspace arrives with it beside
 *               contact.md
 *   instagram   a viewer like the map: Instagram's preview of the latest
 *               posts, loaded only when you ask, over the account and the
 *               way to it. A step along.
 *
 * Half the screen each; from 85rem contact.md a third (its longest line is
 * the email address) and the map two thirds; on a tablet each the whole
 * width (styles).
 *
 * `src/lib/windows.ts` lists the same windows.
 */
function ContactPage() {
	return (
		<Workspace label="Contact">
			<Column width="1/2" className="contact-col-reach">
				<Window
					id="contact-reach"
					title="contact"
					command="cat contact.md"
				>
					<ContactDoc />
				</Window>
			</Column>
			<Column width="1/2" className="contact-col-map">
				<Window
					id="contact-where"
					title="map"
					variant="viewer"
				>
					<MapViewer />
				</Window>
			</Column>
			<Column width="1/2" className="contact-col-ig">
				<Window
					id="contact-instagram"
					title="instagram"
					variant="viewer"
				>
					<InstagramViewer />
				</Window>
			</Column>
		</Workspace>
	)
}

/**
 * contact.md: the page's title, then one group per way to reach us, as
 * three lines: which channel, what it is for, its link. The weekly hack
 * night closes the list, the way in person. Then the prompt comes back one
 * row under it; what is left of the window stays empty under it.
 */
function ContactDoc() {
	return (
		<div className="ac-text">
			<h1 className="ac-h1">
				<span aria-hidden className="text-key">
					#{" "}
				</span>
				Contact
			</h1>

			<ul className="contact-list">
				{CHANNELS.map((channel) => (
					<ChannelGroup
						key={channel.name}
						channel={channel}
					/>
				))}
				{REGULAR && (
					<li className="contact-group">
						<h2 className="contact-name">
							<Link
								to="/events/"
								className="contact-plan-link"
							>
								{REGULAR.title}
							</Link>
						</h2>
						<p className="text-muted-foreground tabular-nums">
							most {REGULAR.weekday}s in term,{" "}
							{REGULAR.time}
						</p>
						{REGULAR.place && (
							<p className="text-muted-foreground">
								{REGULAR.place}
							</p>
						)}
					</li>
				)}
			</ul>

			<PromptBack />
		</div>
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
 * One way to reach us: its name, what it is for, the address as a link.
 * Email also gets a `copy` control, for people without a mail app set up.
 */
function ChannelGroup({ channel }: { channel: Channel }) {
	const { name, detail, note, href } = channel
	const address = useRef<HTMLAnchorElement>(null)
	const mail = href.startsWith("mailto:")

	return (
		<li className="contact-group">
			<h2 className="contact-name">{name}</h2>
			<p className="text-muted-foreground">{note}</p>
			<p className="contact-way">
				<a
					ref={address}
					href={href}
					className="link-arrow contact-address"
					data-mail={mail || undefined}
					data-external={mail ? undefined : true}
					{...(mail
						? {}
						: {
								target: "_blank",
								rel: "noopener noreferrer",
							})}
				>
					<span>{detail}</span>
					{!mail && (
						<span className="sr-only">
							{" "}
							(opens in a new tab)
						</span>
					)}
				</a>
				{mail && (
					<CopyButton
						text={EMAIL}
						what="the email address"
						target={address}
						className="contact-copy"
					/>
				)}
			</p>
		</li>
	)
}

/**
 * A frame from another site inside a viewer window. A wheel over it would go
 * to the frame (another page) and never reach the desktop, so until it is
 * clicked a clear layer lies over it: the wheel moves the strip as it does
 * everywhere else, and a click hands the frame the pointer until another
 * window takes focus (hovering one does not). The keyboard reaches the
 * frame at any time.
 */
function useFrameGuard() {
	// Position focus, not hover: the pointer leaving the map for a moment
	// (to read contact.md beside it) keeps the map's frame live; a step of
	// the strip, a key or a click elsewhere puts the layer back.
	const { id } = useWindowState()
	const { focusedId } = useDesktop()
	const focused = focusedId === id
	const [active, setActive] = useState(false)
	useEffect(() => {
		if (!focused) setActive(false)
	}, [focused])
	const guard = active ? null : (
		// Pointer only: the frame itself is in the tab order.
		<div
			className="contact-guard"
			aria-hidden
			onClick={() => setActive(true)}
		/>
	)
	return guard
}

/**
 * Where we are: Google's map, pinned on CompSoc, edge to edge (no place card
 * over it: the plain `q=` embed shows none), as Google draws it. It loads
 * when its window first opens. Under it, the status line: the place, the
 * pin's coordinates and the way out to the full map.
 */
function MapViewer() {
	const { phase } = useWindowState()
	const guard = useFrameGuard()
	// Not before its window is there: the map is the heaviest thing here.
	const [load, setLoad] = useState(false)
	useEffect(() => {
		if (phase !== "pending") setLoad(true)
	}, [phase])

	return (
		<figure className="contact-viewer">
			<div className="contact-media contact-map-media">
				<p className="contact-media-wait text-muted-foreground">
					maps.google.com
				</p>
				{load && (
					<iframe
						title={`Map of the University of Galway campus, pinned on CompSoc in ${PLACE}`}
						src={`https://maps.google.com/maps?q=${LAT},${LNG}&z=17&output=embed`}
						className="contact-map"
						loading="lazy"
						referrerPolicy="no-referrer-when-downgrade"
					/>
				)}
				<noscript>
					<iframe
						title={`Map of the University of Galway campus, pinned on CompSoc in ${PLACE}`}
						src={`https://maps.google.com/maps?q=${LAT},${LNG}&z=17&output=embed`}
						className="contact-map"
						loading="lazy"
						referrerPolicy="no-referrer-when-downgrade"
					/>
				</noscript>
				{load && guard}
			</div>
			<figcaption className="contact-status">
				<span className="min-w-0">
					<span className="contact-status-name">
						{PLACE}, University of Galway
					</span>
					<span className="contact-status-meta tabular-nums">
						{LAT.toFixed(4)}° N, {Math.abs(LNG).toFixed(4)}°
						W
					</span>
				</span>
				<a
					href={`https://maps.google.com/?q=${LAT},${LNG}`}
					target="_blank"
					rel="noopener noreferrer"
					className="link-arrow contact-status-link"
					data-external
				>
					Open in Maps
					<span className="sr-only">
						{" "}
						(opens in a new tab)
					</span>
				</a>
			</figcaption>
		</figure>
	)
}

type EmbedState = "idle" | "loading" | "loaded" | "slow"

/**
 * Instagram's preview of our profile, behind a click: nothing loads from
 * instagram.com until the visitor asks. A viewer like the map: the media
 * over a status line with the account, what it posts and the way out.
 * Until the preview has loaded (and without JavaScript, or if Instagram is
 * blocked) the media says what it would show, with `load preview`, the
 * way the map names its source until it has drawn. Loaded, the preview is
 * as large as the media allows, in its own shape (cropped where the posts
 * end). The frame loads at that size, out of sight.
 */
function InstagramViewer() {
	const [state, setState] = useState<EmbedState>("idle")
	// Each try mounts a fresh frame.
	const [attempt, setAttempt] = useState(0)
	const guard = useFrameGuard()
	const loadButton = useRef<HTMLButtonElement>(null)
	const open = useRef<HTMLAnchorElement>(null)
	const load = () => {
		if (state === "loading") return
		setAttempt((n) => n + 1)
		setState("loading")
	}

	// Blocked frames often never report back: after 10s, say so.
	useEffect(() => {
		if (state !== "loading") return
		const timer = setTimeout(() => setState("slow"), 10_000)
		return () => clearTimeout(timer)
	}, [state])

	const shown = state === "loaded"

	return (
		<figure
			className="contact-viewer contact-ig-viewer"
			data-shown={shown || undefined}
		>
			<div className="contact-media contact-ig-media">
				<div
					className="contact-embed"
					aria-hidden={!shown || undefined}
				>
					{state !== "idle" && (
						<iframe
							key={attempt}
							title="CompSoc's latest Instagram posts, from instagram.com"
							src={`https://www.instagram.com/${INSTAGRAM_HANDLE}/embed/`}
							className="contact-embed-frame"
							data-shown={shown || undefined}
							onLoad={() => {
								// `load preview` goes with the wait: the keyboard
								// moves on to the link that stays.
								if (
									document.activeElement ===
									loadButton.current
								)
									open.current?.focus({
										preventScroll: true,
									})
								setState("loaded")
							}}
							referrerPolicy="strict-origin-when-cross-origin"
						/>
					)}
					{shown && guard}
				</div>
				{!shown && (
					<div className="contact-ig-wait">
						<p
							className="contact-ig-what"
							aria-live="polite"
						>
							{state === "slow" ? (
								"Instagram hasn't answered. It may be blocked here; the link still works."
							) : (
								<>
									<span className="ac-needs-js">
										Instagram's preview of our latest posts.
										Nothing loads from instagram.com until
										you ask.
									</span>
									<span className="ac-no-js">
										Instagram's preview of our latest posts
										needs JavaScript; the link works without
										it.
									</span>
								</>
							)}
						</p>
						<button
							ref={loadButton}
							type="button"
							onClick={load}
							aria-disabled={state === "loading"}
							className="ac-needs-js contact-load"
						>
							{/* All three labels share one cell, so the
							    button keeps its width as the label changes. */}
							<span className="inline-grid">
								{(
									[
										["idle", "load preview"],
										["loading", "loading…"],
										["slow", "try again"],
									] as const
								).map(([when, label]) => (
									<span
										key={when}
										className={
											when === state
												? "[grid-area:1/1]"
												: "invisible [grid-area:1/1]"
										}
										aria-hidden={when !== state}
									>
										{label}
									</span>
								))}
							</span>
						</button>
					</div>
				)}
			</div>
			<figcaption className="contact-status">
				<span className="min-w-0">
					<span className="contact-status-name">
						@{INSTAGRAM_HANDLE}
					</span>
					<span className="contact-status-meta">
						{INSTAGRAM_NOTE}
					</span>
				</span>
				<a
					ref={open}
					href={INSTAGRAM_URL}
					target="_blank"
					rel="noopener noreferrer"
					className="link-arrow contact-status-link"
					data-external
				>
					Open on Instagram
					<span className="sr-only">
						{" "}
						(opens in a new tab)
					</span>
				</a>
			</figcaption>
		</figure>
	)
}

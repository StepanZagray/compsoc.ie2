import { createFileRoute } from "@tanstack/react-router"
import { useEffect, useRef, useState } from "react"
import {
	Column,
	useEmbed,
	useRouteSearch,
	useWindowState,
	Workspace,
} from "#/components/desktop"
import { Identicon } from "#/components/ui/identicon"
import { Cursor, Prompt } from "#/components/ui/prompt"
import { Window } from "#/components/ui/window"
import { useIsHydrating } from "#/hooks/useIsHydrating"
import { seo } from "#/lib/seo"
import { ACCOUNTS_EMAIL, DISCORD_URL } from "#/lib/site"
import {
	type CommitteeYear,
	CommitteeYears,
	type Person,
} from "#/services/committee"
import { resolvePhoto } from "#/services/committee-photos"

type CommitteeSearch = {
	/**
	 * A committee year such as "24-25". Defaults to the latest one. A plain
	 * starting year (`?year=2024`) stays a number, so the router writes it
	 * back as it was given rather than quoted.
	 */
	year?: string | number
}

export const Route = createFileRoute("/(menu)/committee")({
	component: CommitteePage,
	head: () =>
		seo({
			title: "Committee | CompSoc",
			description:
				"Meet the students who run CompSoc, the University of Galway Computer Society, across the current and recent committee years.",
			path: "/committee",
		}),
	validateSearch: (
		search: Record<string, unknown>,
	): CommitteeSearch => ({
		year:
			typeof search.year === "number" &&
			Number.isFinite(search.year)
				? search.year
				: typeof search.year === "string"
					? search.year.slice(0, 24)
					: undefined,
	}),
})

const LATEST = CommitteeYears[0]
const OLDEST = CommitteeYears[CommitteeYears.length - 1]

/** The workspace's directory, as its prompts show it. */
const CWD = "~/committee"

/**
 * The years as committee.json keys them ("24-25"). Links people share may
 * spell them out ("2024-25", "2024–2025") or give the starting year ("2024").
 */
function yearKey(raw: string): string {
	const text = raw.trim()
	const pair = text.match(
		/^(?:20)?(\d{2})\s*[-–/_]\s*(?:20)?(\d{2})$/,
	)
	if (pair) return `${pair[1]}-${pair[2]}`
	const start = text.match(/^(?:20)?(\d{2})$/)
	if (start) {
		const from = Number(start[1])
		return `${start[1]}-${String((from + 1) % 100).padStart(2, "0")}`
	}
	return text
}

/** "24-25" as a directory: "2024-25". Anything else as it was asked for. */
function dirName(key: string): string {
	return /^\d{2}-\d{2}$/.test(key) ? `20${key}` : key
}

/** "24-25" as people write it: "2024–25". */
function yearLabel(key: string): string {
	return `20${key.replace("-", "–")}`
}

/*
 * How the society is organised, as far as the role names say. A role goes to
 * the first family it matches; "Vice Auditor & Chief System Administrator" is
 * an officer. Within a group, people are listed by rank, then as the data has
 * them.
 */
type Family = {
	match: RegExp
	/** Plural, as a group heading lists it. */
	label: string
	rank: number
}

const OFFICERS: Family[] = [
	{ match: /^auditor/i, label: "officers", rank: 0 },
	{
		match: /^vice[\s-]?auditor/i,
		label: "officers",
		rank: 1,
	},
	{ match: /^treasurer/i, label: "officers", rank: 2 },
	{
		match: /^vice[\s-]?treasurer/i,
		label: "officers",
		rank: 3,
	},
	{ match: /^secretary/i, label: "officers", rank: 4 },
	{
		match: /^vice[\s-]?secretary/i,
		label: "officers",
		rank: 5,
	},
	{
		match: /^(pro|public relations officer)\b/i,
		label: "officers",
		rank: 6,
	},
	{
		match: /^vice[\s-]?pro\b/i,
		label: "officers",
		rank: 7,
	},
	{
		match: /data protection officer/i,
		label: "officers",
		rank: 8,
	},
	{ match: /safety officer/i, label: "officers", rank: 9 },
]

const SYSTEMS: Family[] = [
	{
		match: /^chief system admin/i,
		label: "sysadmins",
		rank: 0,
	},
	{ match: /^system admin/i, label: "sysadmins", rank: 1 },
	{
		match: /^junior system admin/i,
		label: "sysadmins",
		rank: 2,
	},
	{ match: /^developer/i, label: "developers", rank: 3 },
	{ match: /^webmaster/i, label: "webmaster", rank: 4 },
	{ match: /^helpdesk/i, label: "helpdesk", rank: 5 },
]

const MEMBERS: Family[] = [
	{ match: /^first year rep/i, label: "reps", rank: 0 },
	{
		match: /^(ocm|ordinary committee member)$/i,
		label: "ordinary members",
		rank: 1,
	},
]

type Group = {
	id: string
	heading: string
	people: Person[]
}

/** "a", "a & b", "a, b & c". */
function list(words: string[]): string {
	return words.length < 2
		? (words[0] ?? "")
		: `${words.slice(0, -1).join(", ")} & ${words[words.length - 1]}`
}

function groupsOf(people: Person[]): Group[] {
	const buckets = [
		{ id: "officers", families: OFFICERS, people: [] },
		{ id: "systems", families: SYSTEMS, people: [] },
		{ id: "members", families: MEMBERS, people: [] },
	] as Array<{
		id: string
		families: Family[]
		people: Array<{
			person: Person
			family?: Family
			at: number
		}>
	}>
	people.forEach((person, at) => {
		const role = person.position.trim()
		for (const bucket of buckets.slice(0, 2)) {
			const family = bucket.families.find((f) =>
				f.match.test(role),
			)
			if (family) {
				bucket.people.push({ person, family, at })
				return
			}
		}
		// Ordinary members, reps and any role we don't have a family for.
		buckets[2].people.push({
			person,
			family: MEMBERS.find((f) => f.match.test(role)),
			at,
		})
	})
	return buckets
		.filter((bucket) => bucket.people.length > 0)
		.map((bucket) => {
			const sorted = [...bucket.people].sort(
				(a, b) =>
					(a.family?.rank ?? 99) - (b.family?.rank ?? 99) ||
					a.at - b.at,
			)
			const labels = [
				...new Set(
					sorted.map(
						(item) => item.family?.label ?? "other",
					),
				),
			]
			// The last group is "ordinary members" only if that's all it holds.
			const heading =
				bucket.id === "officers"
					? "officers"
					: bucket.id === "systems"
						? list(labels)
						: labels.length === 1 &&
								labels[0] === "ordinary members"
							? "ordinary members"
							: "committee members"
			return {
				id: bucket.id,
				heading,
				people: sorted.map((item) => item.person),
			}
		})
}

/** Stable, readable fragment id for a person's bio. */
function slug(name: string): string {
	return name
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "")
}

const photoOf = (person: Person) =>
	person.photo?.trim() ? resolvePhoto(person.photo) : null

const hasBio = (person: Person) =>
	Boolean(person.bio?.trim())

/*
 * The first render, on the server and while hydrating, is always the latest
 * year: the prerendered page can only be that one. This runs before it is
 * painted and, when the address asks for another year, hides the roster and
 * the selection until hydration has rendered the year asked for. It adds a
 * style sheet to <head> rather than touching an element React hydrates.
 */
const YEAR_GUARD_STYLE = "committee-year-guard"
const YEAR_GUARD = `(function(){if(!new URLSearchParams(location.search).get("year"))return;var s=document.createElement("style");s.id="${YEAR_GUARD_STYLE}";s.textContent=".committee-roster{visibility:hidden!important}.committee-year[data-selected]{background:none!important;color:var(--accent)!important;font-weight:inherit!important}";document.head.appendChild(s)})()`

/**
 * The committee workspace: one maximised terminal, where a first-year would
 * look. It reads the directory's README (the page's title and who to ask for
 * what), then lists the year picked under the row of years that picks it:
 * every member with their photo or mark, grouped by what they do. Years
 * whose committee wrote bios open a second window to the right, `bios.md`,
 * where each name in the roster leads.
 *
 * `?year=` picks the year and is not a workspace switch: the roster changes
 * where it is. `src/lib/windows.ts` lists the latest year's windows.
 */
function CommitteePage() {
	const hydrating = useIsHydrating()
	const { search, navigate } =
		useRouteSearch<CommitteeSearch>(Route)
	const wanted =
		hydrating || search.year === undefined
			? undefined
			: String(search.year)
	const key =
		wanted === undefined ? LATEST.year : yearKey(wanted)
	const year: CommitteeYear | undefined =
		CommitteeYears.find((item) => item.year === key)
	const members = year?.committee ?? []
	const groups = groupsOf(members)
	// In the roster's order, so the bios read the way the list does.
	const bios = groups
		.flatMap((group) => group.people)
		.filter(hasBio)

	const pick = (next: string) => {
		navigate({
			search: {
				year: next === LATEST.year ? undefined : next,
			},
			replace: true,
			resetScroll: false,
		})
	}

	// The address the page was opened at. The engine mounts before a bio it
	// names exists (hydration renders the default year), focuses the first
	// window and writes the bare path over it.
	const [arrival] = useState(() =>
		typeof location === "undefined" ? "" : location.hash,
	)

	// After hydration: the guard's job is done, and an address that names a
	// bio (`?year=20-21#conor-mc-govern`) is followed now that it exists.
	const followed = useRef(false)
	const embedded = useEmbed() !== null
	useEffect(() => {
		if (hydrating || embedded) return
		document.getElementById(YEAR_GUARD_STYLE)?.remove()
		if (followed.current) return
		let hash = arrival.slice(1)
		try {
			hash = decodeURIComponent(hash)
		} catch {}
		// Only the bios window can have appeared since the engine looked.
		if (
			!hash ||
			!document.getElementById(hash)?.closest("#bios")
		) {
			return
		}
		// A task later, once the engine has placed the strip for its first
		// window: put the hash back and let the engine follow it.
		const timer = window.setTimeout(() => {
			followed.current = true
			if (location.hash && location.hash !== arrival) return
			if (!document.getElementById(hash)) return
			const oldURL = location.href
			const url = new URL(oldURL)
			url.hash = arrival
			history.replaceState(history.state, "", url)
			window.dispatchEvent(
				new HashChangeEvent("hashchange", {
					oldURL,
					newURL: url.href,
				}),
			)
		})
		return () => window.clearTimeout(timer)
	}, [hydrating, embedded, arrival])

	return (
		<Workspace label="Committee">
			<Column width="full">
				<Window
					id="committee"
					title="committee"
					command="cat committee.md"
					className="committee-main"
				>
					{hydrating && (
						<script
							// biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string, no user input.
							dangerouslySetInnerHTML={{
								__html: YEAR_GUARD,
							}}
						/>
					)}
					<CommitteeOutput
						yearKey={key}
						year={year}
						groups={groups}
						onPick={pick}
					/>
				</Window>
			</Column>
			{year && bios.length > 0 && (
				<Column
					width={bios.length > 3 ? "1/2" : "1/3"}
					className="committee-bios-col"
				>
					<Window
						id="bios"
						title="bios"
						command={`cat ${dirName(year.year)}/bios.md`}
						className="committee-bios"
					>
						<Bios year={year} people={bios} />
					</Window>
				</Column>
			)}
		</Workspace>
	)
}

/**
 * The prompt coming back once the last command has finished, one empty row
 * under the output: a solid cursor while the window has focus, hollow when
 * it hasn't (as kitty and foot draw an unfocused terminal).
 */
function PromptBack() {
	const { focused } = useWindowState()
	return (
		<div className="committee-back" aria-hidden>
			<Prompt cwd={CWD}>
				<Cursor hollow={!focused} />
			</Prompt>
		</div>
	)
}

/**
 * The first window's printout, top down in rows (committee.css): what
 * `cat committee.md` prints (the page's title and who to ask for what), the
 * row of years, which picks the roster, and `ls <year>/`, the roster
 * itself, over the window's whole width. Only the roster changes when a
 * year is picked.
 */
function CommitteeOutput({
	yearKey: key,
	year,
	groups,
	onPick,
}: {
	yearKey: string
	year: CommitteeYear | undefined
	groups: Group[]
	onPick: (year: string) => void
}) {
	return (
		<div className="committee-out">
			<h1 className="committee-title">
				<span aria-hidden className="text-key">
					#{" "}
				</span>
				Committee
			</h1>
			<CommitteeReadme />
			<Years selected={year?.year} onPick={onPick} />
			<Roster
				key={key}
				yearKey={key}
				year={year}
				groups={groups}
			/>
		</div>
	)
}

/** The README's text: who the committee is and who to ask for what. */
function CommitteeReadme() {
	return (
		<p className="committee-lead text-muted-foreground">
			The students who run CompSoc, elected by the members
			every year. For a member account, email{" "}
			<a href={`mailto:${ACCOUNTS_EMAIL}`} className="link">
				{ACCOUNTS_EMAIL}
			</a>
			; for anything else, ask on{" "}
			<a
				href={DISCORD_URL}
				target="_blank"
				rel="noopener noreferrer"
				className="link"
			>
				Discord
				<span className="sr-only">
					{" "}
					(opens in a new tab)
				</span>
			</a>
			.
		</p>
	)
}

/**
 * The years there are, in a row over the roster they pick: radios, so the
 * arrow keys move between them and the group has one name. Each is a
 * directory name to press (underlined, in the accent); the one picked is
 * filled like the bar's current workspace.
 */
function Years({
	selected,
	onPick,
}: {
	selected: string | undefined
	onPick: (year: string) => void
}) {
	// A phone's single row of years scrolls: keep the one picked in sight.
	const row = useRef<HTMLFieldSetElement>(null)
	useEffect(() => {
		const el = row.current
		const on = el
			?.querySelector(`input[value="${selected}"]`)
			?.closest<HTMLElement>("label")
		if (!el || !on || el.scrollWidth <= el.clientWidth)
			return
		// Clear of the edge's fade (3rem, committee.css) where more years
		// lie past it, so the year picked is never under it.
		const pad =
			Number.parseFloat(getComputedStyle(el).paddingLeft) +
			3.5 *
				Number.parseFloat(
					getComputedStyle(document.documentElement)
						.fontSize,
				)
		const left = on.offsetLeft - el.offsetLeft
		if (left < el.scrollLeft + pad) {
			el.scrollLeft = left - pad
		} else if (
			left + on.offsetWidth >
			el.scrollLeft + el.clientWidth - pad
		) {
			el.scrollLeft =
				left + on.offsetWidth - el.clientWidth + pad
		}
	}, [selected])
	// Which sides have more years past the edge (committee.css fades them).
	useEffect(() => {
		const el = row.current
		if (!el) return
		const measure = () => {
			const end = el.scrollWidth - el.clientWidth
			el.toggleAttribute(
				"data-more-start",
				el.scrollLeft > 1,
			)
			el.toggleAttribute(
				"data-more-end",
				el.scrollLeft < end - 1,
			)
			el.setAttribute("data-measured", "")
		}
		measure()
		const sizes = new ResizeObserver(measure)
		sizes.observe(el)
		el.addEventListener("scroll", measure, {
			passive: true,
		})
		return () => {
			sizes.disconnect()
			el.removeEventListener("scroll", measure)
		}
	}, [])
	return (
		<fieldset ref={row} className="committee-years">
			<legend className="sr-only">Committee year</legend>
			{CommitteeYears.map((item) => {
				const on = item.year === selected
				return (
					<label
						key={item.year}
						data-selected={on || undefined}
						className="committee-year"
					>
						<input
							type="radio"
							name="year"
							value={item.year}
							checked={on}
							onChange={() => onPick(item.year)}
							className="sr-only"
						/>
						<span className="committee-year-name tabular-nums">
							{dirName(item.year)}
							<span aria-hidden>/</span>
						</span>
					</label>
				)
			})}
		</fieldset>
	)
}

/**
 * `ls <year>/`: everyone on that year's committee, grouped by what they do.
 * Another year's roster takes its place at once, where it is.
 */
function Roster({
	yearKey: key,
	year,
	groups,
}: {
	yearKey: string
	year: CommitteeYear | undefined
	groups: Group[]
}) {
	const members = year?.committee ?? []
	const command = `ls ${dirName(key)}/`

	return (
		<div className="committee-roster">
			<div className="committee-ls-year">
				<Prompt cwd={CWD}>
					<span className="committee-cmd">{command}</span>
				</Prompt>
			</div>

			{!year ? (
				<div className="committee-note">
					<p className="text-muted-foreground">
						ls: cannot access '{dirName(key)}/': No such
						file or directory
					</p>
					<p className="committee-lead text-muted-foreground">
						There is a committee here for every year from{" "}
						<span className="text-foreground">
							{yearLabel(OLDEST.year)}
						</span>{" "}
						to{" "}
						<span className="text-foreground">
							{yearLabel(LATEST.year)}
						</span>
						: pick one from the list.
					</p>
				</div>
			) : members.length === 0 ? (
				<p className="committee-note text-muted-foreground">
					Nobody is listed for {yearLabel(year.year)} yet.
				</p>
			) : (
				groups.map((group) => (
					<section
						key={group.id}
						aria-labelledby={`group-${group.id}`}
						className="committee-group"
					>
						<h2
							id={`group-${group.id}`}
							className="committee-h2"
						>
							<span className="text-key" aria-hidden>
								##{" "}
							</span>
							{group.heading.charAt(0).toUpperCase() +
								group.heading.slice(1)}
							<span className="sr-only">
								, {yearLabel(year.year)}
							</span>
						</h2>
						<ul className="committee-rows">
							{group.people.map((person) => (
								<Member
									key={`${person.name}-${person.position}`}
									person={person}
								/>
							))}
						</ul>
					</section>
				))
			)}
			<PromptBack />
		</div>
	)
}

/**
 * One member: their photo or mark, their name, their role. Names line up in
 * one column; a long role wraps under itself, never under the mark. A name
 * with a bio leads to it.
 */
function Member({ person }: { person: Person }) {
	const photo = photoOf(person)
	// 13 cells of the mark, a whole number of pixels each; the CSS sets
	// the square it is drawn in (committee.css, --mark).
	const cell = 4
	return (
		<li className="committee-row">
			{photo ? (
				<img
					src={photo}
					alt=""
					width={13 * cell}
					height={13 * cell}
					decoding="async"
					className="committee-face"
				/>
			) : (
				<Identicon
					name={person.name}
					cell={cell}
					className="committee-mark"
				/>
			)}
			<div className="min-w-0">
				<p className="committee-name">
					{hasBio(person) ? (
						<a
							href={`#${slug(person.name)}`}
							className="committee-name-link"
						>
							{person.name}
						</a>
					) : (
						person.name
					)}
				</p>
				<p className="committee-role">{person.position}</p>
			</div>
		</li>
	)
}

/** "https://github.com/McGovMan" -> "github.com/McGovMan". */
function shortUrl(url: string): string {
	return url
		.replace(/^https?:\/\/(www\.)?/, "")
		.replace(/\/$/, "")
}

/**
 * `cat <year>/bios.md`: the bios that year's committee wrote, as a markdown
 * pager shows them: a heading each (with its hashes), the photo beside it,
 * the role, the bio and the person's own links.
 */
function Bios({
	year,
	people,
}: {
	year: CommitteeYear
	people: Person[]
}) {
	return (
		<div className="committee-bios-body">
			<ol
				data-size={people.length <= 3 ? "large" : undefined}
				className="committee-bio-list"
				aria-label={`Bios, ${yearLabel(year.year)}`}
			>
				{people.map((person) => (
					<Bio
						key={`${person.name}-${person.position}`}
						person={person}
					/>
				))}
			</ol>
			<PromptBack />
		</div>
	)
}

function Bio({ person }: { person: Person }) {
	const photo = photoOf(person)
	const id = slug(person.name)
	const links = (person.social_links ?? []).flatMap(
		(link) => Object.values(link),
	)
	return (
		<li id={id} className="committee-bio">
			<div className="committee-bio-view">
				{photo ? (
					<img
						src={photo}
						alt=""
						width={91}
						height={91}
						loading="lazy"
						decoding="async"
						className="committee-face"
					/>
				) : (
					<Identicon
						name={person.name}
						cell={7}
						className="committee-mark"
					/>
				)}
			</div>
			<div className="committee-bio-head">
				<h2
					id={`${id}-name`}
					className="committee-bio-name"
				>
					<span className="text-key" aria-hidden>
						##{" "}
					</span>
					{person.name}
				</h2>
				<p className="committee-bio-role">
					{person.position}
				</p>
			</div>
			<p className="committee-bio-text whitespace-pre-line text-muted-foreground">
				{person.bio.trim()}
			</p>
			{links.length > 0 && (
				<ul className="committee-bio-links">
					{links.map((url) => (
						<li key={url}>
							<a
								href={url}
								target="_blank"
								rel="noopener noreferrer"
								data-external
								className="link-arrow committee-bio-link"
							>
								{shortUrl(url)}
								<span className="sr-only">
									{" "}
									(opens in a new tab)
								</span>
							</a>
						</li>
					))}
				</ul>
			)}
		</li>
	)
}

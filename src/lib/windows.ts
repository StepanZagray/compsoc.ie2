/**
 * Every window of every workspace, in strip order: what the launcher lists
 * and jumps to. `id` is the window's deep link (`/events/#archive`), `title`
 * its short name in the taskbar and the launcher, for what it shows
 * (`about`, never a program's name or a file's extension), and `file` the
 * name of its file in the workspace's directory (`~/events/events.md`), which
 * the window's own command and the shell use. No two workspaces
 * show the same content: a page links to another's file, never copies it. Each page keeps its own
 * entry true to the windows it declares (the engine warns in dev when a
 * mounted workspace and this list disagree).
 */
export type WindowEntry = {
	id: string
	title: string
	/** Its name in the shell, where that is not the title. */
	file?: string
	/** Shown only sometimes (a committee year with bios): the launcher and
	 * the page load leave it out, the dev check lets it be there. */
	optional?: true
	/** In a column the workspace arrives with beside the first, on a screen
	 * at least 64rem wide (the page's leading `<Column width>`s add up to at
	 * most the whole width): the bar shows it open from the first paint.
	 * The engine warns in dev when this differs from the page's columns. */
	lead?: true
	/** A tmux window: the files its panes show, each a deep link of its
	 * own (`/#award`). The shell and the 404's tree list these, not the
	 * window, which is a program and no file. */
	panes?: readonly { id: string; file: string }[]
}

/** The files of a workspace's directory: its windows, and a tmux window's
 * panes in its place. */
export const filesOf = (path: string, all = false) =>
	(all ? (WINDOWS[path] ?? []) : windowsOf(path)).flatMap(
		(entry): readonly { id: string; file: string }[] =>
			entry.panes ?? [
				{ id: entry.id, file: entry.file ?? entry.title },
			],
	)

/** The windows a workspace always has, in strip order. */
export const windowsOf = (path: string) =>
	(WINDOWS[path] ?? []).filter((entry) => !entry.optional)

export const WINDOWS: Record<
	string,
	readonly WindowEntry[]
> = {
	"/": [
		{ id: "hello", title: "welcome", file: "fastfetch" },
		{
			id: "read",
			title: "about",
			panes: [
				{ id: "about", file: "about.md" },
				{ id: "award", file: "award.md" },
			],
		},
	],
	"/events": [
		{ id: "up-next", title: "upcoming", file: "events.md" },
		{
			id: "archive",
			title: "archive",
			file: "archive.log",
			lead: true,
		},
	],
	"/account": [
		{
			id: "account-get",
			title: "account",
			file: "account.md",
		},
		{
			id: "account-username",
			title: "username",
			file: "username.md",
			lead: true,
		},
		{
			id: "account-request",
			title: "request",
			file: "request.txt",
			lead: true,
		},
	],
	"/committee": [
		{
			id: "committee",
			title: "committee",
			file: "committee.md",
		},
		{
			id: "bios",
			title: "bios",
			file: "bios.md",
			optional: true,
		},
	],
	"/contact": [
		{
			id: "contact-reach",
			title: "contact",
			file: "contact.md",
		},
		{
			id: "contact-where",
			title: "map",
			file: "map.html",
			lead: true,
		},
		{
			id: "contact-instagram",
			title: "instagram",
			file: "instagram.html",
		},
	],
	"/constitution": [
		{
			id: "text",
			title: "constitution",
			file: "constitution.md",
		},
	],
	"404": [{ id: "shell", title: "bash" }],
}

import { Prompt } from "./window"

/**
 * The top of a window's content: the command that produced it, then its
 * heading. `index` is accepted for older call sites and not shown.
 */
export function SectionHead({
	title,
	command,
	path,
}: {
	index?: string
	title: string
	command: string
	path?: string
}) {
	return (
		<div>
			<Prompt path={path} command={command} />
			<h2 className="heading-2 mt-4 text-foreground-light">
				{title}
			</h2>
		</div>
	)
}

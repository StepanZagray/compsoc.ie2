import { Prompt } from "./window"

/**
 * A section's heading, with the command that "produced" it as a small prompt
 * line above. `index` and `path` are accepted for older call sites.
 */
export function SectionHead({
	title,
	command,
	path,
}: {
	index?: string
	title: string
	command?: string
	path?: string
}) {
	return (
		<div>
			{command && <Prompt path={path} command={command} />}
			<h2 className="heading-2 mt-2 text-foreground-light">
				{title}
			</h2>
		</div>
	)
}

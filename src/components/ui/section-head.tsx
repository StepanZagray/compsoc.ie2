/**
 * A section's heading: the title alone, in the wide display face. `index`,
 * `command` and `path` are accepted for older call sites and not shown.
 */
export function SectionHead({
	title,
	id,
}: {
	index?: string
	title: string
	command?: string
	path?: string
	id?: string
}) {
	return (
		<h2 id={id} className="heading-2 text-foreground-light">
			{title}
		</h2>
	)
}

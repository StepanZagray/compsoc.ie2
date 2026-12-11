import {
	type RefObject,
	useEffect,
	useRef,
	useState,
} from "react"
import { cn } from "#/lib/utils"

/** Puts text on the clipboard; false if the browser won't. */
async function toClipboard(text: string) {
	try {
		await navigator.clipboard.writeText(text)
		return true
	} catch {
		return false
	}
}

/**
 * A text control that copies `text`: `copy`, then `copied` for 1.5s, then
 * `copy` again, each printed in place (all three labels are laid out in one
 * cell, so the width never changes). If the clipboard can't be reached, it
 * selects `target`'s text instead so it can be copied by hand, and says so.
 * Hidden without JavaScript. Used by the account and contact pages; its look
 * (`.ac-control`) is in styles/account-contact.css.
 */
export function CopyButton({
	text,
	what,
	target,
	className,
}: {
	text: string
	/** What is copied, as a screen reader should hear it: "the request". */
	what: string
	/** The element showing `text`, selected if copying fails. */
	target: RefObject<HTMLElement | null>
	className?: string
}) {
	const [state, setState] = useState<
		"copy" | "copied" | "selected"
	>("copy")
	const timer =
		useRef<ReturnType<typeof setTimeout>>(undefined)
	useEffect(() => () => clearTimeout(timer.current), [])

	const settle = (next: "copied" | "selected") => {
		setState(next)
		clearTimeout(timer.current)
		timer.current = setTimeout(
			() => setState("copy"),
			next === "copied" ? 1500 : 4000,
		)
	}

	const copy = async () => {
		if (await toClipboard(text)) return settle("copied")
		const node = target.current
		const selection = window.getSelection()
		if (!node || !selection) return
		const range = document.createRange()
		range.selectNodeContents(node)
		selection.removeAllRanges()
		selection.addRange(range)
		// The old way still works where the async clipboard API is blocked.
		if (document.execCommand("copy")) {
			selection.removeAllRanges()
			return settle("copied")
		}
		settle("selected")
	}

	const labels = ["copy", "copied", "selected"] as const
	return (
		<>
			<button
				type="button"
				onClick={copy}
				aria-label={`Copy ${what}`}
				data-state={state}
				className={cn("ac-needs-js ac-control", className)}
			>
				<span className="inline-grid justify-items-start text-left">
					{labels.map((label) => (
						<span
							key={label}
							className={cn(
								"[grid-area:1/1]",
								label !== state && "invisible",
							)}
						>
							{label}
						</span>
					))}
				</span>
			</button>
			<span className="sr-only" aria-live="polite">
				{state === "copied"
					? `Copied ${what}.`
					: state === "selected"
						? `Couldn't reach the clipboard, so ${what} is selected: copy it from there.`
						: ""}
			</span>
		</>
	)
}

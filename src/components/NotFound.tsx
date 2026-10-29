import { Link, useLocation } from "@tanstack/react-router"
import { ArrowUpRight } from "lucide-react"
import type { CSSProperties } from "react"
import { RollText } from "#/components/ui/roll-text"

/** Somewhere else to go, as in the footer. */
const ELSEWHERE: ReadonlyArray<{
	text: string
	link: string
}> = [
	{ text: "Events", link: "/events" },
	{ text: "Contact", link: "/contact" },
]

const at = (i: number) => ({ "--i": i }) as CSSProperties

/**
 * 404 as a poster: the number set as big as the screen allows, with the
 * zero in the serif accent, over the shell session that failed to get here.
 */
export function NotFound() {
	const { pathname } = useLocation()

	return (
		<main className="page-enter shell flex min-h-svh flex-col pt-28 pb-16 text-foreground md:pt-36 md:pb-24">
			<div className="label fade-up flex items-center justify-between gap-4 border-border border-b pb-4 text-muted-foreground">
				<span>
					(404){" "}
					<span className="text-foreground">Not found</span>
				</span>
				<span className="truncate">
					<span className="text-accent">~ ❯</span> cd{" "}
					{pathname}
				</span>
			</div>

			<div className="mt-8 flex flex-1 flex-col justify-between gap-10 md:mt-10 lg:flex-row lg:items-end">
				<h1 className="display text-[clamp(9rem,54vw,34rem)] text-foreground-light leading-[0.8] tracking-[-0.07em] lg:text-[min(40vw,62svh)]">
					<span className="sr-only">
						404, page not found
					</span>
					<span aria-hidden className="line-mask rise">
						<span>
							4
							<span
								className="display-accent inline-block pr-[0.04em] text-accent tracking-normal"
								style={at(1)}
							>
								0
							</span>
							4
						</span>
					</span>
				</h1>
				<p
					aria-hidden
					className="display pb-[0.1em] text-[clamp(2.75rem,5.5vw,5.5rem)] text-foreground-light lg:text-right"
				>
					<span className="line-mask rise">
						<span style={at(2)}>Page not</span>
					</span>
					<span className="line-mask rise">
						<span
							className="display-accent text-accent"
							style={at(3)}
						>
							found.
						</span>
					</span>
				</p>
			</div>

			<div className="fade-up mt-12 grid gap-10 border-border border-t pt-6 md:mt-16 md:grid-cols-12 md:gap-6">
				<p className="label text-muted-foreground md:col-span-3">
					Error ·{" "}
					<span className="text-foreground">ENOENT</span>
				</p>

				<pre className="label min-w-0 overflow-x-auto whitespace-pre-wrap break-all text-muted-foreground normal-case leading-[1.9] tracking-normal md:col-span-5">
					<code>
						<span className="text-accent">~ ❯</span>{" "}
						<span className="text-foreground-light">
							cd {pathname}
						</span>
						{"\n"}
						cd: no such file or directory: {pathname}
						{"\n"}
						<span className="text-accent">~ ❯</span>{" "}
						<span
							aria-hidden
							className="inline-block h-[1.1em] w-[0.6em] translate-y-[0.2em] cursor-blink bg-foreground-light"
						/>
					</code>
				</pre>

				<div className="flex flex-col gap-6 md:col-span-4">
					<p className="max-w-xs text-muted-foreground leading-relaxed">
						This page doesn’t exist or has been moved.
					</p>
					<div className="flex flex-wrap items-center gap-x-6 gap-y-4">
						<Link
							to="/"
							className="group/roll inline-flex h-12 items-center gap-3 whitespace-nowrap rounded-full bg-foreground-light pr-1.5 pl-5 font-medium text-background outline-none transition-colors duration-500 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
						>
							<RollText>Back to home</RollText>
							<span className="flex size-9 items-center justify-center rounded-full bg-background text-foreground-light">
								<ArrowUpRight className="size-4 -rotate-90 transition-transform duration-500 ease-(--ease-out-expo) group-hover/roll:-rotate-135 motion-reduce:transition-none" />
							</span>
						</Link>
						{ELSEWHERE.map((page) => (
							<Link
								key={page.link}
								to={page.link}
								className="text-foreground text-link transition-colors hover:text-foreground-light"
							>
								{page.text}
							</Link>
						))}
					</div>
				</div>
			</div>
		</main>
	)
}

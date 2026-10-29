import { Link, useLocation } from "@tanstack/react-router"
import { Prompt, Window } from "#/components/ui/window"
import { PageLayout } from "#/layouts"

/** Where to go instead, as an `ls` of the site. */
const ELSEWHERE: ReadonlyArray<{
	name: string
	link: string
	about: string
}> = [
	{ name: "home/", link: "/", about: "back to the start" },
	{
		name: "events/",
		link: "/events",
		about: "what's on next",
	},
	{
		name: "contact/",
		link: "/contact",
		about: "email, Discord and where we are",
	},
]

/**
 * 404 as a terminal that tried to `cd` somewhere that isn't there: the
 * error, a plain sentence, and an `ls` of places that do exist.
 */
export function NotFound() {
	const { pathname } = useLocation()

	return (
		<PageLayout>
			<Window
				title={`kitty — cd ${pathname}`}
				enter={false}
				className="min-h-[min(36rem,calc(100svh-var(--bar-h)-var(--gap-out)*3))]"
				bodyClassName="flex flex-col p-5 font-mono text-sm md:p-8"
			>
				<Prompt
					command={`cd ${pathname}`}
					className="break-all"
				/>
				<p className="mt-1 break-all text-foreground">
					cd: no such file or directory: {pathname}
				</p>

				<h1 className="heading-2 mt-8 text-foreground-light md:mt-10">
					<span className="sr-only">404: </span>Page not
					found
				</h1>
				<p className="mt-2 max-w-xl font-sans text-base text-muted-foreground leading-relaxed">
					This page doesn’t exist or has been moved. Check
					the address, or try one of these.
				</p>

				<Prompt command="ls ~" className="mt-8 md:mt-10" />
				<ul className="mt-2 list-none">
					{ELSEWHERE.map((page) => (
						<li key={page.link}>
							<Link
								to={page.link}
								className="group/row -mx-2 grid grid-cols-[6.5rem_1fr] gap-x-4 rounded-sm px-2 py-1.5 outline-none transition-colors duration-200 hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring"
							>
								<span className="text-foreground-light group-hover/row:text-accent">
									{page.name}
								</span>
								<span className="text-muted-foreground">
									{page.about}
								</span>
							</Link>
						</li>
					))}
				</ul>

				<div className="mt-8 flex md:mt-10">
					<Link
						to="/"
						className="inline-flex h-11 items-center rounded-md bg-accent px-5 font-semibold text-background text-sm outline-none transition-colors duration-300 hover:bg-border-accent focus-visible:ring-2 focus-visible:ring-ring"
					>
						Back to home
					</Link>
				</div>

				<Prompt className="mt-auto pt-10">
					{" "}
					<span
						aria-hidden
						className="inline-block h-[1.1em] w-[0.6em] translate-y-[0.2em] cursor-blink bg-foreground"
					/>
				</Prompt>
			</Window>
		</PageLayout>
	)
}

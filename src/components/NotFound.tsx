import { Link, useLocation } from "@tanstack/react-router"
import { Prompt } from "#/components/ui/window"
import { PageLayout } from "#/layouts"

/** Where to go instead. */
const ELSEWHERE: ReadonlyArray<{
	name: string
	link: string
	about: string
}> = [
	{
		name: "Events",
		link: "/events",
		about: "What's on next",
	},
	{
		name: "Contact",
		link: "/contact",
		about: "Email, Discord and where we are",
	},
]

/**
 * 404: a plain page with one small terminal block (the `cd` that failed),
 * a clear way home, and a couple of other places to go.
 */
export function NotFound() {
	const { pathname } = useLocation()

	return (
		<PageLayout>
			<div className="max-w-2xl pt-4 md:pt-10">
				<h1 className="heading-1 text-foreground-light">
					<span className="sr-only">404: </span>Page not
					found
				</h1>
				<p className="mt-4 text-lg text-muted-foreground leading-relaxed">
					This page doesn’t exist or has been moved. Check
					the address, or head somewhere else.
				</p>

				<div className="mt-8 rounded-(--radius) border-2 border-border bg-card p-4 font-mono text-sm md:p-5">
					<Prompt
						command={`cd ${pathname}`}
						className="break-all"
					/>
					<p className="mt-1 break-all text-muted-foreground">
						cd: no such file or directory: {pathname}
					</p>
				</div>

				<div className="mt-8">
					<Link
						to="/"
						className="inline-flex h-11 items-center justify-center rounded-md bg-accent px-5 font-semibold text-background text-sm outline-none transition-colors duration-200 hover:bg-border-accent focus-visible:ring-2 focus-visible:ring-ring max-sm:w-full"
					>
						Back to home
					</Link>
				</div>

				<ul className="mt-10 list-none border-border border-t-2">
					{ELSEWHERE.map((page) => (
						<li
							key={page.link}
							className="border-border border-b-2"
						>
							<Link
								to={page.link}
								className="group/row -mx-2 flex min-h-14 items-center justify-between gap-4 rounded-md px-2 py-3 outline-none transition-colors duration-200 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
							>
								<span>
									<span className="block font-semibold text-foreground-light group-hover/row:text-accent">
										{page.name}
									</span>
									<span className="block text-muted-foreground text-sm">
										{page.about}
									</span>
								</span>
								<span
									aria-hidden
									className="font-mono text-muted-foreground group-hover/row:text-accent"
								>
									{page.link}
								</span>
							</Link>
						</li>
					))}
				</ul>
			</div>
		</PageLayout>
	)
}

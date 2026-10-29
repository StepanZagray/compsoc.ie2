import { Link, useLocation } from "@tanstack/react-router"
import { PageTitle } from "#/components/ui/page-title"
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
 * 404: the same plain header as every inner page, with the missing address
 * as its one mono line, a clear way home, and a couple of other places to go.
 */
export function NotFound() {
	const { pathname } = useLocation()

	return (
		<PageLayout>
			<PageTitle
				title={
					<>
						<span className="sr-only">404: </span>Page not
						found
					</>
				}
				subtitle="This page doesn’t exist or has been moved. Check the address, or head somewhere else."
				meta={
					<span className="break-all">
						404 · nothing at {pathname}
					</span>
				}
			/>

			<div className="flex max-w-2xl flex-col gap-10">
				<Link
					to="/"
					className="inline-flex h-11 items-center justify-center self-start rounded-md bg-accent px-5 font-semibold text-background text-sm outline-none transition-colors duration-200 hover:bg-border-accent focus-visible:ring-2 focus-visible:ring-ring max-sm:self-stretch"
				>
					Back to home
				</Link>

				<ul className="list-none border-border border-t">
					{ELSEWHERE.map((page) => (
						<li
							key={page.link}
							className="border-border border-b"
						>
							<Link
								to={page.link}
								className="group/row flex min-h-16 items-center justify-between gap-4 py-4 outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring"
							>
								<span>
									<span className="block font-semibold text-foreground-light text-lg transition-colors duration-200 group-hover/row:text-accent">
										{page.name}
									</span>
									<span className="block text-muted-foreground text-sm">
										{page.about}
									</span>
								</span>
								<span
									aria-hidden
									className="label text-muted-foreground transition-colors duration-200 group-hover/row:text-accent"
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

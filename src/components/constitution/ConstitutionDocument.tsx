import { ChevronDown } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { prefersReducedMotion } from "#/lib/motion"
import { cn } from "#/lib/utils"
import { ARTICLES, type Article } from "./articles"

const pad = (n: string) => n.padStart(2, "0")
const idOf = (n: string) => `article-${n}`

/** Clear of the floating bar, plus a little air. */
const BELOW_BAR = "calc(var(--bar-h) + var(--gap-out) * 2)"

/**
 * The constitution as a plain reading page: a sticky table of contents on
 * the left on desktop (the article you're reading marked), the text in a
 * comfortable column beside it. On phones the contents fold into a sticky
 * "Contents" control above the text that shows where you are.
 */
export function ConstitutionDocument() {
	const active = useActiveArticle()

	return (
		<div className="grid items-start gap-8 md:grid-cols-12 md:gap-10">
			<MobileContents active={active} />
			<nav
				aria-label="Contents"
				className="sticky hidden md:col-span-4 md:block lg:col-span-3"
				style={{ top: BELOW_BAR }}
			>
				<p className="flex items-baseline justify-between font-medium text-foreground-light text-sm">
					Contents
					<span className="font-mono font-normal text-muted-foreground text-xs tabular-nums">
						<span className="text-accent">
							{pad(active)}
						</span>
						/{pad(String(ARTICLES.length))}
					</span>
				</p>
				<div className="-mx-2 mt-3 max-h-[calc(100svh-var(--bar-h)-var(--gap-out)*2-5rem)] overflow-y-auto border-border border-t-2 px-2 pt-3 pb-2">
					<Contents active={active} />
				</div>
			</nav>

			<article
				aria-label="Constitution"
				className="min-w-0 md:col-span-8 lg:col-span-9"
			>
				<div className="max-w-[68ch]">
					{ARTICLES.map((article, i) => (
						<ArticleSection
							key={article.n}
							article={article}
							first={i === 0}
						/>
					))}
					<EndMark />
				</div>
			</article>
		</div>
	)
}

function Contents({
	active,
	onPick,
}: {
	active?: string
	onPick?: () => void
}) {
	return (
		<ol className="list-none">
			{ARTICLES.map(({ n, title }) => {
				const current = n === active
				return (
					<li key={n}>
						<a
							href={`#${idOf(n)}`}
							onClick={onPick}
							aria-current={
								current ? "location" : undefined
							}
							className={cn(
								"-mx-2 flex min-h-11 items-center gap-3 rounded-md px-2 py-2 text-sm leading-snug outline-none transition-colors duration-200 hover:bg-muted/70 hover:text-foreground-light focus-visible:ring-2 focus-visible:ring-ring md:min-h-0 md:py-1.5",
								current
									? "bg-muted text-foreground-light"
									: "text-muted-foreground",
							)}
						>
							<span
								className={cn(
									"w-5 shrink-0 font-mono text-xs tabular-nums",
									current
										? "text-accent"
										: "text-muted-foreground",
								)}
							>
								{pad(n)}
							</span>
							<span className="min-w-0">{title}</span>
						</a>
					</li>
				)
			})}
		</ol>
	)
}

/**
 * On phones: a sticky "Contents" control that names the article you're in;
 * tap it for the full list, tap an article to jump there and close it.
 */
function MobileContents({ active }: { active: string }) {
	const ref = useRef<HTMLDetailsElement>(null)
	const current = ARTICLES.find((a) => a.n === active)
	return (
		<nav
			aria-label="Contents"
			className="sticky z-10 md:hidden"
			style={{ top: BELOW_BAR }}
		>
			<details
				ref={ref}
				className="group/details rounded-(--radius) border-2 border-border bg-card shadow-[0_2px_20px_rgb(0_0_0/.25)]"
			>
				<summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-[calc(var(--radius)-2px)] px-4 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
					<span className="shrink-0 font-medium text-foreground-light text-sm">
						Contents
					</span>
					<span className="min-w-0 flex-1 truncate text-muted-foreground text-sm">
						<span className="font-mono text-accent text-xs">
							{pad(active)}
						</span>{" "}
						{current?.title}
					</span>
					<ChevronDown
						aria-hidden
						className="size-4 shrink-0 text-muted-foreground transition-transform duration-300 ease-(--ease-quint) group-open/details:rotate-180"
					/>
				</summary>
				<div className="max-h-[60svh] overflow-y-auto border-border border-t-2 px-4 py-2">
					<Contents
						active={active}
						onPick={() => {
							if (ref.current) ref.current.open = false
						}}
					/>
				</div>
			</details>
		</nav>
	)
}

function ArticleSection({
	article,
	first,
}: {
	article: Article
	first?: boolean
}) {
	const { n, title, body } = article

	return (
		<section
			id={idOf(n)}
			data-article={n}
			aria-labelledby={`${idOf(n)}-title`}
			className={cn(
				// Clear of the bar, and on phones the sticky contents too.
				"scroll-mt-[calc(var(--bar-h)+var(--gap-out)*3+3.25rem)] pb-2 md:scroll-mt-[calc(var(--bar-h)+var(--gap-out)*3)]",
				first ? "pt-0" : "pt-10 md:pt-12",
			)}
		>
			<h2
				id={`${idOf(n)}-title`}
				className="heading-2 flex items-baseline gap-3 text-foreground-light"
			>
				<span
					aria-hidden
					className="shrink-0 font-mono font-normal text-accent tabular-nums"
				>
					§{pad(n)}
				</span>
				<span className="sr-only">Article {n}: </span>
				<span className="min-w-0">{title}</span>
			</h2>
			<div
				className={cn(
					"mt-5 space-y-3 text-base text-foreground/85 leading-[1.7] md:text-[1.0625rem]",
					// Plain paragraphs and lists line up with clause text,
					// past the hanging number column.
					"[&>:not(.clause)]:pl-[4.5rem] sm:[&>:not(.clause)]:pl-[5.5rem]",
					"[&_li]:relative [&_li]:pl-5 [&_li]:before:absolute [&_li]:before:left-0 [&_li]:before:font-mono [&_li]:before:text-accent [&_li]:before:content-['-'] [&_ul]:space-y-2",
				)}
			>
				{body}
			</div>
		</section>
	)
}

/** The end of the document, with a way back up. */
function EndMark() {
	return (
		<div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-border border-t-2 pt-5">
			<p className="font-mono text-muted-foreground text-sm">
				End of the constitution
			</p>
			<button
				type="button"
				onClick={() => {
					window.scrollTo({
						top: 0,
						behavior: prefersReducedMotion()
							? "instant"
							: "smooth",
					})
				}}
				className="inline-flex h-11 cursor-pointer items-center rounded-md border-2 border-border px-4 font-semibold text-foreground text-sm outline-none transition-colors duration-300 hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-ring"
			>
				Back to top
			</button>
		</div>
	)
}

/**
 * Which article is being read: the one crossing a thin band a third of
 * the way down the screen. Articles are contiguous (spacing is padding, not
 * margin), so the band is always inside exactly one of them.
 */
function useActiveArticle() {
	const [active, setActive] = useState(ARTICLES[0].n)
	useEffect(() => {
		const sections = document.querySelectorAll<HTMLElement>(
			"[data-article]",
		)
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						const n = (entry.target as HTMLElement).dataset
							.article
						if (n) setActive(n)
					}
				}
			},
			{ rootMargin: "-33% 0px -66% 0px" },
		)
		for (const section of sections)
			observer.observe(section)
		return () => observer.disconnect()
	}, [])
	return active
}

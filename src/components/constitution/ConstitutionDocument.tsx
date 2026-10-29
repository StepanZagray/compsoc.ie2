import { useEffect, useRef, useState } from "react"
import { Prompt, Window } from "#/components/ui/window"
import { prefersReducedMotion } from "#/lib/motion"
import { cn } from "#/lib/utils"
import { ARTICLES, type Article } from "./articles"

const pad = (n: string) => n.padStart(2, "0")
const idOf = (n: string) => `article-${n}`

/** Clear of the floating bar, plus a little air. */
const BELOW_BAR = "calc(var(--bar-h) + var(--gap-out) * 2)"

/**
 * The constitution in a document viewer: a narrow outline pane (sticky on
 * desktop, the article you're reading lit like a selected line) tiled beside
 * a reading window rendered the way glow shows markdown. On phones the
 * outline folds into a disclosure above the text.
 */
export function ConstitutionDocument() {
	const active = useActiveArticle()

	return (
		<div className="grid items-start gap-(--gap-in) md:grid-cols-12">
			<MobileContents />
			<div
				className="sticky hidden md:col-span-4 md:block lg:col-span-3"
				style={{ top: BELOW_BAR }}
			>
				<Window
					title="nvim — outline"
					as="nav"
					aria-label="Articles"
					bodyClassName="flex max-h-[calc(100svh-var(--bar-h)-var(--gap-out)*3)] flex-col p-4 md:p-5"
				>
					<Prompt command="tree constitution/" />
					<p className="mt-4 flex justify-between font-mono text-muted-foreground text-xs">
						<span>outline</span>
						<span>
							<span className="text-accent">
								{pad(active)}
							</span>
							/{ARTICLES.length}
						</span>
					</p>
					<div className="-mx-2 mt-2 min-h-0 overflow-y-auto px-2">
						<Contents active={active} />
					</div>
				</Window>
			</div>

			<Window
				title="glow — constitution.md"
				as="article"
				aria-label="Constitution"
				className="md:col-span-8 lg:col-span-9"
				bodyClassName="px-5 py-6 md:px-10 md:py-8 xl:px-14"
			>
				<Prompt command="glow constitution.md" />
				<div className="max-w-[68ch]">
					{ARTICLES.map((article) => (
						<ArticleSection
							key={article.n}
							article={article}
						/>
					))}
					<EndMark />
				</div>
			</Window>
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
								"-mx-2 flex items-baseline gap-3 rounded-sm px-2 py-1.5 text-sm leading-snug outline-none transition-colors duration-200 hover:bg-muted/70 hover:text-foreground-light focus-visible:ring-2 focus-visible:ring-ring",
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

/** On phones the outline folds into a small window above the text. */
function MobileContents() {
	const ref = useRef<HTMLDetailsElement>(null)
	return (
		<Window
			title="nvim — outline"
			as="nav"
			aria-label="Articles"
			className="md:hidden"
		>
			<details ref={ref} className="group/details">
				<summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
					<span>
						<span className="text-accent">~ ❯</span>{" "}
						<span className="text-foreground">
							tree constitution/
						</span>
					</span>
					<span className="text-muted-foreground text-xs">
						{ARTICLES.length} articles{" "}
						<span
							aria-hidden
							className="inline-block text-accent transition-transform duration-300 ease-(--ease-quint) group-open/details:rotate-90"
						>
							›
						</span>
					</span>
				</summary>
				<div className="px-4 pb-4">
					<Contents
						onPick={() => {
							if (ref.current) ref.current.open = false
						}}
					/>
				</div>
			</details>
		</Window>
	)
}

function ArticleSection({ article }: { article: Article }) {
	const { n, title, body } = article

	return (
		<section
			id={idOf(n)}
			data-article={n}
			aria-labelledby={`${idOf(n)}-title`}
			className="pt-10 pb-2 md:pt-12"
			style={{
				scrollMarginTop: `calc(${BELOW_BAR} + var(--gap-out))`,
			}}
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

/** The end of the file, the way less marks it. */
function EndMark() {
	return (
		<div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-border border-t-2 pt-5">
			<p className="font-mono text-muted-foreground text-sm">
				<span className="bg-foreground px-1 text-background">
					(END)
				</span>{" "}
				constitution.md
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
				className="inline-flex h-10 cursor-pointer items-center rounded-md border-2 border-border px-4 font-mono font-semibold text-foreground text-sm outline-none transition-colors duration-300 hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-ring"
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

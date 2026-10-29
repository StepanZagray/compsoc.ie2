import { ArrowUp } from "lucide-react"
import {
	type CSSProperties,
	useEffect,
	useRef,
	useState,
} from "react"
import { RollText } from "#/components/ui/roll-text"
import { useWindowEnter } from "#/hooks/useWindowEnter"
import { prefersReducedMotion } from "#/lib/motion"
import { cn } from "#/lib/utils"
import { ARTICLES, type Article } from "./articles"

const pad = (n: string) => n.padStart(2, "0")
const idOf = (n: string) => `article-${n}`
const at = (i: number) => ({ "--i": i }) as CSSProperties

/**
 * The constitution as a long read: a sticky contents column on the left
 * (the article you're reading is lit), the text at a comfortable measure on
 * the right, every article opening on a hairline with its number set large.
 */
export function ConstitutionDocument() {
	const active = useActiveArticle()

	return (
		<div className="grid gap-10 md:grid-cols-12 md:gap-6">
			<aside className="md:col-span-4 lg:col-span-3">
				<MobileContents />
				<nav
					aria-label="Articles"
					className="sticky top-28 hidden border-border border-t pt-5 md:block"
				>
					<p className="label flex justify-between border-border border-b pb-3 text-muted-foreground">
						<span className="text-foreground">
							Contents
						</span>
						<span>
							<span className="text-accent">
								{pad(active)}
							</span>{" "}
							/ {ARTICLES.length}
						</span>
					</p>
					<Contents active={active} />
				</nav>
			</aside>

			<div className="min-w-0 md:col-span-8 lg:col-span-7 lg:col-start-5">
				{ARTICLES.map((article) => (
					<ArticleSection
						key={article.n}
						article={article}
					/>
				))}
				<EndMark />
			</div>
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
		<ol className="mt-2 list-none">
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
								"group/toc flex items-baseline gap-3 py-[0.4rem] text-[0.875rem] leading-snug outline-none transition-colors duration-300 hover:text-foreground-light focus-visible:text-foreground-light",
								current
									? "text-foreground-light"
									: "text-muted-foreground",
							)}
						>
							<span
								className={cn(
									"label w-6 shrink-0 tabular-nums transition-colors duration-300",
									current
										? "text-accent"
										: "text-muted-foreground/70",
								)}
							>
								{pad(n)}
							</span>
							<span className="transition-transform duration-500 ease-(--ease-out-expo) group-hover/toc:translate-x-1 motion-reduce:transition-none">
								{title}
							</span>
							<span
								aria-hidden
								className={cn(
									"ml-auto size-1.5 shrink-0 translate-y-[-0.15em] self-center rounded-full bg-accent transition-[opacity,scale] duration-500 ease-(--ease-out-expo)",
									current
										? "scale-100 opacity-100"
										: "scale-0 opacity-0",
								)}
							/>
						</a>
					</li>
				)
			})}
		</ol>
	)
}

/** On phones the contents fold into a disclosure above the text. */
function MobileContents() {
	const ref = useRef<HTMLDetailsElement>(null)
	return (
		<details
			ref={ref}
			className="group/details -mt-12 md:hidden"
		>
			<summary className="label flex cursor-pointer list-none items-center justify-between py-4 text-foreground [&::-webkit-details-marker]:hidden">
				<span>
					Contents{" "}
					<span className="text-muted-foreground">
						({ARTICLES.length} articles)
					</span>
				</span>
				<span
					aria-hidden
					className="text-accent transition-transform duration-500 ease-(--ease-out-expo) group-open/details:rotate-45"
				>
					+
				</span>
			</summary>
			<div className="pb-4">
				<Contents
					onPick={() => {
						if (ref.current) ref.current.open = false
					}}
				/>
			</div>
		</details>
	)
}

function ArticleSection({ article }: { article: Article }) {
	const ref = useRef<HTMLElement>(null)
	useWindowEnter(ref, 0.05)
	const { n, title, body } = article

	return (
		<section
			ref={ref}
			id={idOf(n)}
			data-article={n}
			aria-labelledby={`${idOf(n)}-title`}
			className="reveal scroll-mt-24 pb-16 md:scroll-mt-28 md:pb-24"
		>
			<header className="border-border border-t pt-5">
				<p className="label fade-up flex justify-between text-muted-foreground">
					<span>Article</span>
					<span>§ {pad(n)}</span>
				</p>
				<div className="mt-6 flex items-end gap-5 md:mt-8 md:gap-8">
					<span
						aria-hidden
						className="line-mask rise shrink-0 font-light font-mono text-[clamp(3.5rem,7vw,6.5rem)] text-accent tabular-nums leading-[0.8] tracking-[-0.06em]"
					>
						<span>{pad(n)}</span>
					</span>
					<h2
						id={`${idOf(n)}-title`}
						className="display min-w-0 pb-[0.04em] text-[clamp(1.625rem,3vw,2.75rem)] text-foreground-light leading-[1.02] tracking-[-0.035em]"
					>
						<span className="sr-only">Article {n}: </span>
						<span className="line-mask rise">
							<span style={at(1)}>{title}</span>
						</span>
					</h2>
				</div>
			</header>
			<div
				className={cn(
					"mt-10 max-w-[65ch] space-y-4 text-[1.0625rem] text-foreground/80 leading-relaxed md:mt-14",
					// Plain paragraphs and lists line up with clause text,
					// past the hanging number column.
					"[&>:not(.clause)]:pl-[4.5rem] sm:[&>:not(.clause)]:pl-24",
					"[&_li]:relative [&_li]:pl-5 [&_li]:before:absolute [&_li]:before:left-0 [&_li]:before:text-accent [&_li]:before:content-['—'] [&_ul]:space-y-2",
				)}
			>
				{body}
			</div>
		</section>
	)
}

function EndMark() {
	return (
		<div className="label flex items-center justify-between gap-4 border-border border-t pt-5 text-muted-foreground">
			<span>
				<span className="text-accent">EOF</span> · End of
				constitution
			</span>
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
				className="group/roll label inline-flex cursor-pointer items-center gap-2 text-foreground transition-colors hover:text-foreground-light"
			>
				<RollText>Back to top</RollText>
				<ArrowUp className="size-3.5 transition-transform duration-500 ease-(--ease-out-expo) group-hover/roll:-translate-y-0.5" />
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

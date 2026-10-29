import { ArrowUpRight, Check, Copy } from "lucide-react"
import {
	type CSSProperties,
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react"
import { RollText } from "#/components/ui/roll-text"
import { cn } from "#/lib/utils"

export const EMAIL = "compsoc@socs.universityofgalway.ie"

type Channel = {
	name: string
	/** What it is, in the left-hand index column. */
	kind: string
	/** The address or handle, set as a mono label. */
	handle: ReactNode
} /** Opens in a new tab. */ & (
	| { href: string; copy?: never }
	/** Copies this text on click. */
	| { copy: string; href?: never }
)

/** Every way to reach us, one row each. */
const CHANNELS: ReadonlyArray<Channel> = [
	{
		name: "Email",
		kind: "Mail",
		// Breaks only between the address's parts, never mid-word.
		handle: (
			<>
				compsoc@
				<wbr />
				socs.
				<wbr />
				universityofgalway.ie
			</>
		),
		copy: EMAIL,
	},
	{
		name: "Instagram",
		kind: "Social",
		handle: "@compsocgalway",
		href: "https://instagram.com/compsocgalway/",
	},
	{
		name: "Discord",
		kind: "Chat",
		handle: "discord.compsoc.ie",
		href: "https://discord.compsoc.ie/",
	},
	{
		name: "Join on YourSpace",
		kind: "Membership",
		handle: "Events, services & community",
		href: "https://socs.universityofgalway.ie/societies/compsoc",
	},
]

const at = (i: number) => ({ "--i": i }) as CSSProperties

/**
 * The channels as an editorial index: one hairline row per way to reach us,
 * the name set big, the handle in mono, and what a click does (open, copy)
 * in a round badge. On hover a faint panel sweeps up behind the row, the
 * name rolls and nudges right, and the badge fills.
 */
export function ChannelList() {
	return (
		<ul className="list-none">
			{CHANNELS.map((channel, i) => (
				<li
					key={channel.name}
					className="fade-up border-border border-b"
					style={at(i)}
				>
					<ChannelRow channel={channel} n={i + 1} />
				</li>
			))}
		</ul>
	)
}

const rowClass =
	"group/roll relative isolate grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 py-6 text-left outline-none md:grid-cols-12 md:gap-x-6 md:py-9"

function ChannelRow({
	channel,
	n,
}: {
	channel: Channel
	n: number
}) {
	const { name, kind, handle } = channel
	const [copied, setCopied] = useState(false)
	const timer = useRef<ReturnType<typeof setTimeout>>(null)

	useEffect(
		() => () => {
			if (timer.current) clearTimeout(timer.current)
		},
		[],
	)

	const copy = useCallback((text: string) => {
		navigator.clipboard.writeText(text)
		setCopied(true)
		if (timer.current) clearTimeout(timer.current)
		timer.current = setTimeout(() => setCopied(false), 2000)
	}, [])

	const isCopy = channel.copy !== undefined

	const body = (
		<>
			{/* The sweep: a faint panel that rises behind the row. */}
			<span
				aria-hidden
				className="absolute -inset-x-4 inset-y-0 -z-10 origin-bottom scale-y-0 rounded-sm bg-foreground-light/[0.035] transition-transform duration-700 ease-(--ease-out-expo) group-hover/roll:scale-y-100 group-focus-visible/roll:scale-y-100 motion-reduce:transition-none md:-inset-x-6"
			/>
			<span className="label hidden text-muted-foreground md:col-span-3 md:block">
				<span className="text-accent">
					{String(n).padStart(2, "0")}
				</span>{" "}
				/ {kind}
			</span>
			<span className="col-start-1 row-start-1 min-w-0 md:col-span-6 md:col-start-4">
				<span className="display block text-[clamp(2.25rem,5vw,4.5rem)] text-foreground-light leading-[1.02] transition-[translate,color] duration-700 ease-(--ease-out-expo) group-hover/roll:translate-x-3 group-focus-visible/roll:translate-x-3 motion-reduce:transition-none md:group-hover/roll:translate-x-5">
					<RollText className="max-w-full pb-[0.06em]">
						{name}
					</RollText>
				</span>
				<span className="label mt-3 block text-muted-foreground [overflow-wrap:anywhere] md:hidden">
					{handle}
				</span>
			</span>
			<span className="label hidden text-muted-foreground [overflow-wrap:anywhere] md:col-span-2 md:col-start-10 md:block">
				{handle}
			</span>
			<span
				aria-hidden
				className={cn(
					"col-start-2 row-start-1 flex size-12 items-center justify-center justify-self-end rounded-full border border-border text-foreground-light transition-colors duration-500 group-hover/roll:border-foreground-light group-hover/roll:bg-foreground-light group-hover/roll:text-background group-focus-visible/roll:border-foreground-light group-focus-visible/roll:bg-foreground-light group-focus-visible/roll:text-background md:col-start-12 md:size-14",
					copied &&
						"border-accent! bg-accent! text-background!",
				)}
			>
				{isCopy ? (
					copied ? (
						<Check className="size-5" />
					) : (
						<Copy className="size-[1.125rem] transition-transform duration-500 ease-(--ease-out-expo) group-hover/roll:-rotate-12 motion-reduce:transition-none" />
					)
				) : (
					<ArrowUpRight className="size-5 transition-transform duration-500 ease-(--ease-out-expo) group-hover/roll:rotate-45 motion-reduce:transition-none" />
				)}
			</span>
		</>
	)

	const { copy: text } = channel
	if (text !== undefined) {
		return (
			<button
				type="button"
				onClick={() => copy(text)}
				className={rowClass}
			>
				{body}
				<span
					className={cn(
						"label pointer-events-none absolute right-0 bottom-2 text-accent transition-opacity duration-300 md:bottom-3",
						copied ? "opacity-100" : "opacity-0",
					)}
					aria-hidden
				>
					Copied to clipboard
				</span>
				<span className="sr-only" aria-live="polite">
					{copied
						? `${name} address copied`
						: `Copy ${name} address`}
				</span>
			</button>
		)
	}

	return (
		<a
			href={channel.href}
			target="_blank"
			rel="noopener noreferrer"
			className={rowClass}
		>
			{body}
			<span className="sr-only">(opens in a new tab)</span>
		</a>
	)
}

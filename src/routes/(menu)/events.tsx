import { createFileRoute } from "@tanstack/react-router"
import {
	Fragment,
	useEffect,
	useMemo,
	useState,
} from "react"
import {
	eventDate,
	eventYear,
} from "#/components/events/event-date"
import { EventRow } from "#/components/events/event-row"
import { EventSearch } from "#/components/events/event-search"
import {
	EventsError,
	EventsLoading,
	PastEmpty,
	SearchEmpty,
	UpcomingEmpty,
} from "#/components/events/event-states"
import {
	type EventsTab,
	EventTabs,
} from "#/components/events/event-tabs"
import { LoadMore } from "#/components/ui/load-more"
import { PageTitle } from "#/components/ui/page-title"
import { Prompt, Window } from "#/components/ui/window"
import { useEvents } from "#/hooks/useEvents"
import { PageLayout } from "#/layouts"
import { seo } from "#/lib/seo"
import {
	type EventsScope,
	type EventType,
	splitEvents,
} from "#/services/events"

/** Event rows rendered per scroll step; Past holds a decade of events. */
const EVENTS_PAGE_SIZE = 20

export const Route = createFileRoute("/(menu)/events")({
	component: RouteComponent,
	head: () =>
		seo({
			title: "Events | CompSoc",
			description:
				"Upcoming and past CompSoc events: workshops, talks, hackathons and socials for University of Galway students interested in technology.",
			path: "/events",
		}),
	validateSearch: (search: {
		tab?: "upcoming" | "past"
		q?: string
	}) => ({
		// default to upcoming when tab is missing/invalid
		tab: search.tab === "past" ? "past" : "upcoming",
		// keep q only when it's a string; empty string means no filter
		q: typeof search.q === "string" ? search.q : "",
	}),
})

function RouteComponent() {
	const { tab, q } = Route.useSearch() as {
		tab: "upcoming" | "past"
		q: string
	}
	const navigate = Route.useNavigate()

	const activeTab: "upcoming" | "past" = tab
	const pastSearchQuery = q ?? ""
	// Upcoming needs only the small upcoming snapshot; the full history is
	// fetched the first time someone opens Past.
	const scope: EventsScope =
		activeTab === "past" ? "all" : "upcoming"

	const {
		events: allEvents,
		isLoading,
		isError,
	} = useEvents(scope)
	const { past, upcoming } = useMemo(
		() => splitEvents(allEvents),
		[allEvents],
	)

	const filteredPast = useMemo(() => {
		if (!pastSearchQuery.trim()) return past
		const q = pastSearchQuery.trim().toLowerCase()
		const years = [...q.matchAll(/\b(19|20)\d{2}\b/g)].map(
			(m) => Number.parseInt(m[0], 10),
		)
		const yearFrom =
			years.length >= 2 ? Math.min(...years) : years[0]
		const yearTo =
			years.length >= 2 ? Math.max(...years) : years[0]

		return past.filter((event: EventType) => {
			const title = event.Title.toLowerCase()
			const location = (event.Location ?? "").toLowerCase()
			const datetimeFormatted = (
				event.DatetimeFormatted ?? ""
			).toLowerCase()

			const matchesTitle = title.includes(q)
			const matchesLocation = location.includes(q)
			const matchesTimeText = datetimeFormatted.includes(q)

			let matchesTimeRange = false
			if (yearFrom != null && !Number.isNaN(yearFrom)) {
				const startYear = new Date(
					event.StartDatetime,
				).getFullYear()
				const endYear = new Date(
					event.EndDatetime,
				).getFullYear()
				if (yearTo != null && !Number.isNaN(yearTo)) {
					matchesTimeRange =
						(startYear >= yearFrom &&
							startYear <= yearTo) ||
						(endYear >= yearFrom && endYear <= yearTo) ||
						(startYear <= yearFrom && endYear >= yearTo)
				} else {
					matchesTimeRange =
						startYear === yearFrom || endYear === yearFrom
				}
			}

			return (
				matchesTitle ||
				matchesLocation ||
				matchesTimeText ||
				matchesTimeRange
			)
		})
	}, [past, pastSearchQuery])

	const events =
		activeTab === "upcoming" ? upcoming : filteredPast

	// Render the list a page at a time as the reader scrolls. The count resets
	// whenever the tab or search changes (the key no longer matches).
	const listKey = `${activeTab}:${pastSearchQuery}`
	const [page, setPage] = useState({
		key: listKey,
		count: EVENTS_PAGE_SIZE,
	})
	const visibleCount =
		page.key === listKey ? page.count : EVENTS_PAGE_SIZE
	const visibleEvents = events.slice(0, visibleCount)

	// The past total is only known once the full history has loaded; keep it
	// for the tab label after switching back to Upcoming.
	const [pastTotal, setPastTotal] = useState<number>()
	const pastLoaded =
		activeTab === "past" && !isLoading && !isError
	useEffect(() => {
		if (pastLoaded) setPastTotal(past.length)
	}, [pastLoaded, past.length])

	// How many events each archive year holds, for the year headings.
	const perYear = useMemo(() => {
		const counts = new Map<string, number>()
		for (const event of events) {
			const year = eventYear(event)
			counts.set(year, (counts.get(year) ?? 0) + 1)
		}
		return counts
	}, [events])

	const selectTab = (next: EventsTab) => {
		if (next === activeTab) return
		navigate({
			search: (prev) => ({
				...prev,
				tab: next,
				// clear search when going back to upcoming; keep it for past
				q: next === "past" ? (prev.q ?? "") : "",
			}),
		})
	}
	// Searching always looks through the archive, so it switches to Past.
	const setQuery = (value: string) =>
		navigate({
			search: (prev) => ({
				...prev,
				tab: "past",
				q: value,
			}),
			replace: true,
		})

	const query = pastSearchQuery.trim()
	const command =
		activeTab === "upcoming"
			? "ls ./events --upcoming"
			: query
				? `ls ./events --past | grep "${query}"`
				: "ls ./events --past"
	const knownPast =
		activeTab === "past" && pastLoaded
			? past.length
			: pastTotal

	return (
		<PageLayout>
			<div className="grid gap-(--gap-in) lg:grid-cols-12">
				<PageTitle
					title="Events"
					command={command}
					className="lg:col-span-8"
					subtitle="Workshops, talks, hackathons and socials. What's coming up next, and every event we've run since 2015."
				/>
				<Window
					title="kitty — events"
					enter={false}
					className="intro-page lg:col-span-4"
					bodyClassName="flex flex-col gap-5 p-5 md:p-6"
				>
					<div>
						<Prompt path="~/events" command="ls" />
						<div className="mt-3">
							<EventTabs
								active={activeTab}
								counts={{
									upcoming:
										isLoading || isError
											? undefined
											: upcoming.length,
									past: knownPast,
								}}
								onSelect={selectTab}
							/>
						</div>
					</div>
					<ArchiveFacts />
					<div className="lg:mt-auto">
						<EventSearch
							value={pastSearchQuery}
							onChange={setQuery}
						/>
						<p className="mt-2 font-mono text-muted-foreground text-xs">
							searches past events by title, room, date or a
							range like 2019–2022
						</p>
					</div>
				</Window>
			</div>

			<Window
				title={
					activeTab === "upcoming"
						? "calcurse — upcoming"
						: query
							? `calcurse — grep ${query}`
							: "calcurse — past"
				}
				aria-label={
					activeTab === "upcoming"
						? "Upcoming events"
						: "Past events"
				}
				bodyClassName="flex flex-col"
			>
				<div className="flex items-baseline justify-between gap-4 px-5 pt-5 pb-4 md:px-6">
					<Prompt
						path="~/events"
						command={
							activeTab === "upcoming"
								? "calcurse --upcoming"
								: query
									? `calcurse --past | grep "${query}"`
									: "calcurse --past"
						}
						className="min-w-0 truncate"
					/>
					{!isLoading && !isError && events.length > 0 && (
						<span className="shrink-0 font-mono text-muted-foreground text-xs tabular-nums">
							{visibleEvents.length}/{events.length}
						</span>
					)}
				</div>

				{isError ? (
					<EventsError />
				) : isLoading ? (
					<EventsLoading />
				) : events.length === 0 ? (
					activeTab === "upcoming" ? (
						<UpcomingEmpty
							pastCount={pastTotal}
							onShowPast={() => selectTab("past")}
						/>
					) : query ? (
						<SearchEmpty
							query={query}
							onClear={() => setQuery("")}
						/>
					) : (
						<PastEmpty />
					)
				) : (
					<>
						<ListHead />
						<ul>
							{visibleEvents.map((event, index) => {
								const year = eventYear(event)
								const newYear =
									activeTab === "past" &&
									(index === 0 ||
										eventYear(visibleEvents[index - 1]) !==
											year)
								return (
									<Fragment
										key={`${event.EventID}-${event.EventDetailsID}`}
									>
										{newYear && (
											<YearHead
												year={year}
												count={perYear.get(year) ?? 0}
											/>
										)}
										<EventRow event={event} />
									</Fragment>
								)
							})}
						</ul>
					</>
				)}

				{!isLoading &&
					!isError &&
					events.length > visibleCount && (
						<div className="flex items-center justify-between gap-4 border-border border-t px-5 py-4 md:px-6">
							<span className="font-mono text-muted-foreground text-xs">
								-- more --
							</span>
							<LoadMore
								key={`${listKey}:${visibleCount}`}
								label={`show ${Math.min(EVENTS_PAGE_SIZE, events.length - visibleCount)} more · ${events.length - visibleCount} left`}
								onLoad={() =>
									setPage({
										key: listKey,
										count: visibleCount + EVENTS_PAGE_SIZE,
									})
								}
							/>
						</div>
					)}
			</Window>
		</PageLayout>
	)
}

const latest = __EVENT_STATS__.latest[0]

/** A fastfetch-style readout of the archive, from the build's snapshot. */
function ArchiveFacts() {
	const facts: Array<[string, string]> = [
		["since", String(__EVENT_STATS__.since)],
		["total", `${__EVENT_STATS__.total} events`],
	]
	if (latest) {
		const date = eventDate(latest as EventType)
		facts.push([
			"latest",
			`${latest.Title} · ${date.day} ${date.month} ${date.year}`,
		])
	}
	return (
		<dl className="grid grid-cols-[4.5rem_1fr] gap-y-0.5 font-mono text-sm">
			{facts.map(([key, value]) => (
				<div key={key} className="contents">
					<dt className="text-accent">{key}</dt>
					<dd className="truncate text-foreground">
						{value}
					</dd>
				</div>
			))}
		</dl>
	)
}

/** Column heads over the listing, like a TUI table header. */
function ListHead() {
	return (
		<div
			aria-hidden
			className="hidden grid-cols-[7.5rem_1fr_minmax(0,17rem)] gap-x-6 border-border border-t px-6 py-2 font-mono text-muted-foreground text-xs md:grid"
		>
			<span>date</span>
			<span>event</span>
			<span>when · where</span>
		</div>
	)
}

/** An archive year, as an in-window header over its events. */
function YearHead({
	year,
	count,
}: {
	year: string
	count: number
}) {
	return (
		<li className="flex items-center gap-3 border-border border-t bg-muted/30 px-5 py-2 font-mono text-xs md:px-6">
			<h2 className="font-semibold text-foreground-light text-sm">
				{year}
			</h2>
			<span aria-hidden className="h-px flex-1 bg-border" />
			<span className="text-muted-foreground tabular-nums">
				{count} {count === 1 ? "event" : "events"}
			</span>
		</li>
	)
}

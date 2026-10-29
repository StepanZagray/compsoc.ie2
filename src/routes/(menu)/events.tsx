import { createFileRoute } from "@tanstack/react-router"
import {
	type CSSProperties,
	Fragment,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react"
import { eventYear } from "#/components/events/event-date"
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
import { useEvents } from "#/hooks/useEvents"
import { useWindowEnter } from "#/hooks/useWindowEnter"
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

	const listRef = useRef<HTMLElement>(null)
	useWindowEnter(listRef, 0.05)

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

	return (
		<PageLayout>
			<PageTitle
				title="Events"
				accent="& happenings"
				index="02"
				command={command}
				subtitle="Workshops, talks, hackathons and socials. What's coming up next, and every event we've run since 2015."
			/>

			<section
				ref={listRef}
				aria-label={
					activeTab === "upcoming"
						? "Upcoming events"
						: "Past events"
				}
				className="reveal flex flex-col"
			>
				<div className="fade-up grid gap-10 md:grid-cols-12 md:items-end md:gap-6">
					<div className="md:col-span-7">
						<EventTabs
							active={activeTab}
							counts={{
								upcoming:
									isLoading || isError
										? undefined
										: upcoming.length,
								past:
									activeTab === "past" && pastLoaded
										? past.length
										: pastTotal,
							}}
							onSelect={selectTab}
						/>
					</div>
					{activeTab === "past" && (
						<div className="md:col-span-5 md:pb-3">
							<EventSearch
								value={pastSearchQuery}
								onChange={setQuery}
							/>
						</div>
					)}
				</div>

				<div className="mt-14 md:mt-20">
					{isError ? (
						<EventsError />
					) : isLoading ? (
						<EventsLoading />
					) : events.length === 0 ? (
						activeTab === "upcoming" ? (
							<UpcomingEmpty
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
							<ListHead
								shown={visibleEvents.length}
								total={events.length}
							/>
							<ul>
								{visibleEvents.map((event, index) => {
									const year = eventYear(event)
									const newYear =
										activeTab === "past" &&
										(index === 0 ||
											eventYear(
												visibleEvents[index - 1],
											) !== year)
									// Stagger within the batch that just arrived.
									const stagger =
										Math.min(index % EVENTS_PAGE_SIZE, 8) *
										0.6
									return (
										<Fragment
											key={`${event.EventID}-${event.EventDetailsID}`}
										>
											{newYear && (
												<YearHead
													year={year}
													count={perYear.get(year) ?? 0}
													first={index === 0}
												/>
											)}
											<EventRow
												event={event}
												stagger={stagger}
											/>
										</Fragment>
									)
								})}
							</ul>
						</>
					)}
				</div>
				{!isLoading &&
					!isError &&
					events.length > visibleCount && (
						<div className="mt-14 flex justify-center md:mt-20">
							<LoadMore
								key={`${listKey}:${visibleCount}`}
								label={`Show more · ${events.length - visibleCount} left`}
								onLoad={() =>
									setPage({
										key: listKey,
										count: visibleCount + EVENTS_PAGE_SIZE,
									})
								}
							/>
						</div>
					)}
			</section>
		</PageLayout>
	)
}

/** Column heads over the index, like a table of contents. */
function ListHead({
	shown,
	total,
}: {
	shown: number
	total: number
}) {
	return (
		<div className="label fade-up grid grid-cols-[4.25rem_1fr] gap-x-4 border-border border-b pb-4 text-muted-foreground md:grid-cols-12 md:gap-x-6">
			<span className="md:col-span-2">Date</span>
			<span className="hidden md:col-span-6 md:block">
				Event
			</span>
			<span className="hidden md:col-span-3 md:block">
				Details
			</span>
			<span className="justify-self-end tabular-nums md:col-span-1">
				{String(shown).padStart(2, "0")} /{" "}
				{String(total).padStart(2, "0")}
			</span>
		</div>
	)
}

/** An archive year, set large over its events. */
function YearHead({
	year,
	count,
	first,
}: {
	year: string
	count: number
	first: boolean
}) {
	return (
		<li
			className={`fade-up flex items-end justify-between gap-6 border-border border-b pb-5 ${first ? "pt-10 md:pt-14" : "pt-20 md:pt-32"}`}
			style={{ "--i": 0 } as CSSProperties}
		>
			<h2 className="display text-[clamp(3.25rem,7.5vw,7rem)] text-foreground-light">
				{year}
			</h2>
			<p className="label pb-2 text-muted-foreground">
				({String(count).padStart(2, "0")}){" "}
				{count === 1 ? "event" : "events"}
			</p>
		</li>
	)
}

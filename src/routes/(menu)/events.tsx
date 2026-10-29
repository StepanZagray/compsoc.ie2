import { createFileRoute } from "@tanstack/react-router"
import { useEffect, useMemo, useState } from "react"
import { eventYear } from "#/components/events/event-date"
import {
	EventRow,
	type EventStatus,
} from "#/components/events/event-row"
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
	const knownPast =
		activeTab === "past" && pastLoaded
			? past.length
			: pastTotal

	// Past reads as one block of rows per archive year; Upcoming is one block.
	const groups = useMemo(() => {
		if (activeTab === "upcoming")
			return [{ year: null, events: visibleEvents }]
		const out: Array<{
			year: string
			events: EventType[]
		}> = []
		for (const event of visibleEvents) {
			const year = eventYear(event)
			const last = out.at(-1)
			if (last?.year === year) last.events.push(event)
			else out.push({ year, events: [event] })
		}
		return out
	}, [activeTab, visibleEvents])

	const ready = !isLoading && !isError
	const remaining = events.length - visibleCount

	// The schedule is time-aware: whatever is on right now, and the next
	// thing coming up, carry the accent. Rows only render in the browser
	// (events load in an effect), so reading the clock here is safe.
	const statusOf = useMemo(() => {
		if (activeTab !== "upcoming") return () => null
		const now = Date.now()
		const next = upcoming.find(
			(event) => Date.parse(event.StartDatetime) > now,
		)
		return (event: EventType): EventStatus =>
			Date.parse(event.StartDatetime) <= now
				? "now"
				: event === next
					? "next"
					: null
	}, [activeTab, upcoming])

	return (
		<PageLayout>
			<PageTitle
				title="Events"
				subtitle="Workshops, talks, hackathons and socials: what's coming up next, and the archive of everything we've run."
				meta={`${__EVENT_STATS__.total} events since ${__EVENT_STATS__.since}`}
			/>

			<section
				aria-label={
					activeTab === "upcoming"
						? "Upcoming events"
						: "Past events"
				}
				className="flex flex-col gap-8 md:gap-10"
			>
				<div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-10 md:border-border md:border-b">
					<EventTabs
						active={activeTab}
						counts={{
							upcoming: ready ? upcoming.length : undefined,
							past: knownPast,
						}}
						onSelect={selectTab}
						className="max-md:border-border max-md:border-b"
					/>
					<EventSearch
						value={pastSearchQuery}
						onChange={setQuery}
						className="md:w-[22rem] md:pb-4"
					/>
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
					<div>
						<p
							className="label pb-3 text-muted-foreground tabular-nums"
							aria-live="polite"
						>
							{activeTab === "upcoming"
								? `${events.length} upcoming ${events.length === 1 ? "event" : "events"} · times in Irish time`
								: query
									? `${events.length} ${events.length === 1 ? "match" : "matches"} for “${query}”`
									: `${events.length} past events, newest first`}
						</p>
						<div className="flex flex-col gap-12 md:gap-16">
							{groups.map((group) => (
								<div key={group.year ?? "upcoming"}>
									{group.year && (
										<YearHead
											year={group.year}
											count={perYear.get(group.year) ?? 0}
										/>
									)}
									<ul className="divide-y divide-border border-border border-y">
										{group.events.map((event) => (
											<EventRow
												key={`${event.EventID}-${event.EventDetailsID}`}
												event={event}
												showYear={activeTab === "upcoming"}
												status={statusOf(event)}
											/>
										))}
									</ul>
								</div>
							))}
						</div>
					</div>
				)}

				{ready && remaining > 0 && (
					<div className="flex flex-col items-center gap-3">
						<LoadMore
							key={`${listKey}:${visibleCount}`}
							label={`Show ${Math.min(EVENTS_PAGE_SIZE, remaining)} more`}
							onLoad={() =>
								setPage({
									key: listKey,
									count: visibleCount + EVENTS_PAGE_SIZE,
								})
							}
						/>
						<span className="label text-muted-foreground tabular-nums">
							{visibleEvents.length} of {events.length}{" "}
							shown
						</span>
					</div>
				)}
			</section>
		</PageLayout>
	)
}

/** An archive year: a wide numeral over its rows, with how many it holds. */
function YearHead({
	year,
	count,
}: {
	year: string
	count: number
}) {
	return (
		<div className="flex items-baseline justify-between gap-4 pb-4">
			<h2 className="heading-2 text-foreground-light tabular-nums">
				{year}
			</h2>
			<span className="label text-muted-foreground tabular-nums">
				{count} {count === 1 ? "event" : "events"}
			</span>
		</div>
	)
}

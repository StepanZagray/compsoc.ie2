import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { LoadNextYear } from "#/components/committee/LoadNextYear"
import { YearFilter } from "#/components/committee/YearFilter"
import { YearGroup } from "#/components/committee/YearGroup"
import { fullYear } from "#/components/committee/year"
import { PageTitle } from "#/components/ui/page-title"
import { PageLayout } from "#/layouts"
import { seo } from "#/lib/seo"
import {
	CommitteeYears,
	DefaultPhoto,
} from "#/services/committee"

export const Route = createFileRoute("/(menu)/committee")({
	component: CommitteePage,
	head: () =>
		seo({
			title: "Committee | CompSoc",
			description:
				"Meet the students who run CompSoc, the University of Galway Computer Society, across the current and recent committee years.",
			path: "/committee",
		}),
})

const ALL_YEARS = null as string | null

/** Years rendered up front in the "All" view; the rest load on scroll. */
const INITIAL_YEARS = 1

function CommitteePage() {
	const [selectedYear, setSelectedYear] = useState<
		string | null
	>(ALL_YEARS)
	const [renderedYears, setRenderedYears] =
		useState(INITIAL_YEARS)

	const years = CommitteeYears.map((year) => year.year)
	const visibleYears =
		selectedYear === null
			? CommitteeYears.slice(0, renderedYears)
			: CommitteeYears.filter(
					(year) => year.year === selectedYear,
				)
	const nextYear =
		selectedYear === null
			? CommitteeYears[renderedYears]
			: undefined

	const showAll = () => {
		if (selectedYear !== ALL_YEARS) {
			setRenderedYears(INITIAL_YEARS)
		}
		setSelectedYear(ALL_YEARS)
	}

	const summary =
		selectedYear === null
			? `${CommitteeYears.length} years`
			: `${visibleYears[0]?.committee?.length ?? 0} members`

	return (
		<PageLayout>
			<PageTitle
				title="Committee"
				command="finger --committee"
				subtitle="The students who run CompSoc: the sitting committee, and the ones who kept the lights on before them."
			/>
			<YearFilter
				years={years}
				selected={selectedYear}
				onSelectAll={showAll}
				onSelect={setSelectedYear}
				summary={summary}
			/>
			{visibleYears.map((year) => (
				<YearGroup
					key={year.year}
					year={year}
					current={year.year === years[0]}
					defaultPhoto={year.default_photo || DefaultPhoto}
				/>
			))}
			{nextYear && (
				<LoadNextYear
					key={nextYear.year}
					year={nextYear.year}
					label={`Committee ${fullYear(nextYear.year)}`}
					onLoad={() =>
						setRenderedYears((count) =>
							Math.max(count, renderedYears + 1),
						)
					}
				/>
			)}
		</PageLayout>
	)
}

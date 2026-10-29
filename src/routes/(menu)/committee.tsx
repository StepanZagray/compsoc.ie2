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

	return (
		<PageLayout>
			<PageTitle
				title="Committee"
				subtitle="The students who run CompSoc: the sitting committee, and the ones who kept the lights on before them."
				meta={`${CommitteeYears.length} committee years listed, ${fullYear(CommitteeYears[CommitteeYears.length - 1].year)} to ${fullYear(CommitteeYears[0].year)}`}
			/>
			<YearFilter
				years={years}
				selected={selectedYear}
				onSelectAll={showAll}
				onSelect={setSelectedYear}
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

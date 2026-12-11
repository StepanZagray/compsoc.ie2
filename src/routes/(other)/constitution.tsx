import { createFileRoute } from "@tanstack/react-router"
import {
	type MouseEvent,
	type ReactNode,
	type RefObject,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react"
import { Column, Workspace } from "#/components/desktop"
import { replaceAddress } from "#/components/desktop/engine"
import { StatusLine, Window } from "#/components/ui/window"
import { seo } from "#/lib/seo"

export const Route = createFileRoute(
	"/(other)/constitution",
)({
	component: RouteComponent,
	head: () =>
		seo({
			title: "Constitution | CompSoc",
			description:
				"The constitution of CompSoc, the Computer Society of University of Galway, as ratified by the University Societies Coordination Group.",
			path: "/constitution",
		}),
})

/**
 * The articles' headings, in order, as `grep '^## '` prints them from the
 * text below (Article 6's full stop included): the contents link each to
 * `#article-<n>`. The headings in the text are the legal wording; these are
 * only their copy, for the contents.
 */
const ARTICLES = [
	"Name of the Society",
	"Alliances/Affiliations with External bodies",
	"Aims of the Society",
	"Membership",
	"The Committee",
	"Standing Orders of the Society.",
	"Annual General Meetings",
	"Extraordinary General Meetings",
	"Election of the Committee",
	"Voting at General Meetings",
	"Resignations from the Committee",
	"Handover Documents",
	"Instigation of Disciplinary Action",
	"Management of Finance",
	"Amendments to the Constitution",
	"Dissolution of the Society",
] as const

/** The one window's id: `/constitution/#text`, and the launcher's jump. */
const WINDOW_ID = "text"

/**
 * The constitution workspace: one window, the whole screen, running one
 * program, a document reader (styles/constitution.css). No prompt: the
 * reader has the whole terminal, as a TUI does. Its text is at a reading
 * measure of 80 cells, its title the page's h1; its sidebar lists the
 * articles, each a link into the text, the one being read marked; its
 * status line on the bottom edge names the file and the article. Narrower,
 * the contents fold up above the text (phones) or sit over it (tablets).
 */
function RouteComponent() {
	return (
		<Workspace label="Constitution">
			<Column width="full">
				<ConstitutionWindow />
			</Column>
		</Workspace>
	)
}

/*
 * The text below is the society's constitution as ratified. Its wording,
 * spelling and clause numbers are a legal text: change markup only, never a
 * word or a number, even an obvious slip (5.6.2.3-5 are printed as 6.6.2.x).
 */
function ConstitutionWindow() {
	const win = useRef<HTMLElement>(null)
	const fold = useRef<HTMLDetailsElement>(null)
	const { current, pick } = useCurrentArticle(win)
	useHomeEnd(win)
	return (
		<Window
			as="section"
			ref={win}
			id={WINDOW_ID}
			title="constitution"
			className="cl-win"
		>
			<Contents current={current} pick={pick} fold={fold} />
			<article
				aria-labelledby="constitution-title"
				className="cl-doc"
			>
				<h1 id="constitution-title" className="cl-title">
					<span aria-hidden className="cl-hash">
						#{" "}
					</span>
					Constitution
				</h1>
				<div className="cl-text">
					<Section heading="article-1">
						<h2 id="article-1">
							<Hash />
							Article 1: Name of the Society
						</h2>
						<p>
							<N>1.1</N> The name of the Society shall be
							Computer Society, NUI Galway, hereinafter
							referred to as &ldquo;the Society&rdquo;.
						</p>
						<p>
							<N>1.2</N> The Society may be commonly known
							as: CompSoc.
						</p>
						<p>
							<N>1.3</N> The Society exists as a constituent
							part of the University and is therefore
							subject to all relevant University and
							University Societies Coordination Group (USCG)
							policies and rules.
						</p>
					</Section>
					<Section heading="article-2">
						<h2 id="article-2">
							<Hash />
							Article 2: Alliances/Affiliations with
							External bodies
						</h2>
						<p>
							<N>2.1</N> The Society is not aligned and/or
							affiliated with any external bodies.
						</p>
						<p>
							<N>2.2</N> The Society is a constituent part
							of the University and where there are
							alliances and affiliations with external
							bodies the Society is subject to the USCG
							Society policy on external affiliation as may
							be updated from time to time.
						</p>
					</Section>
					<Section heading="article-3">
						<h2 id="article-3">
							<Hash />
							Article 3: Aims of the Society
						</h2>
						<p>The aims of the Society shall be:</p>
						<ul className="cl-bullets">
							<li>
								To promote and increase awareness of
								electronic communication and related
								computer systems.
							</li>
							<li>
								To provide a forum to discuss and gain
								experience in computer networking and
								systems.
							</li>
							<li>
								To help educate people in the usage of
								Internet utilities and resources.
							</li>
						</ul>
					</Section>
					<Section heading="article-4">
						<h2 id="article-4">
							<Hash />
							Article 4: Membership
						</h2>
						<p>
							<N>4.1</N> All current students and current
							staff of the University shall be eligible to
							become full members of the Society.
						</p>
						<p>
							<N>4.1.1</N> Students and Staff may be
							prohibited from being a member where they have
							been subject to a USCG or University sanction
							prohibiting them from such.
						</p>
						<p>
							<N>4.2</N> Any eligible person shall become a
							member of the Society upon registering with
							the Society on any Societies&rsquo; Day, or
							using the official societies registration, and
							payment of appropriate fee if applicable.
						</p>
						<p>
							<N>4.2.1</N> Should the Society charge a
							membership fee, full membership shall be
							granted upon payment of said fee. The fee
							shall be determined by the Committee annually,
							subject to the approval of the Societies
							Office. All such monies thus received must be
							lodged in full to the Society&rsquo;s bank
							account.
						</p>
						<p>
							<N>4.2.2</N> Should the Society be affiliated
							with a body that charges a membership fee,
							members are not obliged to join the external
							body and therefore not obliged to pay the
							membership fee.
						</p>
						<p>
							<N>4.3</N> The Society may, subject to
							approval of the USCG, elect any member or
							alumni who they deem to have done great
							service for the Society to be an Honorary Life
							Member (HLM) in perpetuity of the Society.
						</p>
						<p>
							<N>4.3.1</N> An HLM is entitled to entry to
							Society events and speaking rights at regular
							meetings, but is not entitled to a vote at
							regular meetings or Annual General Meeting
							(AGM) / Extraordinary General Meeting (EGM),
							and is also not entitled to stand for a
							committee position or any other privileges
							open to full members.
						</p>
						<p>
							<N>4.3.2</N> If an HLM becomes eligible for
							full membership as per article 4.1 he/she
							shall have the same privileges as a full
							member.
						</p>
					</Section>
					<Section heading="article-5">
						<h2 id="article-5">
							<Hash />
							Article 5: The Committee
						</h2>
						<p>
							<N>5.1</N> A Committee shall conduct the
							business of the Society.
						</p>
						<p>
							<N>5.2</N> All members of the Committee shall
							be required to be full members of the Society.
						</p>
						<p>
							<N>5.3</N> All full members of the Society are
							eligible to be elected to the Committee except
							those explicitly disallowed hereinafter.
						</p>
						<p>
							<N>5.3.1</N> Full members are ineligible to
							stand for election and/or act as a member of
							the Committee where they have been subject to
							a USCG or University sanction prohibiting them
							from doing so.
						</p>
						<p>
							<N>5.4</N> The Committee shall consist of the
							core members specified in Article 5.5,
							additional specified committee members
							specified in Article 5.6.2, and ordinary
							Committee members as specified in article 5.7.
						</p>
						<h3>
							<N>5.5</N> Core Positions
						</h3>
						<p>
							The core positions are Auditor, Vice-Auditor,
							Treasurer, Secretary. The Committee must
							consist of at least these four positions.
						</p>
						<h4>
							<N>5.5.1</N> Auditor
						</h4>
						<p>
							The Auditor shall have overall responsibility
							for the affairs of the Society. The Auditor
							shall chair all meetings of the Society save
							where otherwise provided for in this
							Constitution. The Auditor has ultimate
							responsibility of ensuring that all Society
							requirements are fulfilled.
						</p>
						<p>
							<N>5.5.1.1</N> The Auditor in the cases of all
							votes shall be eligible to vote. In the case
							of a tie, the Auditor may use his/her casting
							vote thereafter to decide the tie, except as
							provided for in Article 9.2. This may or may
							not be in accordance with his/her original
							vote.
						</p>
						<h4>
							<N>5.5.2</N> Vice-Auditor
						</h4>
						<p>
							The Vice Auditor must assist the Auditor in
							the general running of the Society. The
							Vice-Auditor shall assume the duties of the
							Auditor should the Auditor be absent or unable
							to fulfil his/her duties. The Vice-Auditor may
							fulfil any general role as defined by the
							Committee.
						</p>
						<h4>
							<N>5.5.3</N> Treasurer
						</h4>
						<p>
							The Treasurer will manage the financial
							affairs of the Society, in consultation with
							the Auditor &amp; the Committee. The Treasurer
							will maintain the financial records of the
							Society. He/She will prepare and present a
							Treasurer&rsquo;s Report to the Society at the
							AGM. The Treasurer must prepare and present
							the end of year financial report, and all
							accounts as required by the Societies Office,
							in accordance with the deadline stated by the
							Societies Office.
						</p>
						<h4>
							<N>5.5.4</N> Secretary
						</h4>
						<p>
							The Secretary shall keep the non-financial
							records of the Society, and shall submit the
							end of year report. The Secretary is
							responsible for ensuring that all events are
							posted to the Societies Calendar. The
							Secretary shall manage the correspondence of
							the Society. The Secretary is also tasked with
							taking minutes of all Committee meetings,
							general meetings, AGM(s) &amp; EGM(s) during
							his/her term of office. Such minutes should be
							emailed to all committee members following
							each meeting.
						</p>
						<h3>
							<N>5.6</N> Additional Specified Committee
							Members
						</h3>
						<p>
							The Society may create Additional Specified
							Committee Members (ASCMs). ASCMs of the
							Society are listed and described in article
							5.6.2 and it&rsquo;s sub-articles
							respectively. Where the Society wishes to
							create, modify or remove an ASCM, it will be
							done by means of an Amendment to Article 5.6.2
							which shall also create, modify or remove a
							sub-article respectively to effect this
							change.
						</p>
						<p>
							<N>5.6.1</N> In cases hereinafter where it is
							explicitly stated that an ASCM may be
							co-opted, the Society may vote to allow the
							duties and title of an ASCM position may be
							co-opted by the Committee to a member of the
							Committee.
						</p>
						<p>
							<N>5.6.2</N> The following ASCMs will be
							elected/appointed to the Committee; Public
							Relations Officer, Safety Officer, Webmaster,
							Senior System Administrator and System
							Administrator.
						</p>
						<h4>
							<N>5.6.2.1</N> Public Relations Officer (PRO)
						</h4>
						<p>
							The PRO shall be responsible for publicising
							the meetings and events of the Society.
						</p>
						<h4>
							<N>5.6.2.2</N> Safety Officer (SO)
						</h4>
						<p>
							The SO will have responsibility for ensuring
							compliance with Societies&rsquo; Safety
							Procedures and Policies. The Society may,
							decide to co-opt this position as per article
							5.6.1.
						</p>
						<h4>
							<N>6.6.2.3</N> Webmaster
						</h4>
						<p>
							The Webmaster shall be responsible for the
							design, implementation, and maintenance of the
							web site. They shall work in conjunction with
							other members of the committee in order to
							publicise society details via the web. The
							Society may, decide to co-opt this position as
							per article 5.6.1.
						</p>
						<h4>
							<N>6.6.2.4</N> Chief System Administrator
							(CSA)
						</h4>
						<p>
							The Chief System Administrator shall be held
							ultimately responsible for the
							administration,security, and maintenance of
							the society's computer systems. They shall be
							responsible for the notification of the
							committee in regard to any breaches of the
							rules and regulations of the system. <br />
							They are hereby authorised to take any
							administrative action necessary to discharge
							their duties, so long as such actions are
							constitutional. Such actions are open to
							review by the committee. The Society may,
							decide to co-opt this position as per article
							5.6.1.
						</p>
						<h4>
							<N>6.6.2.5</N> System Administrator
						</h4>
						<p>
							The System Administrator(s) shall be held
							ultimately responsible for the administration,
							security, and maintenance of the
							society&rsquo;s computer systems. They are
							hereby authorised to take any administrative
							action necessary to discharge their duties, so
							long as such actions are constitutional. Such
							actions are open to review by the committee.
							The System Administrator(s) will work closely
							with the Senior System Administrator to fairly
							delegate tasks. The Society may, decide to
							co-opt this position as per article 5.6.1.
						</p>
						<h4>
							<N>5.6.2.6</N> Helpdesk
						</h4>
						<p>
							The Helpdesk shall be the first port of call
							for all members using the society's services.
							They shall be held ultimately responsible for
							monitoring/maintaining the ticketing queues
							and writing beneficial tutorials for the
							members on the society wiki. <br />
							Such actions are open to review by the
							committee. The Helpdesk will work closely with
							the Chief System Administrator to fairly
							delegate tasks. The Society may, decide to
							co-opt this position as per article 5.6.1.
						</p>
						<h4>
							<N>5.6.2.7</N> Data Protection Officer (DPO)
						</h4>
						<p>
							<N>5.6.2.7</N> The Data Protection Officer
							shall be held responsible for ensuring that
							the society processes the personal data of its
							members, providers or any other individuals
							(also referred to as data subjects) in
							compliance with the applicable data protection
							rules. <br />
							They shall train the committee on their data
							protection obligations, conduct audits to
							ensure data protection compliance, and serve
							as a point of contact for any data subject for
							any queries regarding data processing. They
							shall work independently within the society
							and report findings/concerns directly to the
							Auditor or Chief System Administrator. They
							shall not co-opt this position if they are
							already a controller of processing activities.
						</p>
						<h3>
							<N>5.7</N> Ordinary Committee Members
						</h3>
						<p>
							Ordinary Committee Members (OCMs) shall be
							elected to a maximum of 4, at an AGM/EGM. They
							shall be full Committee members, and will
							contribute to the quorum and will have a vote
							on the Committee. OCM tasks may be allocated
							as required by the Committee.
						</p>
						<h3>
							<N>5.8</N> Committee Meetings
						</h3>
						<p>
							<N>5.8.1</N> Meetings of the Committee shall
							be held at least 3 during each academic term.
							All members of the Committee shall be entitled
							to attend and vote at such meetings.
						</p>
						<p>
							<N>5.8.2</N> The quorum for a meeting of the
							Committee shall be at least 51% Committee
							members.
						</p>
						<p>
							<N>5.8.3</N> Meetings of the Committee shall
							be convened (called) by the Auditor or by the
							Secretary; at least 3 days&rsquo; notice of a
							Committee meeting shall be given by the
							Auditor or Secretary to the members of the
							Committee.
						</p>
						<p>
							<N>5.8.3.1</N> Should there be a major issue
							with the Society server and networking
							equipment or services, the Senior Server
							Administrator may convene an emergency
							meeting.
						</p>
						<p>
							<N>5.8.4</N> Meetings may also be convened at
							the request of 3 or 50% of the Committee,
							whichever is the larger number, with at least
							the minimum notice period as per 5.8.3, except
							in the case of 5.8.3.1. Failure of the Auditor
							or Secretary to issue this notice within 5
							days of receipt of the request by these
							members in writing shall entitle these members
							to issue said notice to the Committee.
						</p>
						<p>
							<N>5.8.5</N> All Committee members must be
							notified by their chosen email and by other
							means as agreed.
						</p>
						<p>
							<N>5.8.6</N> Committee members that fail to
							attend 3 consecutive Committee meetings,
							without apologies accepted by the Committee,
							shall be deemed to have resigned.
						</p>
						<h3>
							<N>5.9</N> Term of Office of the Committee
						</h3>
						<p>
							The Committee shall hold office for a specific
							one year term to decided and published by USCG
							annually (Currently July 1st &ndash; June 30th
							of the following year).
						</p>
					</Section>
					<Section heading="article-6">
						<h2 id="article-6">
							<Hash />
							Article 6: Standing Orders of the Society.
						</h2>
						<p>
							<N>6.1</N> The Society does not have Standing
							Orders.
						</p>
						<p>
							<N>6.2</N> Should the Society have Standing
							Orders, this Constitution supersedes any and
							all provisions in the Standing Orders and
							takes precedence, if there is conflict.
						</p>
						<p>
							<N>6.3</N> Should the Society have Standing
							Orders, the Committee shall furnish a copy of
							the Standings Orders, and must continue to do
							so for any amendments or new articles, to the
							USCG for approval.
						</p>
						<p>
							<N>6.4</N> Should the Society have Standing
							Orders, the Committee shall make available the
							Standing Orders along with its Constitution on
							its official Society profile, viewable to all.
						</p>
					</Section>
					<Section heading="article-7">
						<h2 id="article-7">
							<Hash />
							Article 7: Annual General Meetings
						</h2>
						<p>
							<N>7.1.1</N> The Annual General Meeting of the
							Society shall take place in the second
							semester of the academic year, at a time to be
							determined by the Committee of the Society.
							The Annual General Meeting must be held before
							the second semester teaching term ends.
						</p>
						<p>
							<N>7.1.2</N> No less than six days&rsquo;
							notice of the Annual General Meeting shall be
							given to the Society&rsquo;s members. The date
							and time of the AGM shall be notified to the
							Society&rsquo;s Members. This is done by, at a
							minimum, uploading the date to the Societies
							Calendar, emailing all members, and by other
							means as agreed.
						</p>
					</Section>
					<Section heading="article-8">
						<h2 id="article-8">
							<Hash />
							Article 8: Extraordinary General Meetings
						</h2>
						<p>
							<N>8.1</N> An Extraordinary General Meeting of
							the Society may be convened to:
						</p>
						<ol className="cl-list">
							<li>
								<N>(i)</N> Hold an election to fill a
								vacancy on the Committee, should one arise.
							</li>
							<li>
								<N>(ii)</N> Consider a proposal to amend
								this Constitution or any other governing
								instrument of the Society;
							</li>
							<li>
								<N>(iii)</N> Address any other circumstance
								not provided for in this Constitution.
							</li>
						</ol>
						<p>
							<N>8.2</N> An Extraordinary General Meeting
							shall be convened:
						</p>
						<ol className="cl-list">
							<li>
								<N>(i)</N> By the Auditor or Secretary
							</li>
							<li>
								<N>(ii)</N> By majority (50% +1) decision of
								the Committee; or
							</li>
							<li>
								<N>(iii)</N> On foot of a submission to the
								Societies Office of a petition signed by not
								less than 75 Members of the Society or 33%
								of the membership, whichever is smaller.
								Only the signatures of Members who are
								eligible to a vote at General Meetings on
								the date of submission of the petition, as
								per Article 10.2, may be counted towards the
								quota of signatures.
							</li>
						</ol>
						<p>
							<N>8.3</N> In the case of a resignation or
							dismissal, or removal as a result of a USCG or
							University sanction, from the Committee of a
							Committee member, the Committee shall have the
							power to co-opt any full member of the Society
							to the Committee until the next general
							meeting (be it an EGM or an AGM), at which a
							new officer will be appointed. This must be
							convened within 4 teaching term weeks from the
							resignation.
						</p>
						<p>
							<N>8.4</N> No less than six days&rsquo; notice
							of the Extraordinary General Meeting shall be
							given to the Society&rsquo;s members. The date
							and time of the EGM shall be notified to the
							Society&rsquo;s Members. This is done by, at a
							minimum, uploading the date to the Societies
							Calendar, emailing all members, and by other
							means as agreed.
						</p>
					</Section>
					<Section heading="article-9">
						<h2 id="article-9">
							<Hash />
							Article 9: Election of the Committee
						</h2>
						<p>
							<N>9.1</N> The Committee of the Society shall
							be elected at the Annual General Meeting,
							except where otherwise provided for in this
							Constitution.
						</p>
						<p>
							<N>9.2</N> The Auditor shall appoint a
							Returning Officer for elections. The Auditor
							may appoint himself/herself as returning
							officer. The Returning Officer may not be a
							candidate in any of the elections. The
							Returning Officer must not vote, bar to cast a
							casting vote in the event of a tie. In the
							event of a tie, the Auditor, where he/she is
							the returning officer, receives a casting
							vote; in the event where the Auditor is not
							the returning officer, he/she receives no
							casting vote.
						</p>
						<p>
							<N>9.3</N> All Members who are eligible to a
							vote at General Meetings on the date of an
							election, as per Article 10.2, shall be
							eligible for election to the Committee, except
							as provided for in Article 5.3.
						</p>
						<p>
							<N>9.4</N> Candidates for each position on the
							Committee of the Society must be proposed and
							seconded by members of the Society at the AGM.
							The candidates may propose themselves.
						</p>
						<p>
							<N>9.5</N> The election of members of the
							Committee shall take place by secret ballot at
							the AGM. This, at the discretion the Returning
							Officer with the agreement of two-thirds of
							the membership attending the AGM, may be
							changed to a show of hands. Should this be
							implemented it is considered to be a change
							confined to that specific AGM/EGM and not be
							deemed a change to the Constitution.
						</p>
					</Section>
					<Section heading="article-10">
						<h2 id="article-10">
							<Hash />
							Article 10: Voting at General Meetings
						</h2>
						<p>
							<N>10.1</N> Voting shall be by show of hands,
							unless otherwise determined in a vote at any
							specific meeting.
						</p>
						<p>
							<N>10.2</N> Full Members of at least 30 days
							standing of the Society shall be entitled to
							vote in motions at General Meetings. The
							Secretary must present the membership list of
							those eligible to vote at the election.
						</p>
						<p>
							<N>10.3</N> Motions and resolutions must be
							passed by a simple majority of those Full
							Members present at the meeting, except where
							otherwise stipulated in this Constitution.
						</p>
					</Section>
					<Section heading="article-11">
						<h2 id="article-11">
							<Hash />
							Article 11: Resignations from the Committee
						</h2>
						<p>
							<N>11.1</N> The resignation of any member of
							the Committee shall be instituted by a letter
							of resignation to the Secretary of the
							Society.
						</p>
						<p>
							<N>11.1.1</N> In the case of the resignation
							of the Secretary, resignation may be
							instituted by a letter of resignation to the
							Auditor.
						</p>
						<p>
							<N>11.2</N> In the case of resignation during
							term time, the resigning Committee member must
							handover all Society property, passwords and
							handover documents to the committee as per
							Article 12.1 and, where practical, assist with
							the induction of his/her replacement.
						</p>
					</Section>
					<Section heading="article-12">
						<h2 id="article-12">
							<Hash />
							Article 12: Handover Documents
						</h2>
						<p>
							<N>12.1</N> Each outgoing officer of the
							Committee must present Handover Documents at
							the end of his/her term detailing the specific
							roles and responsibilities of their office,
							and the person(s) with whom he/she conducted
							the business of the Society, in order to
							assist the incoming officer with his/her
							development of the Society.
						</p>
					</Section>
					<Section heading="article-13">
						<h2 id="article-13">
							<Hash />
							Article 13: Instigation of Disciplinary Action
						</h2>
						<p>
							<N>13.1</N> The Committee and all members of
							the Society shall comply with the
							disciplinary, grievance, bullying and
							harassment procedures, and all other
							procedures of the University and the USCG, as
							may be added to or amended from time to time,
							with reference to the Societies Complaints
							Procedure.
						</p>
						<p>
							<N>13.1.1</N> Committee members that bring the
							Society into disrepute may be removed by the
							Committee, with reference to the Societies
							Complaints Procedure. This decision is subject
							to approval from the USCG before taking
							effect.
						</p>
						<p>
							<N>13.1.2</N> Society members that bring the
							Society into disrepute may be removed from the
							membership list by a vote of the Committee,
							with reference to the Societies Complaints
							Procedure. This decision is subject to
							approval from USCG before taking effect.
						</p>
						<p>
							The following constitute some examples of
							breaches of discipline (but breaches are not
							limited to the following):
						</p>
						<ol className="cl-list">
							<li>
								<N>(i)</N> Serious or persistent breach of
								Health and Safety.
							</li>
							<li>
								<N>(ii)</N> Bringing the name of the Society
								into disrepute.
							</li>
							<li>
								<N>(iii)</N> Acting against the aims and/or
								objectives of the Society.
							</li>
							<li>
								<N>(iv)</N> Misappropriation of any funding
								relating to the Society.
							</li>
							<li>
								<N>(v)</N> Discrimination or Harassment.
							</li>
							<li>
								<N>(vi)</N> Gross misconduct as interpreted
								by USCG.
							</li>
							<li>
								<N>(vii)</N> Breaches of any USCG or
								University policies or procedures.
							</li>
						</ol>
					</Section>
					<Section heading="article-14">
						<h2 id="article-14">
							<Hash />
							Article 14: Management of Finance
						</h2>
						<p>
							<N>14.1</N> The finances of the Society shall
							be managed by the Auditor and Treasurer of the
							Society.
						</p>
						<p>
							<N>14.1.1</N> This Constitution also provides
							for the possibility of an Assistant Treasurer
							if the Society feels it is necessary.
						</p>
						<p>
							<N>14.2</N> It is the responsibility of the
							Treasurer to ensure that all monies received
							from the University and sponsors are receipted
							through the Societies Office.
						</p>
						<p>
							<N>14.3</N> No Society Member may use their
							membership for personal financial gain.
							Failure to adhere to this article shall result
							in NUI Galway disciplinary action.
						</p>
					</Section>
					<Section heading="article-15">
						<h2 id="article-15">
							<Hash />
							Article 15: Amendments to the Constitution
						</h2>
						<p>
							<N>15.1</N> Amendments to this Constitution
							may be passed at an Annual General Meeting or
							an Extraordinary General Meeting of the
							Society.
						</p>
						<p>
							<N>15.1.1</N> The change to the Constitution
							must be proposed and seconded and put to the
							vote of the members. A proposed amendment is
							deemed to be passed by a two-thirds majority
							of full members present at the AGM/EGM.
						</p>
						<p>
							<N>15.2</N> Such amendments to this
							Constitution shall require the formal
							ratification of the University Societies
							Coordination Group before taking effect.
						</p>
						<p>
							<N>15.3</N> The Society must upload their
							current ratified Constitution to its official
							Society profile.
						</p>
					</Section>
					<Section heading="article-16">
						<h2 id="article-16">
							<Hash />
							Article 16: Dissolution of the Society
						</h2>
						<p>
							<N>16.1</N> The Society may be dissolved by a
							two-thirds majority vote of its membership
							present at an AGM or EGM.
						</p>
						<p>
							<N>16.2</N> The Society may fall into abeyance
							or be dissolved by decision of the USCG. The
							following constitute a non-exhaustive list of
							grounds for abeyance or dissolution.
						</p>
						<ol className="cl-list">
							<li>
								<N>(i)</N> Failure to submit a
								Treasurer&rsquo;s Report, submit receipts
								for all University grants and provide
								information for all transactions at the end
								of the Societies year.
							</li>
							<li>
								<N>(ii)</N> Failure to submit a
								Secretary&rsquo;s Report at the end of
								Societies year.
							</li>
							<li>
								<N>(iii)</N> Failure to have a table at
								Societies Day the following September.
							</li>
							<li>
								<N>(iv)</N> Failure to elect four core
								committee members by Society Training
								Weekend.
							</li>
							<li>
								<N>(v)</N> Failure of at least 2 committee
								members to attend Society Training without
								prior acceptance of apologies to the USCG.
							</li>
						</ol>
						<p>
							<N>16.3</N> The Society shall fall into
							abeyance if general activity ceases.
						</p>
						<p>
							<N>16.4</N> If the Society remains in abeyance
							for two consecutive years it will be deemed to
							be dissolved.
						</p>
						<p>
							<N>16.5</N> On dissolution of the Society, all
							the Societies assets, including intellectual
							property and virtual rights, shall become the
							property of the University.
						</p>
					</Section>
				</div>
				{/*
				 * Where less stops: its (END), in reverse video. Where the
				 * panes stack, the contents are up at the top of the window,
				 * so a link goes back to them (and unfolds them on a phone),
				 * every time it's used. Side by side they are always there.
				 */}
				<p id="constitution-end" className="cl-end">
					<span aria-hidden className="cl-end-mark">
						(END)
					</span>
					<a
						href="#contents"
						onClickCapture={() => {
							// Before the desktop measures where to scroll to.
							if (fold.current) fold.current.open = true
						}}
						className="cl-back link"
					>
						back to contents
					</a>
				</p>
			</article>
			<StatusLine
				left={<b>constitution.md</b>}
				right={`Article ${current + 1}/${ARTICLES.length}`}
			/>
		</Window>
	)
}

/** One article: its `h2` carries the id the contents link to. */
function Section({
	heading,
	children,
}: {
	heading: string
	children: ReactNode
}) {
	return (
		<section aria-labelledby={heading} data-article>
			{children}
		</section>
	)
}

/** The markdown hashes of an article heading. Not part of the text. */
function Hash() {
	return (
		<span aria-hidden className="cl-hash">
			##{" "}
		</span>
	)
}

/** A clause number, hung in the margin so every clause's text lines up. */
function N({ children }: { children: ReactNode }) {
	return <span className="cl-n">{children}</span>
}

/**
 * The article being read, for the contents: the last one whose heading has
 * passed 30% of the way down the window, and at the end of the text the last
 * one, however short. A picked article (a link in the contents, or the
 * #article-n the page was opened at) stays marked while its heading is in
 * the window, so the one you chose is the one marked even where the text
 * can't scroll it to the top. The headings' places are measured once (and
 * again when the text reflows); a scroll only compares numbers, once a frame.
 */
function useCurrentArticle(
	win: RefObject<HTMLElement | null>,
) {
	const [current, setCurrent] = useState(0)
	const pinned = useRef<number | null>(null)
	const recompute = useRef<() => void>(() => {})

	useEffect(() => {
		const el = win.current
		if (!el) return
		const headings = Array.from(
			el.querySelectorAll<HTMLElement>(
				"[data-article] > h2",
			),
		)
		let tops: number[] = []
		const measure = () => {
			tops = headings.map((heading) => topIn(heading, el))
		}
		const update = () => {
			const top = el.scrollTop
			const height = el.clientHeight
			const pin = pinned.current
			const line = top + height * 0.3
			if (pin !== null) {
				// Held while its heading is on screen (a short last article
				// never reaches the top) or the text being read is its own.
				const start = tops[pin] ?? 0
				const end = tops[pin + 1] ?? el.scrollHeight
				if (
					(start >= top - 1 && start < top + height - 32) ||
					(line >= start && line < end)
				) {
					setCurrent(pin)
					return
				}
				pinned.current = null
				// Read on past it: the address stops naming it (the bare
				// path is the window). Clearing a hash never moves the text.
				if (location.hash === `#article-${pin + 1}`) {
					const url = new URL(location.href)
					url.hash = ""
					replaceAddress(url)
				}
			}
			if (top + height >= el.scrollHeight - 2) {
				setCurrent(headings.length - 1)
				return
			}
			let at = 0
			tops.forEach((y, i) => {
				if (y <= line) at = i
			})
			setCurrent(at)
		}
		recompute.current = update

		let frame = 0
		const onScroll = () => {
			if (frame) return
			frame = requestAnimationFrame(() => {
				frame = 0
				update()
			})
		}
		const fromHash = () => {
			const match = /^#article-(\d+)$/.exec(location.hash)
			const n = match ? Number(match[1]) - 1 : -1
			if (n >= 0 && n < headings.length) {
				pinned.current = n
				setCurrent(n)
			}
		}
		const reflow = new ResizeObserver(() => {
			measure()
			update()
		})
		const doc = el.querySelector(".cl-text")
		if (doc) reflow.observe(doc)
		measure()
		fromHash()
		update()
		el.addEventListener("scroll", onScroll, {
			passive: true,
		})
		window.addEventListener("hashchange", fromHash)
		return () => {
			cancelAnimationFrame(frame)
			reflow.disconnect()
			el.removeEventListener("scroll", onScroll)
			window.removeEventListener("hashchange", fromHash)
		}
	}, [win])

	/** Mark an article at once (or, with null, let the scroll decide). */
	const pick = useCallback((n: number | null) => {
		pinned.current = n
		if (n === null) recompute.current()
		else setCurrent(n)
	}, [])

	return { current, pick }
}

/**
 * Where an element sits in its window's scrolled text, from layout alone (a
 * window popping in is scaled, and getBoundingClientRect would count that).
 */
function topIn(el: HTMLElement, win: HTMLElement) {
	let y = 0
	let node: HTMLElement | null = el
	while (node && node !== win) {
		y += node.offsetTop
		node = node.offsetParent as HTMLElement | null
	}
	return y
}

/**
 * Home and End: the top and the end of the text, as in a pager. The desktop
 * gives these keys to the first and last window, and this workspace has one,
 * so they would do nothing; taken first (capture), they scroll the text.
 */
function useHomeEnd(win: RefObject<HTMLElement | null>) {
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			const el = win.current
			if (
				!el ||
				(event.key !== "Home" && event.key !== "End") ||
				event.defaultPrevented ||
				event.ctrlKey ||
				event.altKey ||
				event.metaKey ||
				event.shiftKey
			) {
				return
			}
			const target = event.target as HTMLElement
			if (
				target.isContentEditable ||
				target.closest("input, textarea, select, [popover]")
			) {
				return
			}
			event.preventDefault()
			el.scrollTo({
				top: event.key === "Home" ? 0 : el.scrollHeight,
			})
		}
		window.addEventListener("keydown", onKeyDown, {
			capture: true,
		})
		return () =>
			window.removeEventListener("keydown", onKeyDown, {
				capture: true,
			})
	}, [win])
}

/**
 * The contents: the reader's sidebar, the document's articles, each a link
 * to its own. Side by side with the text it stays put
 * while the text scrolls (and scrolls itself on a short screen, keeping the
 * marked line in view); stacked, it sits over the text, folded away on a
 * phone. The article being read is marked the way focus is: colour and
 * weight, over 300ms.
 */
function Contents({
	current,
	pick,
	fold,
}: {
	current: number
	pick: (n: number | null) => void
	/** The folded list (phones), which "back to contents" opens. */
	fold: RefObject<HTMLDetailsElement | null>
}) {
	const pane = useRef<HTMLDivElement>(null)

	useEffect(() => {
		const rail = pane.current
		if (!rail || rail.scrollHeight <= rail.clientHeight)
			return
		const entry = rail.querySelector<HTMLElement>(
			`[data-n="${current}"]`,
		)
		if (!entry) return
		const top = entry.offsetTop - rail.offsetTop
		const bottom = top + entry.offsetHeight
		const margin = 16
		if (top - margin < rail.scrollTop) {
			rail.scrollTop = top - margin
		} else if (
			bottom + margin >
			rail.scrollTop + rail.clientHeight
		) {
			rail.scrollTop = bottom + margin - rail.clientHeight
		}
	}, [current])

	// Opened at #contents on a phone: the list is unfolded.
	useEffect(() => {
		if (location.hash === "#contents" && fold.current) {
			fold.current.open = true
		}
	}, [fold])

	// The jump is made here, whole: the window scrolls to the article, the
	// address names it, and its heading takes the keyboard's focus, so
	// reading, Tab and a screen reader carry on from there.
	const follow = (
		event: MouseEvent<HTMLAnchorElement>,
		i: number,
	) => {
		if (
			event.button !== 0 ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		) {
			return
		}
		const heading = document.getElementById(
			`article-${i + 1}`,
		)
		const scroller = heading?.closest<HTMLElement>(
			"[data-strip-window]",
		)
		if (!heading || !scroller) return
		event.preventDefault()
		pick(i)
		const margin =
			Number.parseFloat(
				getComputedStyle(heading).scrollMarginTop,
			) || 0
		const top =
			heading.getBoundingClientRect().top -
			scroller.getBoundingClientRect().top +
			scroller.scrollTop -
			margin
		scroller.scrollTo({ top: Math.max(0, top) })
		// Printed by the shell in another page's terminal, the address
		// stays that page's.
		if (!heading.closest(".term-log")) {
			const url = new URL(location.href)
			url.hash = `article-${i + 1}`
			replaceAddress(url)
		}
		heading.tabIndex = -1
		heading.focus({ preventScroll: true })
	}

	const list = (where: "wide" | "narrow") => (
		<ol className="toc" data-toc={where}>
			{ARTICLES.map((title, i) => (
				<li key={title}>
					<a
						href={`#article-${i + 1}`}
						data-n={where === "wide" ? i : undefined}
						aria-current={
							current === i ? "location" : undefined
						}
						onClickCapture={() => {
							// Folded away before the desktop measures where
							// the article is.
							if (where === "narrow" && fold.current) {
								fold.current.open = false
							}
						}}
						onClick={(event) => follow(event, i)}
					>
						<span className="toc-n">
							<span className="sr-only">Article </span>
							{i + 1}
						</span>
						<span className="toc-title">{title}</span>
					</a>
				</li>
			))}
		</ol>
	)

	return (
		<nav
			id="contents"
			aria-label="Contents"
			className="cl-rail"
		>
			<details ref={fold} className="cl-fold">
				<summary className="toc-summary">
					<span className="cl-pane-title">Contents</span>
					<span aria-hidden className="cl-fold-sign">
						<span className="cl-fold-plus">+</span>
						<span className="cl-fold-minus">−</span>
					</span>
				</summary>
				{list("narrow")}
			</details>
			<div ref={pane} className="cl-pane">
				<p aria-hidden className="cl-pane-title">
					Contents
				</p>
				{list("wide")}
			</div>
		</nav>
	)
}

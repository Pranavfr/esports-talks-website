'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, HelpCircle, Lightbulb, ListChecks } from 'lucide-react'

interface PageGuide {
  title: string
  summary: string
  overview: string
  steps: string[]
  tips: string[]
}

const PAGE_GUIDES: { match: (path: string) => boolean; guide: PageGuide }[] = [
  {
    match: (p) => p === '/',
    guide: {
      title: 'CMS Dashboard',
      summary: 'Monitor live content counts, jump to any tool, and check approval status.',
      overview:
        'Your home control center across Games, Organizations, Players, Tournaments, Creators, and Articles.',
      steps: [
        'Use the left sidebar or global search bar (Ctrl+K) at the top to jump straight to any player, organization, game, or tournament.',
        'Click "+ Add" cards or open Organizations / Players / Tournaments to begin feeding data.',
        'If you made updates intended for the public website, click the Refresh button in the top-right bar to flush the frontend cache.',
      ],
      tips: [
        'Editors in Approval Mode have submissions routed to the Review Queue until approved by a Lead or Reviewer.',
        'Always copy/verify proof URLs (Liquipedia, Instagram, YouTube, official tournament announcements) before entering roster moves or career stats.',
      ],
    },
  },
  {
    match: (p) => p.startsWith('/orgs/'),
    guide: {
      title: 'Organization Detail & Roster Manager',
      summary: 'Edit org info, customize slug/founders/sponsors, link game divisions, and assign players or creators.',
      overview:
        'Everything for one organization lives here: profile dossier, competing game divisions, active rosters, and signed creators.',
      steps: [
        'Click "Edit Org Details" to update Name, URL Slug (e.g. s8ul-esports), Short Tag, Founders, CEO, Headquarters, Sponsors, Logo/Banner, and Socials.',
        'Click "+ Add Game Division" to add each esports title this organization competes in (e.g. BGMI, Valorant, CODM).',
        'Inside any Game Division card, click "+ Add / Sign Player" to pick an existing player or create a new one right onto that roster.',
        'Use "+ Link Creator" to attach signed content creators and streamers under the organization.',
      ],
      tips: [
        'If a player leaves or joins from another team, provide an announcement Proof URL so it is logged cleanly in Rostermania.',
        'Changing the URL Slug automatically moves both the CMS link (/orgs/your-slug) and public page URL.',
      ],
    },
  },
  {
    match: (p) => p === '/orgs',
    guide: {
      title: 'Organizations Directory',
      summary: 'Create esports organizations, bulk import from CSV/Sheets, or open any org to manage its game rosters.',
      overview:
        'Central registry of all esports organizations across games, including aliases, founders, CEO, sponsors, and verification lock status.',
      steps: [
        'Click "+ Add Organization" to register a new org (Name, Short Tag, optional URL Slug, Founders, CEO, Headquarters, Logo, Banner, Socials).',
        'Click "Bulk Import" to paste rows from Google Sheets or upload a .CSV file (supports pipe-separated founders, sponsors, and aliases).',
        'Click "Manage Rosters →" (or the org card) to open the organization workspace and add game divisions and players.',
      ],
      tips: [
        'Watch the duplicate-warning banner when typing a name or tag so you do not create duplicate orgs.',
        'Super Admins / Reviewers can toggle the Lock icon on cards to protect verified orgs from unapproved edits.',
      ],
    },
  },
  {
    match: (p) => p.startsWith('/players/'),
    guide: {
      title: 'Player Profile & Career Lab',
      summary: 'Update player bio, execute org transfers with proof, edit team tenure history, and manage career finishes.',
      overview:
        'Full player wiki card: IGN, real name, active team/org, past organization tenures, and tournament-by-tournament or verified baseline stats.',
      steps: [
        'Use "Edit Player Profile" to update IGN, Real Name, Game, Role, Country, Photo, Bio, or Social links.',
        'Use "Execute Roster Move" whenever a player transfers orgs, goes to Bench, Loan, or Free Agency — always attach a Proof URL.',
        'Scroll to "Team & Org History" to manually log past teams (with join/leave dates) for career completeness.',
        'Use "Tournament Stats & Baseline" to add individual tournament kill records or set verified baseline lifetime finishes with source proof.',
      ],
      tips: [
        'Total career finishes automatically add verified baseline finishes + logged tournament finishes.',
        'Switching orgs here automatically closes the previous tenure and records a new entry in Rostermania.',
      ],
    },
  },
  {
    match: (p) => p === '/players',
    guide: {
      title: 'Players Directory',
      summary: 'Search players by game or org, add new players, bulk import rosters via CSV, or open Career Lab.',
      overview:
        'Browse all active, benched, free agent, and retired players along with their organization badges and total finishes.',
      steps: [
        'Filter by Game using the dropdown or search by Player IGN, Real Name, or Organization.',
        'Click "+ Add Player" to create a player under a specific Game and Organization (leave Organization on Free Agent if unsigned).',
        'If entering baseline lifetime finishes while adding a player, always fill in the Stats Source Note or Proof URL.',
        'Use "Bulk Import" to paste/upload a CSV list of multiple players at once.',
      ],
      tips: [
        'Each player card displays their Org Logo & Tag pill on the right — click it to jump straight to that Organization.',
        'If a player changes teams, click "Open Career Lab →" instead of overwriting past records.',
      ],
    },
  },
  {
    match: (p) => p.startsWith('/tournaments/'),
    guide: {
      title: 'Tournament Mass Desk & Match Scorer',
      summary: 'Add participating teams, bulk-enter team placements & player kills, or score individual matches live.',
      overview:
        'Rapid scoring workstation built around the tournament’s game engine (Battle Royale, 5v5 Bracket, MOBA, 1v1, Racing, or Custom Points).',
      steps: [
        'First, add competing teams using "+ Bulk Add Teams / Orgs" — rosters for those teams load automatically below.',
        'In the Mass Placement & Kills Desk, enter each team’s Final Placement, Seed Type, Prize Won, Circuit Points, and per-player Matches/Kills/Assists/MVPs, then click "Save All Changes".',
        'Switch to the "Live Match Scorer" tab to create stages (Qualifiers, Semis, Grand Finals) and score game-by-game matches, then click "Recalculate Standings & Player Career Stats".',
        'When the tournament finishes and numbers are verified, lock results with the Verification toggle.',
      ],
      tips: [
        'If an org’s team shows "0 players", click its Organization link to assign players to that game division, or add a stand-in right in the desk.',
        'Recalculating automatically updates player lifetime career finishes across the entire site.',
      ],
    },
  },
  {
    match: (p) => p === '/tournaments',
    guide: {
      title: 'Tournaments Directory',
      summary: 'Create Past, Live, or Upcoming tournaments, filter by status, or open Mass Desk.',
      overview:
        'Manage esports tournaments across every game and tier (S-Tier through C-Tier) with organizer info, prize pools, dates, and status.',
      steps: [
        'Click "+ Create Tournament" to set Game, Tier, Name, Short Name, Status (Upcoming / Live / Completed), Prize Pool, Organizer, Venue, and Official/Liquipedia Source URL.',
        'Filter tournaments cleanly using the All Statuses / Live / Upcoming / Completed tabs.',
        'Click "Mass Desk →" on any tournament card to add teams, update final placements/kills, or score live matches.',
      ],
      tips: [
        'Always link a tournament to the exact Game and Tier — scoring formulas and circuit rules depend on the Game engine.',
        'Use Completed status for past tournaments so they roll straight into historical career achievements.',
      ],
    },
  },
  {
    match: (p) => p === '/creators',
    guide: {
      title: 'Content Creators & Streamers',
      summary: 'Manage streamers, casters, analysts, and coaches (signed to an org or independent).',
      overview:
        'Directory of gaming creators, streamers, and talent. Creators can belong to an Organization or stay independent.',
      steps: [
        'Click "+ Add Creator" to enter Name, Real Name, Category (Streamer, Content Creator, Caster, Analyst, Coach), Nationality, Photo, and Social channels.',
        'Use "Bulk Import" to paste/upload a CSV/Sheets list of multiple creators with their org, game, channel URLs, and bio.',
        'Select an Organization if they are signed, or choose "Independent (No Org)".',
        'Pick a Primary Game if they specialize in one title, or leave "All / IRL" for variety creators.',
      ],
      tips: [
        'Add YouTube, Instagram, Twitch, Kick, and Loco handles under Social Links so creator cards link cleanly on the main site.',
      ],
    },
  },
  {
    match: (p) => p === '/transfers',
    guide: {
      title: 'Rostermania (Transfers & Moves)',
      summary: 'Execute player signings, org switches, loans, bench moves, or releases with mandatory proof.',
      overview:
        'Central transfer ticker tracking every player move across organizations with credibility levels and source proof.',
      steps: [
        'Click "+ Execute Roster Move" to open the transfer dialog.',
        'Search and pick the Player, choose the Move Type (Joined, Left, Loaned, Benched, Trial, Retired) and target Organization (or Free Agency).',
        'Set Credibility (Official Announcement / Leak / Rumor), attach a Proof URL (tweet/post/article), and add an optional summary note.',
        'Leave "Post to Rostermania Feed" checked to publish directly to the public transfers ticker.',
      ],
      tips: [
        'Executing an official transfer automatically updates the player’s current organization and preserves their tenure history.',
      ],
    },
  },
  {
    match: (p) => p === '/rankings',
    guide: {
      title: 'Rankings & Live Streams',
      summary: 'Publish game Power Rankings snapshots and manage live tournament watch embeds.',
      overview:
        'Control official Power Rankings tables per game and configure YouTube/Twitch/Kick live streams featured on the public Live page.',
      steps: [
        'In Rankings, select a Game and Period label, add ranked teams with points & rank delta, and click Save Snapshot.',
        'In Live Streams, paste the stream title, platform, video/channel URL, game tag, and toggle Active/Live to surface it on /live.',
      ],
      tips: [
        'Use the top-right Refresh button after publishing a new Rankings Snapshot so the public rankings page updates immediately.',
      ],
    },
  },
  {
    match: (p) => p === '/news',
    guide: {
      title: 'Newsroom & Articles',
      summary: 'Write, edit, preview, and publish esports articles, patch notes, and roster breakdowns.',
      overview:
        'Markdown-backed editorial publishing system with cover images, tags, Editor’s Pick highlights, and draft/review workflow.',
      steps: [
        'Click "+ New Article" or select an existing story to edit Title, Slug, Excerpt, Category, Game, Cover Image, Tags, and Markdown Content.',
        'Editors with direct publish permission can set Status to "Published"; Contributors submit to "In Review" for Lead Editor approval.',
        'Toggle "Editor’s Pick" to feature top stories prominently on the homepage.',
      ],
      tips: [
        'Always upload cover images via Media Library / Image Picker so images serve fast via Cloudflare R2.',
      ],
    },
  },
  {
    match: (p) => p === '/media',
    guide: {
      title: 'Media Library (Cloudflare R2)',
      summary: 'Upload player portraits, team logos, banners, and article covers once and reuse anywhere.',
      overview:
        'Zero-egress media storage hosted on Cloudflare R2. Uploaded assets can be picked directly inside any Org, Player, Game, or Article form.',
      steps: [
        'Choose an asset folder (teams, players, banners, news, games) and drop or select images to upload.',
        'Copy any image URL cleanly or use "Pick from Library" directly inside entity editors.',
      ],
      tips: [
        'Prefer square PNG/WEBP with transparent background for team/game logos, and 16:9 images for banners and article covers.',
      ],
    },
  },
  {
    match: (p) => p.startsWith('/codex'),
    guide: {
      title: 'Centralized Game Codex & Encyclopedia',
      summary: 'Manage Liquipedia-style game items across every game: weapons, ammo, vehicles, throwables, attachments, agents, heroes, items & maps.',
      overview:
        'Schema-driven encyclopedia supporting every esports title from one workspace. Each game defines custom Categories (Weapons, Vehicles, Throwables, Agents, Items, etc.) and each Category defines its own custom spec fields.',
      steps: [
        'Select any Game at the top (BGMI, VALORANT, CODM, Free Fire, PUBGM, or any newly added game).',
        'For a new game, click "Apply Template Pack" to auto-create Liquipedia-grade categories & fields in 1 click, or click "+ New Category" to build your own custom schema.',
        'Click "+ Add <Item>" to add guns, vehicles, grenades, smokes, agents, or items — fill dynamic specs, ammo/attachment requirements, multi-level/damage tables, and source URLs.',
        'Use "Bulk Import" to paste CSV or JSON rows for fast mass data entry, or toggle "Spec Table" view to audit stats side-by-side.',
      ],
      tips: [
        'Need a new stat column on Weapons or Vehicles? Click "Edit Schema" on that category to add text, number, dropdown, boolean, or tag fields anytime.',
        'Use the "Duplicate" icon on any item card to quickly clone an existing gun or vehicle and tweak only the differing stats.',
      ],
    },
  },
  {
    match: (p) => p === '/games',
    guide: {
      title: 'Games, Scoring Engines & Tournament Tiers',
      summary: 'Configure supported esports titles, match format engines, role schemas, and tournament tier templates.',
      overview:
        'Master schema configuration: every player, team, and tournament links back to a Game and Tournament Tier defined here.',
      steps: [
        'Click "+ Add Game" to register a title with Name, Short Name, Slug, Format Engine (Battle Royale, 5v5 Bracket, MOBA, 1v1, Racing, or Custom Points), Roles List, and Accent Color.',
        'Below Games, manage Tournament Tiers (S-Tier, A-Tier, B-Tier, C-Tier) with placement weights and point multipliers.',
      ],
      tips: [
        'Adding role names accurately (e.g. Duelist, Controller, Initiator, Sentinel for Valorant) populates every dropdown on Players and Team Rosters.',
      ],
    },
  },
  {
    match: (p) => p === '/reviews',
    guide: {
      title: 'Review & Approval Queue',
      summary: 'Inspect pending edits submitted by Contributors or scoped editors and Approve or Reject them.',
      overview:
        'Quality gate protecting verified database records and ensuring contributors attach valid proof before changes go live.',
      steps: [
        'Check Pending Submissions to review the submitted payload, actor email, target game, and Proof/Source URL.',
        'Verify the source link, add an optional review note, and click Approve (executes the write immediately) or Reject.',
      ],
      tips: [
        'Game Reviewers only see items belonging to their assigned games unless granted All Games access.',
      ],
    },
  },
  {
    match: (p) => p === '/applications',
    guide: {
      title: 'Contributor Applications Inbox',
      summary: 'Review public contributor applications and provision CMS User IDs & passwords in one click.',
      overview:
        'Anyone applying on /contribute lands here with their requested access, target games, orgs, background summary, and sample proof links.',
      steps: [
        'Inspect Pending applications to check which sections (Orgs, Players, Tournaments, Rostermania, News) and Games the applicant wants to handle.',
        'Click Shortlist to bookmark promising candidates or Decline with a review note.',
        'Click "Approve & Create Login", pick their exact CMS Role, Game Scope, Approval Mode, and generate/set a password, then copy and send their login card.',
      ],
      tips: [
        'Start most new community contributors on "Verified Contributor" (Review Queue Mode) so their edits require Reviewer sign-off before going live.',
      ],
    },
  },
  {
    match: (p) => p === '/team',
    guide: {
      title: 'Team Members & Access Roles',
      summary: 'Create staff accounts, set passwords, assign Liquipedia-grade roles, and scope game permissions.',
      overview:
        'Role-Based Access Control manager for Super Admins and Coordinators.',
      steps: [
        'Click "+ Add Member" to set Email, Display Name, Login Password, Role (e.g. Game Editor, Tournament & Stats Lead, Rostermania Editor, Game Reviewer, Contributor), and Game Scope.',
        'Grant "All Games" or pick specific games the member can edit, and optionally force Approval Mode if their edits should pass Review Queue first.',
        'Use Custom Grants / Revocations carefully for fine-grained permission overrides.',
      ],
      tips: [
        'Only Super Admins can grant elevated permissions or promote Leads. Remember to share login passwords securely with new members.',
      ],
    },
  },
  {
    match: (p) => p === '/site',
    guide: {
      title: 'Site Settings & Home Sections',
      summary: 'Configure global site branding, header/footer navigation links, and homepage section order.',
      overview:
        'Controls site-wide configuration, announcement banners, navigation bar items, and modular homepage blocks.',
      steps: [
        'Update site title, tagline, SEO defaults, or hero copy under Site Settings.',
        'Add, reorder, or toggle Navigation items for the public navbar.',
        'Reorder or enable/disable Homepage sections, then click Save and Push to Frontend.',
      ],
      tips: [
        'Always check "View site" in the top bar after editing navigation or homepage sections.',
      ],
    },
  },
  {
    match: (p) => p === '/pages',
    guide: {
      title: 'Dynamic Pages Builder',
      summary: 'Create custom landing, FAQ, policy, or tournament rules pages under /p/[slug].',
      overview:
        'Manage standalone content pages written in Markdown that automatically publish at /p/<slug> on the main website.',
      steps: [
        'Click "+ Create Page", choose a URL slug (e.g. about, privacy-policy, bgis-rules), write Markdown content, and toggle Published.',
        'Link any created page directly inside Site Navigation from Site & Home.',
      ],
      tips: [
        'Keep slugs lowercase with hyphens and no spaces.',
      ],
    },
  },
  {
    match: (p) => p === '/audit',
    guide: {
      title: 'Audit Logs & Activity Trail',
      summary: 'Inspect every database write, roster move, approval, deletion, and setting change with timestamps.',
      overview:
        'Immutable history showing who created, edited, locked, archived, or deleted any record across the CMS.',
      steps: [
        'Filter by entity type, action, or editor email to trace when a player transfer, org edit, or tournament score was updated.',
        'Inspect before/after JSON snapshots to verify exact changes if an editor reports a mistake.',
      ],
      tips: [
        'Super Admins can combine Audit Logs with the "Archived" restore bin on Orgs, Players, and Tournaments to undo accidental archives.',
      ],
    },
  },
  {
    match: (p) => p === '/roster',
    guide: {
      title: 'Roster Lookup',
      summary: 'Browse active team lineups across games and organizations.',
      overview:
        'Quick cross-game overview of teams and assigned roster members.',
      steps: [
        'Open Organizations -> Manage Rosters or Players Directory to make edits to lineups.',
      ],
      tips: [
        'Keep players linked to both a Game and an Organization so Tournament Mass Desk loads their rosters automatically.',
        'Use the "How-to Guide" inside any page anytime you are unsure about required fields or approval workflows.',
      ],
    },
  },
  {
    match: (p) => p === '/activity',
    guide: {
      title: 'My Activity & Returned Tasks',
      summary: 'Inspect your detailed edit logs, approval submissions, and revise/resubmit tasks returned by reviewers.',
      overview:
        'Every CMS action you perform is recorded here. Approval-mode users can inspect reviewer notes on returned submissions, edit fields or proof URLs, and resubmit without re-entering everything from scratch.',
      steps: [
        'Open the Returned / Needs Attention tab whenever a reviewer sends an item back with feedback.',
        'Click "Edit & Resubmit" to update fields or attach the missing Source/Proof URL, then send it right back to the Review Queue.',
        'Use Detailed Activity Logs to inspect before/after diffs for every edit, transfer, or submission you have performed.',
      ],
      tips: [
        'Returned task counts automatically appear beside My Activity in the sidebar and inside the header notification bell.',
      ],
    },
  },
  {
    match: (p) => p === '/alerts',
    guide: {
      title: 'Alerts & Automated Notifications (Super Admin)',
      summary: 'Broadcast system alerts to all users, role groups, or specific contributors and toggle predefined automated alert rules.',
      overview:
        'Central communication hub for Super Admins to keep the editorial & data team aligned without leaving the CMS.',
      steps: [
        'Use Send Custom Alert to message All CMS Users, pick Specific Users, or target a Role Group with clickable deep-links.',
        'Switch to Predefined Automated Alerts to turn ON/OFF review feedback alerts, new-submission alerts, or scheduled pending-task reminders.',
        'Inspect Sent Alert History to check read counts or revoke an active campaign.',
      ],
      tips: [
        'Click "Run Reminder Now" on Pending & Unresolved Task Reminder to immediately nudge contributors with returned tasks or reviewers with stale items.',
      ],
    },
  },
]

const FALLBACK_GUIDE: PageGuide = {
  title: 'CMS Workspace Guide',
  summary: 'Manage esports data cleanly with proof URLs, game scopes, and live site sync.',
  overview:
    'Use the controls below to create, edit, or organize data. Changes made without Approval Mode save straight to PostgreSQL.',
  steps: [
    'Use Search or Filters to verify an item does not already exist before creating a duplicate.',
    'Always include a valid Proof / Source URL (http:// or https://) when adding career kills or roster transfers.',
    'Click the Refresh button in the top header anytime you want to force-update the public website cache.',
  ],
  tips: [
    'Press Ctrl+K anywhere to jump quickly to any Player, Organization, Game, or Tournament.',
  ],
}

export function PageGuideBanner({
  pathname,
  requireApproval = false,
}: {
  pathname: string
  requireApproval?: boolean
}) {
  const [open, setOpen] = useState(false)

  const match = PAGE_GUIDES.find((entry) => entry.match(pathname))
  const guide = match?.guide ?? FALLBACK_GUIDE

  return (
    <section
      aria-label="Page usage guide"
      className="rounded-xl border border-[#3B315E] bg-[#130F21] transition"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#6B2CD9]/25 text-[#C4B5FD]">
            <HelpCircle className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-xs font-bold text-[#F4F1FA]">
                How to use: {guide.title}
              </span>
              <span className="hidden text-xs text-[#A79EC2] sm:inline">
                — {guide.summary}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#4C4075] bg-[#1A142D] px-3 text-xs font-semibold text-[#C4B5FD] transition hover:border-[#6B2CD9] hover:text-white"
        >
          <span>{open ? 'Hide Guide' : 'Show Guide'}</span>
          {open ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {open && (
        <div className="space-y-4 border-t border-[#3B315E]/80 bg-[#0B0816]/60 px-4 py-4 text-xs text-[#C9C1E0]">
          <p className="leading-relaxed text-[#E2DCF2]">{guide.overview}</p>

          {requireApproval && (
            <div className="rounded-lg border border-[#F59E0B]/40 bg-[#422006]/70 px-3 py-2 text-[11px] font-medium text-[#FDE68A]">
              Note: Your account has <strong>Approval Mode</strong> active — your edits on this page go to the <strong>Review Queue</strong> for Lead approval before appearing live.
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-[#3B315E] bg-[#130F21] p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C4B5FD]">
                <ListChecks className="h-3.5 w-3.5" />
                <span>Step-by-Step Guide</span>
              </div>
              <ol className="space-y-2 pl-4 list-decimal text-[#D7D0EC]">
                {guide.steps.map((step) => (
                  <li key={step} className="leading-relaxed">
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-lg border border-[#3B315E] bg-[#130F21] p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FDE68A]">
                <Lightbulb className="h-3.5 w-3.5" />
                <span>Rules &amp; Pro Tips</span>
              </div>
              <ul className="space-y-2 pl-4 list-disc text-[#D7D0EC]">
                {guide.tips.map((tip) => (
                  <li key={tip} className="leading-relaxed">
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

import { useState, type MouseEvent, type ReactNode } from 'react'
import type { AvatarGroupMember } from './AvatarGroup'
import { Button } from './Button'
import { cn } from './cn'
import { EmptyState } from './EmptyState'
import { ListTable, ListTableRow, type ListTableColumn } from './ListTable'
import { MembersPill } from './MembersPill'
import { Panel } from './Panel'
import { SearchInput } from './SearchInput'
import { SkeletonList } from './Skeleton'
import { TabRow } from './TabRow'

/** The four tabs, in their order. */
export type ExploreTab = 'all' | 'yours' | 'others' | 'archived'

const TAB_ORDER: ExploreTab[] = ['all', 'yours', 'others', 'archived']

/** Every word the page says about what it lists. */
export interface ExploreWords {
  /** The bar's title. */
  title: string
  tabs: Record<ExploreTab, string>
  /** What an empty tab says; with nothing listed at all, every open tab but Archived says `all`'s. */
  empty: Record<ExploreTab, string>
  /** The search field's placeholder and name. */
  find: string
  noMatch: (asked: string) => string
  failed: string
  signedOut: string
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/**
 * Every word of the page from what it lists, one and many, and the article before one: `exploreWords({ one: 'item',
 * many: 'items', a: 'an' })` says "Explore items", "Your items", "Find an item", "No item matches “…”." and the rest.
 */
export function exploreWords({ one, many, a }: { one: string; many: string; a: 'a' | 'an' }): ExploreWords {
  return {
    title: `Explore ${many}`,
    tabs: { all: 'All', yours: `Your ${many}`, others: `Other ${many}`, archived: 'Archived' },
    empty: {
      all: `No ${many} yet.`,
      yours: `You’re in no ${many} yet.`,
      others: `No other ${many}.`,
      archived: `No archived ${many}.`,
    },
    find: `Find ${a} ${one}`,
    noMatch: (asked) => `No ${one} matches “${asked}”.`,
    failed: `${capital(many)} didn’t load.`,
    signedOut: `Sign in to see ${many}.`,
  }
}

/** One place on the page. A fact left out (`undefined`) is not read yet: the kit's dash. */
export interface ExploreRow {
  /** Its address: the row's key, and what `joining` names. */
  id: string
  label: string
  href?: string
  /** Under the name, one line: its summary. */
  description?: string
  /** Its team's name. */
  team?: string
  /** Who is in it: up to three faces and how many. */
  members?: { faces: AvatarGroupMember[]; count: number }
  /** When anything last happened in it, in the app's words ("3d ago"). */
  active?: string
  /** You are in it: no Join. */
  yours: boolean
  /** Archived: no Join. */
  archived: boolean
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void
}

/** The lists by tab; `loading` before they are read, `failed` when they were not, `signedOut` with nobody signed in. */
export type ExploreLists = Record<ExploreTab, ExploreRow[]> | 'loading' | 'failed' | 'signedOut'

export interface ExploreListProps {
  /** The lists by tab, or what stands in their place. */
  lists: ExploreLists
  tab: ExploreTab
  onTab: (tab: ExploreTab) => void
  /** Try again, on a page that did not load. */
  onRetry: () => void
  /** Join a live place you are not in. */
  onJoin: (row: ExploreRow) => void
  /** The ids whose Join is on its way: their button waits. */
  joining?: ReadonlySet<string>
  /** Every word it says: `exploreWords` makes them from what it lists. */
  words: ExploreWords
  /** The bar's title, when it is not `words.title`; it also names the list and its tabs for assistive technology. */
  title?: string
  /**
   * The page's own bar in place of the plain one `title` draws: a `PageHeader`, where the page lists one place's
   * items ("Items" with that place's `TeamChip` after it). `title` still names the list.
   */
  header?: ReactNode
  /** Each row's icon, its kind's: the one the column beside the page draws for it. */
  icon: ReactNode
  /** What the search starts with, for a story. */
  query?: string
}

/** Its team stays longest; who is in it and when it was last active give way first in a narrow window (Katerina, 16 November). */
const COLUMNS: ListTableColumn[] = [
  { label: 'Team', width: 'large' },
  // The members pill's width: three faces and the number (Katerina, 17 November).
  { label: 'Members', width: 'large', keep: 'low' },
  { label: 'Active', width: 'medium', keep: 'low' },
]

/** The words of `text`: its runs of letters and digits, so "Q4-plan." is `q4`, `plan`. */
const wordsOf = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

/** What a typed query asks for, and what it leaves out: words found by their start, and whole phrases. */
interface Asked {
  words: string[]
  phrases: string[][]
  notWords: string[][]
  notPhrases: string[][]
}

/**
 * Splits typed text as the relay and the `[` list do (`searchTerms` in `@estiva-app/conversation`, which the kit cannot
 * import): `"…"` is a phrase, `-word` and `-"…"` are left out, anything else is a word. A quote still open is ignored, so
 * `"short summ` finds by word starts while it is typed; after `-"` it ends the query.
 */
function askedOf(query: string): Asked {
  const asked: Asked = { words: [], phrases: [], notWords: [], notPhrases: [] }
  let rest = query
  while ((rest = rest.trimStart())) {
    const minus = rest.startsWith('-"')
    if (minus || rest.startsWith('"')) {
      const from = minus ? 2 : 1
      const end = rest.indexOf('"', from)
      if (end < 0) {
        if (minus) break
        rest = rest.slice(1)
        continue
      }
      const phrase = wordsOf(rest.slice(from, end))
      if (phrase.length > 0) (minus ? asked.notPhrases : asked.phrases).push(phrase)
      rest = rest.slice(end + 1)
      continue
    }
    const end = rest.search(/[\s"]/u)
    const token = end < 0 ? rest : rest.slice(0, end)
    rest = rest.slice(token.length)
    const words = wordsOf(token)
    if (words.length === 0) continue
    if (token.startsWith('-')) asked.notWords.push(words)
    else asked.words.push(...words)
  }
  return asked
}

/**
 * Found when every typed word starts a word of its name, in any order: search matches word starts only, everywhere (Miky,
 * 19 October). `"…"` asks for those whole words next to each other, and `-word` leaves out a name with a word starting
 * that way. An empty query finds every name; one that only leaves words out finds none, as every Estiva search.
 * why: https://github.com/estiva-app/estiva-docs/blob/main/decisions/search-matches-every-word-as-a-word-start.md
 */
export function findsByWordStart(name: string, query: string): boolean {
  if (query.trim() === '') return true
  const names = wordsOf(name)
  const starts = (word: string) => names.some((one) => one.startsWith(word))
  const holds = (phrase: string[]) => names.some((_, at) => phrase.every((word, i) => names[at + i] === word))
  const { words, phrases, notWords, notPhrases } = askedOf(query)
  if (words.length + phrases.length === 0) return false
  return words.every(starts) && phrases.every(holds) && !notWords.some((typed) => typed.every(starts)) && !notPhrases.some(holds)
}

/**
 * **Explore**: every place you can open, to find one and join it, as Slack's browse channels (Miky, 3 November). The
 * page's panel with its title; tabs All, Yours, Others and Archived with their counts, a search beside them; one row per
 * place with its team, who is in it and when it was last active, and Join on a live one you are not in. It opens on
 * All (Miky, 10 November); a page that did not load says so with Try again.
 *
 * Peek's Explore initiatives, Ship's and Leaf's each drew it, the same words and columns, and laid the tabs and search
 * row out by hand (review of 23 November, C6); Katerina asked for it in the kit the same day.
 */
export function ExploreList({ lists, tab, onTab, onRetry, onJoin, joining, words, title = words.title, header, icon, query: firstQuery = '' }: ExploreListProps) {
  const [query, setQuery] = useState(firstQuery)
  const asked = query.trim()
  const read = typeof lists === 'object' ? lists : undefined
  // The tabs and the search while the lists are on their way too, with no counts yet, so the page does not jump when
  // they land; a page that did not load, or nobody signed in, has nothing to choose between.
  const tabbed = read !== undefined || lists === 'loading'
  return (
    <Panel
      title={title}
      {...(header != null ? { header } : {})}
      above={
        tabbed && (
          <TabRow<ExploreTab>
            aria-label={title}
            tabs={TAB_ORDER.map((id) => ({ id, label: words.tabs[id], ...(read ? { count: read[id].length } : {}) }))}
            active={tab}
            onChange={onTab}
            end={
              <div className="w-64">
                <SearchInput placeholder={words.find} aria-label={words.find} value={query} onChange={(event) => setQuery(event.target.value)} />
              </div>
            }
          />
        )
      }
      // The tab row brings its room, 24px down to the list: the kit's step between a page's parts (Katerina, 16
      // November: 16 was too tight). Without it, the page's own 20px.
      bodyClassName={cn('flex flex-col gap-6 px-6 pb-5', !tabbed && 'pt-5')}
    >
      {lists === 'loading' ? (
        <SkeletonList rows={8} />
      ) : lists === 'signedOut' ? (
        <EmptyState scope="page" message={words.signedOut} />
      ) : lists === 'failed' ? (
        <EmptyState icon={icon} scope="page" message={words.failed} action={{ label: 'Try again', onClick: onRetry }} />
      ) : (
        <Rows lists={lists} tab={tab} asked={asked} words={words} title={title} icon={icon} onJoin={onJoin} joining={joining} />
      )}
    </Panel>
  )
}

function Rows({ lists, tab, asked, words, title, icon, onJoin, joining }: { lists: Record<ExploreTab, ExploreRow[]>; tab: ExploreTab; asked: string; words: ExploreWords; title: string; icon: ReactNode; onJoin: (row: ExploreRow) => void; joining: ReadonlySet<string> | undefined }) {
  const rows = asked ? lists[tab].filter((row) => findsByWordStart(row.label, asked)) : lists[tab]
  if (rows.length === 0) {
    return <EmptyState scope="section" message={asked ? words.noMatch(asked) : lists.all.length === 0 && tab !== 'archived' ? words.empty.all : words.empty[tab]} />
  }
  return (
    <ListTable aria-label={title} columns={COLUMNS} end>
      {rows.map((row) => (
        <ListTableRow
          key={row.id}
          {...(row.href ? { href: row.href } : {})}
          label={row.label}
          {...(row.description ? { description: row.description } : {})}
          icon={icon}
          {...(row.onClick ? { onClick: row.onClick } : {})}
          cells={[
            row.team,
            row.members === undefined ? undefined : row.members.count === 0 ? '0' : <MembersPill readOnly members={row.members.faces.slice(0, 3)} count={row.members.count} />,
            row.active,
          ]}
          end={
            // Outlined on a list's rows, where many are on screen; a place's own header has it primary (16 November).
            !row.yours && !row.archived && (
              <Button size="small" variant="outlined" onClick={() => onJoin(row)} disabled={joining?.has(row.id) ?? false}>
                Join
              </Button>
            )
          }
        />
      ))}
    </ListTable>
  )
}

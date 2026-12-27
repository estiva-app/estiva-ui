# Changelog

## 0.143.1 — 2026-12-27

**Words typed just before a page turns read-only are kept** (LEAFO-6). Leaf opens a document from this device's copy and
lets you type at once; the relay's answer may then say it was archived. `DocumentEditor` keeps what is typed 0.4 s after
the last key, and turning read-only dropped that wait, so words typed in those 0.4 s were on the page and nowhere else:
closing it lost them.

- `DocumentEditor` with `hold.kept`: they are kept as it turns read-only, and a save answered after that lets go only of
  the words it saved, not of what was typed since. Nothing else changes.
- Callers: nothing to change. Leaf's `LiveDocument.tsx` gains it; Ship and Peek once they pass `kept`.

## 0.143.0 — 2026-12-23

**A link to a team's topic draws the #, not an initiative's ◎** (PEE-127; Katerina, 19 Dec). Both are the same kind of
file, and the kit chose the icon by kind alone, so each app drew # by hand in the `[` list and could not in a link.

- `KindIcon` has a kind `space`: a team's topic, #. `thingKindOf` never answers it: the team's list says which is which.
- `linkStateFrom` and `linkedFrom` take `isSpace(address)`. A file it names draws # and says "Topic" in its chip, row and card.
- Breaking for types only: `ThingKind` and `LinkedKind` have one more member, so an exhaustive map over them needs it.
  Callers: Peek's `lib/fileGlyph.ts` (`FileGlyph`, passed to `TopicState`), which excludes it. Ship and Leaf have none.

## 0.142.8 — 2026-12-23

**Explore's search takes an exact phrase in quotes and leaves out a word with a minus** (PEE-130). Peek's own Explore
page did both, as the record on search asks of every app; the kit's search did neither, so Peek could not take
`ExploreList` without losing them.

- `findsByWordStart`, and `ExploreList`'s search with it. An empty query still finds every name; one with nothing to
  find in it ("-word" alone, or only punctuation) now finds none, as every Estiva search.
- Callers: nothing to change. Ship's and Leaf's `FileTopics.tsx` pickers and their Explore pages gain both.

## 0.142.7 — 2026-12-22

**A message held for the sign-in screen goes out in Ship too** (f3bc9f7b). Back from the screen's tap, Ship's box
opened holding the words and never sent them (seen on production as QA-1). Ship draws its conversation while another
part of the page still loads, and React can throw that first draw away. The held words were taken out of the tab's
storage during it, and were lost with it.

- `CommentBox` only reads the held words while it is drawn, and takes them out as it sends them, once it is on the
  page. They still go out once.
- Callers: nothing to change. Peek and Leaf use the same box, so they take this version too.

## 0.142.6 — 2026-12-22

**The placeholder goes once an empty line is a heading, a list or a quote** (PEE-120; Katerina, 18 Dec: typing `#` or
`##` breaks the placeholder text). It is drawn over the first line in its own size, so over an empty heading it sat
beside a taller caret and still offered "headings and lists". It is back when the line is plain again.

- `CommentBox` and `SendBox`, `DocumentEditor`, `DocumentField`. Send stays off on an empty heading or list, as before.
- Callers: nothing to change in Peek, Ship or Leaf.

## 0.142.5 — 2026-12-22

**A message sent just as the key turns out locked is no longer lost** (PEEKS-18; Miky, 22 Dec: "it is sent"). In
Chrome and Edge, pressing Send can be the moment an app finds its key locked on this browser. The app then takes the
whole tab to the sign-in card before the send is signed. A box that `showsAtOnce` had already dropped the draft, so
Peek and Leaf lost the message (checked on production as QA-1).

- `CommentBox` keeps the sent words in its draft until the send is answered, in both sending modes. A tab that goes
  away before the answer finds them in the box again. On the answer the draft goes, unless it holds words written since.
- New prop `sendKey`, the draft's key together with the signed-in person's key: the box keeps each unanswered send for
  its tab. Back in that tab after a trip to sign in, it sends each of them once, in order, by itself, and opens empty.
  Under another person's key nothing is sent.
- New helper `leavingToSignIn()`, from the main entry: an app calls it just before it takes the tab to sign in (the
  Continue card, an ended sign-in's screen). Only a send made before that call, and at most ten minutes ago, is sent
  again. A send cut short by a reload or a closed tab is never sent twice. It waits in the box.
- New helper `forgetHeldSends()`, from the main entry: an app calls it at sign-out, so nothing held is sent again.
- Not sent again, the words waiting in the box instead: a send with files (the files would not go with it), and a
  send already sent again once and cut short by a second trip (Back on the card, not the tap).

Nothing changes for an app that gives no `sendKey`, except the draft kept until the answer.

## 0.142.4 — 2026-12-18

**Words are kept as you type, not only as the page goes** (Leaf, LFB-31). A browser leaving for another site runs the old
page's last code after the new page is up, for half a second at most: on a slowed machine Leaf lost 1 of 8 lines with
0.142.3. `HeldTyping.kept.keep` is now also called 400 ms after you type, so an app with several tabs must tell a closed
tab's text from one still being typed. Leaf is the only app that gives a `kept`.

## 0.142.3 — 2026-12-18

**Words typed in a document are not lost when its tab closes** (Leaf, LFB-31; Miky, 18 Dec: "Save on return").
`DocumentEditor` saves as you leave the text, so a tab closed or reloaded with the caret in it, or before that save was
answered, lost the words with nothing said. `HeldTyping` takes an optional `kept` store: a text is kept there when its
save starts and as the page goes, and let go of once saved. The editor opens with a kept text and saves it at once, as
edited from the text it was typed over, so `merges` merges it with a later save of someone else's; without `merges` the
"saved a newer version" line asks, as it does while you type. A save also starts as the page begins to leave. New type:
`KeptTyping`.

A save may also answer `DocumentAsks` with no `blocks`: that save had gone through before, and the text is `value` now.
The editor takes it, with nothing to choose and nothing left unsaved.

Patch: one optional field added; an app that gives no `kept` behaves as before.

## 0.142.2 — 2026-12-18

**A picture can be read where it sits** (Leaf, LFB-30: "Pictures in a Leaf document show too small"; Katerina, 14 Dec:
"page's whole width"). `AttachmentCard` takes `wide`: a picture fills its column at its own shape, never wider than its
own pixels, and still opens full screen on a press. The thumbnail draws first and the original (`remoteFullSrc`)
replaces it once the picture is near the screen, so a page of pictures opens as light as before; an original that
cannot be read or drawn leaves the thumbnail. `dim` (`<width>x<height>`, as an `imeta` carries it) holds its place while it loads. A file
that is not a picture keeps its row. Leaf's page text uses it; a conversation's card is unchanged.

Patch: two optional props added; no caller changes.

## 0.142.1 — 2026-12-16

**An Artifact's link draws its own icon** (CLAUD-7, "An Artifact in Peek and Ship: its chip, card and signals"; story
16 of the Artifact prototype). `linkStateFrom` and `linkedFrom` drew a link's icon by its event kind alone, so an
Artifact's chip, row and card wore a signal's file icon. `LinkedSource` takes interop's `namedType` (interop 0.146
puts it on every read), and a named file of type `osnova.artifact` draws `IconFileSpark`. Its word, "Artifact", comes
from the reading's noun as before.

Patch: one optional field added; no caller changes.

## 0.142.0 — 2026-12-16

**An Artifact has its own icon** (Leaf, "An Artifact opens in Leaf, in its own look": a page an AI made and saved, told
from a document by its spark in a team's list, in Ship and in Peek). `ThingKind` gains `'artifact'`, drawn as
`IconFileSpark`, and `thingKindOf(eventKind, namedType?)` reads a named file (`30852`) of type `osnova.artifact` as one;
a signal and a named file with no type stay `'file'`. `LinkCardLoading` draws an Artifact's placeholder as a page's.

Minor, because `ThingKind` and `LinkedKind` widen: a caller with an exhaustive `Record<ThingKind, …>` or `switch` must
add the case. None in Peek, Ship or Leaf has one (grepped); `thingKindOf`'s new argument is optional.

## 0.141.1 — 2026-12-10

**A row's "who, when" with an agent's ✦ keeps the name whole** (WHA-8, checked on Leaf's production: "Miky ✦, 32m ago"
drew as "M.. ✦, 32m ago"). The words are one line that cuts at its end, as plain words do, instead of a flex row whose
name gave way first.

## 0.141.0 — 2026-12-10

**A page's last change and a row's "who, when" can name a person's agent** (WHA-8, Leaf: "Edited … by Miky" and "Miky,
2h ago" were text only, so the sparkles after the name could not be drawn there). `PageHeader`'s `time.label` and
`ItemList`'s `when` take `string | ReactElement` (were `string`): pass words with `NameWithAgent` in them. The exact
time stays in the tooltip. Additive: no caller changes.

## 0.140.0 — 2026-12-10

**A thread's pinned comment and a reaction's "who reacted" draw a person's agent too** (WHA-4, Peek's review: the
thread a person's Claude started showed the person with no mark, and the reaction tooltip had only text). `PinnedComment`
passes its author's `agent` to the face and draws the sparkles after the name, as `ConversationCard` does.
`ReactionRow` takes `agentOf?: (id) => AgentOf | undefined`: a reactor it names is drawn as the person with the sparkles
after the name, and a screen reader hears "…, by <agent>" (Miky, 10 Dec: the same sparkles as on every card). To allow
the icon, `Tooltip` and `WithTooltip` take `label: ReactNode` (was `string`). Additive: no caller changes.

## 0.139.1 — 2026-12-10

**A tapped-open `PreviewCard` stays open** (WHA-3: tapping the agent's sparkles on a phone showed nothing). A touch
pointer sends its leave right after the tap, and Base UI read that as the pointer moving off, so a card with
`openOnTap` shut the moment it opened, in a real browser though not in jsdom. With `openOnTap`, a close for the
pointer leaving is now ignored after a touch; the card closes on a second tap, a press outside or Escape. Affects
every `openOnTap` card (Peek's dot beside a page's title, ACT-4). No caller changes.

## 0.139.0 — 2026-12-10

**The agent mark: what a person's agent did, drawn as the person** (WHA-3, from the approved prototype on
`concept/agent-as-its-person`, 9 Dec). `Avatar` takes `agent?: AgentOf` (`{ name, why? }`): the face stays the
person's, with a small lime disc carrying sparkles on its corner (a plain disc on a face under 20px), and pointing at
the face names the agent. `AgentStar` draws the sparkles after a name, naming the agent on pointing, or, when the change
has a `why`, opening a card with the agent and the why, on a tap too; `NameWithAgent` is a name with it. `agent` passes
through `Person`, `ConversationCard`'s author and the reply faces of `RepliesRow`, `ActivityLine`, `AvatarGroup` (a
marked face sits over its neighbour) and `ItemList`. An agent that works for no person keeps `bot` and its robot.
Additive: no caller changes. Page: People › Agent mark.

## 0.138.0 — 2026-12-09

**The app's own buttons in a document's selection strip, one of them a menu; and a mark drawn as a hint** (Leaf's
Mark as…, HIGH-4). `DocumentEditor` takes `selectionActions`, drawn after Comment, and shows the strip for them on a
locked document too. A `SelectionAction` may carry `menu(editor)` in place of `run`: its button opens a `Menu` of the
app's rows, each reading the selection, which stays in place, when picked; the menu holds the focus without the
strip closing under it, a row picked moves the caret past the words and closes the strip, and Escape leaves the words
selected with the strip back on them. `Menu`'s `onOpenChange` now also passes Base UI's reason (`'item-press'`,
`'escape-key'`, `'outside-press'`, …) as a second argument. A `PassageMark` may be `faint`: a dotted
line under its words, no wash, and its edge at half strength while every mark on the block is faint (a mark the
reader has not opened). Additive: no caller changes.

## 0.137.1 — 2026-12-09

**CommentBox `readers`** (PRI-12: Ship's and Leaf's comment boxes warn as Peek's does). Where only some people read
what is written (`readers={{ name, members }}`), a mention of anyone else draws one line in the box's top row, "Juan
Foley isn't in Leadership and won't see this." (several: "A and B aren't in…"), in a send and in an edit; the
message still sends. Unknown `members` warn of nobody, and the box is read again when they arrive. Peek's
`ConversationBox` draws the same line by hand today. Additive: no caller changes.

## 0.137.0 — 2026-12-09

**Marked passages in a document, and controls in its margin** (Leaf's highlights drawn on their page, 589dd295).
`setPassageMarks(editor, marks)` draws each mark where it resolves, as a comment is placed: the comment's wash on its
words (on the whole block when it quotes none) and a 2px edge in its tone (`warning`, `info`, `error`, `success`,
`neutral`) beside every block of its run, on the right where the block handle is not. A reworded passage keeps its
edge without the wash; one whose blocks are all gone is not drawn, and is again when they are back. Several on one block share one edge (neutral when their tones differ). The extension that
draws them is `PassageMarks`, which every `DocumentEditor` carries, locked or not, so a page that takes no comment
still shows what was marked on it. `passagePlace` says where one is. `BlockMargin` stands controls in the document's
right margin, each level with its block's first line, placed again on every change of the text. Additive: no caller
changes.

## 0.136.2 — 2026-12-08

**DocumentEditor**: `onCommit` may answer a sentence instead of `false` ("Server busy. Try again in a moment."), and
the editor says it under the text, followed by "Your text is still here." as every app's line ends, in place of "Could
not save. Your text is still here." Ship's issue and project text (`src/components/editing/LiveDescription.tsx`) still
answer `false` and keep that line; their save toasts the decided words already. Found on production (Ship issue 37b768b1): a Leaf page
saved while the server was busy got "Server busy. Try again in a moment." from Leaf, but the editor only knew the save
had failed, so it said "Could not save". `false` and a thrown save still say "Could not save. Your text is still here.",
and only `true` counts as saved. Additive: `DocumentCommitAnswer` (exported from the editor entry) is the answer's type,
and no caller changes.

## 0.136.1 — 2026-12-08

The message box, the reactions and every part that says why a write was refused take the decided words (Miky, 8
December; Ship issue 37b768b1): going too fast says "wait a moment, then try again", a busy server "server busy, try
again in a moment". The package bundled `@estiva-app/conversation` 0.35.0, whose busy line was still "too many at
once"; it is now built on 0.56.0 (and `@estiva-app/protocol` 0.75.0, which that one needs). No part's props change.

## 0.136.0 — 2026-12-08

From Peek's New team, which now asks who can see a team (PRI-4; the private-team prototype Miky approved on 7
December: "radio buttons between different options with something default").

**RadioGroup** (new): a choice between two or three named options, each with a line saying what it means, and one
always chosen. On Base UI's RadioGroup and Radio; the whole row is the target, and the arrow keys move and choose.
Inside a Field, its label names the group. Choosing a component gets its row beside Select. The gate rules now name
RadioGroup for a Base UI radio, a `role="radio"` or `radiogroup`, and an `<input type="radio">`, where they named no
part before.

**Checkbox**: its row's hover look is now shared with RadioGroup's (`looks.ts`); nothing changes on screen.

## 0.135.0 — 2026-12-08

From Ship's milestones and Peek's topic files (ISSU-8, Miky, 7 December): two copies of the same drag-to-reorder,
drawn slightly differently. Ship's drop line was a row of its own, so the rows moved apart while dragging, and it
showed at the place just below the dragged row, where a drop moves nothing.

**SortableRows** (new): rows a person drags into a new order. A 2px accent line, the editor's drop colour, sits in the
middle of the gap where the row lands, without moving the rows; the carried row fades; there is no line, and no
`onMove`, where a drop would move nothing; only the list's own rows land (a file from the desktop, text, or a row of
another list does not). The row keeps the app's look (a grip, a card dragged whole). `end` is a last place a drop puts
the row last in; `canDrag` keeps a row being saved still. Ship `src/components/MilestonesSection.tsx` and Peek
`src/components/TopicFiles.tsx` move onto it in their own PRs. No keyboard move and no touch drag.

## 0.134.1 — 2026-12-05

From Peek's dependency update (peek#776, its test PEE-57): since 0.129.0, editing a message whose words end in a list
opened with the caret on the empty line under the list, not after the last word, and what was typed was saved as a
paragraph of its own. Ship (0.134.0) and Leaf (0.133.0) had it too; in Ship it also happened before 0.129.0 when the
words held an app link that became a card as the box opened.

**CommentBox**: as a box opens, its caret goes after the last word even when the editor has already put the empty
line it keeps under a closing list, heading or code block. Any change before the opening frame did that (0.129.0's titled lines, a link
becoming a card).

## 0.134.0 — 2026-12-02

From Ship's list pages (Katerina, 2 December): the same tab row was laid out three ways, so the tabs sat at 66, 68
and 73px from page to page and the list 16 or 24px under them.

**TabRow** (new): a page's tab row, in a Panel's `above`: its tabs at the left, a search or a button at `end`, 20px
under the bar, 24px in, the list 24px under it. It is always a field's height, with a field at its end or without
one, so the tabs sit at the same height on every page.

**Panel, `above`**: a row between the bar and the body that never scrolls, so a list scrolls under its tabs. Nothing
changes for a panel that passes none.

**ExploreList**: draws its tabs and search in a TabRow. What changes in every app that has it (Peek
`src/components/views/ExploreTopics.tsx`, Ship `src/views/TopicsView.tsx`, Leaf `src/pages/ExploreTopicsPage.tsx`):
the tabs and the search stay while the list scrolls, and they show while the lists load, with no counts yet, so the
page does not jump when they land. Its new `header` takes a PageHeader in place of the plain title, for a page that
lists one place's items with that place's TeamChip after its title.

## 0.133.0 — 2026-12-01

**ConversationLayout, one column**: "Resolved" and "On deleted blocks" draw their arrow after their name, as a side
panel's History does (`chevronAt="after"`), in every app with this column (Ship, Leaf). Their count stays at the
row's end.

## 0.132.0 — 2026-12-01

From Ship's Journal (Katerina, 1 December): an opened entry's "No comments yet." stood 4px left of its title; a
status that could not be chosen yet vanished from the picker with no word; and the side panel's History reads as its
title first.

**ConversationLayout, `lead`** (one column): the lead, and the empty line under it, now stand 16px in, the edge
a panel's own words keep; the comments' cards keep the body's 12px. An app that gave its lead `px-1` to reach
16px drops it. Nothing changes for a layout with no lead.

**Select, an option's `disabledReason`; LinkPickers passes it on** (`PickerOption.disabledReason`): the option stays in
the list, shut and greyed as `disabled` draws it, and says why under the pointer and when the arrow keys reach it, as a
shut `MenuItem` does. A choice that is there but not open yet, rather than one that disappears. Nothing changes for an
option that passes none.

**CollapsibleSection and SectionHeader, `chevronAt`**: `before` the title (default, unchanged) or 8px `after` it and
its count, for a section of a side panel that reads as its title first. After, an `icon` stays at rest before the
title and never turns into the arrow. The whole row is still the toggle.

## 0.131.0 — 2026-12-01

From Ship's Journal (Katerina, 1 December): the Journal's word as a small chip, and an opened entry that scrolls
with its comments over a box that stays at the foot.

**Chip, `size="small"`**: 16px, for a word beside a name in a dense row (a Journal entry's word, a highlight's
kind). The same muted tints and type colours, without the outline and glow Signal gives the 20px chip; a neutral
one in the secondary text; the label in the body font in every theme; a 10px icon slot. The default size is
unchanged.

**ConversationLayout, `lead`** (one column): drawn at the top of the column's body, before the comments however many
there are, none or still being read: what the comments are about, when the column is that thing's own panel (an
opened Journal entry: its title, its fields). It scrolls with the comments; the box stays at the foot. With its
`title` and `actions`, the column is the whole panel. Nothing changes for a layout that passes none.

## 0.130.0 — 2026-12-01

From Ship's Projects (Katerina, 1 December: "show the team as a chip next to the project title so it won't go to a
new line"). Ship's whole-workspace Projects list names each project's team; on the kit list it sat in the line under
the name, and every row took two lines.

**ListTableRow, ItemList**: `after`, as `PageHeader`'s: one small part 8px right after the name, on its line, never
cut short; the name gives way first. With it the row's link is the name alone (the line under it stays plain words),
and a `Chip` with an `href` comes after the covering link, so it stays its own link above the row's: a click on the
chip opens its page, anywhere else the row's. Nothing changes for a row that passes none. **TeamChip**'s page names
the new place: right after a list row's name, on a list that mixes teams.

## 0.129.0 — 2026-12-01

From Ship's Journal box (Katerina, 1 December): the kind of entry picked at the top of the box, Send in words, and
the first line drawn as the entry's title.

**CommentBox**: three additions, nothing changes for a box that passes none of them.
- `top`: a row inside the box, 12px over the words, for small `Tabs` choosing what is written. The words keep their
  place whether the row shows or not, so a row that comes as the box is focused leaves the caret in them. Not on an edit.
- `sendLabel`: Send in words ("Post"), a small primary `Button`, in place of the arrow, off while there is nothing to
  send. For a box whose words land under it rather than up in a thread above it.
- `titled` (`BoxTitled`): the first line is a title and the rest its text. The first line is drawn in a title's
  weight, each of the first two lines says what it is for while empty in place of `placeholder`, and the second line
  is always there, put back after a send. Not on an edit. A titled box always holds a second line: read whether it
  holds words from its text, not from `editor.isEmpty`.

## 0.128.1 — 2026-11-27

From Miky's ⌘K issue (KIN-10, 24 November: "4 words still fits one row, so expanding the height feels weird").

**CommandPaletteSearch, `prompt`**: the field no longer jumps to three lines when it becomes a prompt. It stays
one line, the search's 48px header included, and gains a line as the words wrap or Shift+Enter starts one, up to
six lines, then scrolls inside; it shrinks back as words go. The height eases as before. No prop changes; every
caller (the launcher in `@estiva/launcher`, mounted by Peek, Leaf and Ship) gets it on the bump.

## 0.128.0 — 2026-11-23

From the navigation round for Ship and Leaf (Katerina, 18 and 23 November): the initiatives Peek shows since
16 November, drawn the same way in Ship and Leaf.

**KindIcon, changed for every caller**: `kind="topic"`, the code's name for an initiative, draws ◎ (`IconTarget`),
the icon Peek's rail and rows draw by hand, no longer the dashed circle (Katerina, 18 November, B1). It supersedes
ruling C14 (the dashed circle as the Todo status shape); the kit's other dashed circles keep their meaning
(Important in FollowSwitch, Reopen, a neutral status). No prop changes. Callers read from the apps:
`peek/src/components/TopicFiles.tsx`, `views/ExploreTopics.tsx`, `views/TeamPage.tsx`, `views/useFilePane.tsx` and
the rest that pass `topic`; `ship/src/components/FileTopics.tsx`, `TopicRow.tsx`, `views/TopicView.tsx`;
`leaf/src/pages/FileTopics.tsx`, `TopicPage.tsx`, `topics/TopicRow.tsx`. An app that drew ◎ by hand can take the
kit's now.

**ListTableRow**: three additions, nothing changes for a row that passes none of them.
- `external`: the row's link opens in a new tab with noopener noreferrer, as `Link`'s `external`. For a file another
  app opens (Ship's initiative page lists Leaf's documents).
- `children`: rows under a row, in the same columns, shut unless `defaultOpen` (or `open` with `onOpenChange`). The
  row's icon gives way to an arrow under the pointer or focus, as `NavItem`'s fold, and only the arrow folds; the rows
  sit 24px in, under the tree's line.
- `href` is optional: a row with nowhere to open is its name in plain words, with no link and no fill under the
  pointer.
- Written down, as the apps already use it: a cell given `''` draws nothing (a fact this kind has not); a cell left
  out draws the dash (not read yet).

**CollapsibleSection**: a fold on a page reads like the `SectionHeader`s beside it. In Leaf's theme its title was
Geist 12px beside the headings' Geist Mono 10px capitals (Leaf's initiative page: "PAGES" over "Archived"); now it is
the same as the headings. The 12px name stays a sidebar tree's own, inside `NavTreeSection`. Peek's and Ship's themes
draw both the same as before. Leaf's main has no fold yet.

**TeamChip**: new. The team a page's thing belongs to, the one chip after its name in `PageHeader`'s `after`
(Katerina, 17 November). `name`, and `href` with `onClick` where the app has a team page; without `href` it opens
nothing. The same Chip and team icon at 12px that Peek (`views/useFilePane.tsx`), Ship (`components/TeamChip.tsx`,
on its navigation branch) and Leaf (`pages/TeamChip.tsx`, the same) drew by hand. Additive.

**ItemList**: new. Items of several kinds on one page, each list in the same four columns, Status, People, Progress
and When, so each fact stays in one column down the page (Katerina, 18 November: "relevant items are aligned").
Each row's fact is given (drawn), `null` (this kind has none: an empty cell) or left out (not read yet: the
dash). Its status is the kit's words, the shape and the label 4px apart, as `LinkPickers` writes a status it
cannot change (23 November: one status part in both apps' lists). Ship (`components/WorkList.tsx`) and Leaf
(`pages/TopicPage.tsx`, `FileRows`) each built it on `ListTable`. `StatusIcon` is exported from `LinkParts`
for it, not from the package. Additive.

**ListSection**: new. A list under its heading on a page, with its count: `SectionHeader` with nothing on it to
act on, and the list 4px under it. The `section` every app wrapped by hand (Peek's team page, Ship's team and
initiative pages, Leaf's initiative page). Additive.

**ExploreList**: new, with `exploreWords` and `findsByWordStart`. A page to browse every place of one kind and
join one: the panel and its title, tabs All, Yours, Others and Archived with their counts, the search beside them,
Team, Members and Active, and Join on a live one you are not in, waiting while it is on its way. `exploreWords`
makes every word from what it lists (`{ one: 'initiative', many: 'initiatives', a: 'an' }` says Peek's
words); `findsByWordStart` is the search everywhere, every typed word starting a word of the name. Peek
(`views/ExploreTopics.tsx`), Ship (`views/TopicsView.tsx`) and Leaf (`pages/ExploreTopicsPage.tsx`) each drew it.
Additive. `ExploreList` and `ListSection` join the parts whose `title` is their own heading (`no-native-title`).

## 0.127.0 — 2026-11-23

From the Ship issue "In Peek's ⌘K, a lit file or project shows a preview beside the box" (project "⌘K in every
app"; the pane is on Miky's approved `concept/intelligence-next` prototype, story `AFile`, 5 November).

**CommandPalette**: a row takes a new optional `preview`, drawn beside the box while the row is lit, in the
package's one elevated box (`MenuPanel`), 280px wide, 12px from the box, level with its top, and scrolling past the
box's tallest (504px). It is mounted only
once the row has stayed lit for 200ms, so arrowing past rows draws and reads nothing for them; it goes the moment
the row is not lit, once the field is a prompt, and whenever the window is narrower than 1280px. The pane sits
inside the dialog, so a click on it is not a click outside. The palette's window is now a box inside the popup
rather than the popup itself, to leave room beside it: same classes, same look. No caller changes: additive.

## 0.126.0 — 2026-11-23

From the Ship issue "In Peek's ⌘K, Escape keeps your sentence and the answer, and the search shows a dot while it
works" (project "⌘K in every app"; Miky approved the dot on Peek's `concept/intelligence-next` prototype on
5 November, and on 23 November decided it means an answer not yet looked at). Peek needs it first; Leaf and Ship get
it when their search lands.

**TopBar** and **AppShell**: a new optional `searchStatus`, `'working' | 'waiting'`, and `searchStatusLabel`. The bar's own
search field then carries an accent dot on its corner, breathing while `working` (still under reduced motion) and
still while `waiting`, marks itself `data-search-status`, and a screen reader hears `searchStatusLabel` after the
field's name (the status's own word without it).
Without the prop nothing changes. A `search` of the caller's own draws no dot. The dot is the search field's own and
not an `UnreadDot`: that one says something new sits on a row and marks itself unread, which a working search is not.
New animation `animate-working` in the preset. No caller changes: additive.

**CommandPalette**: a new optional `escWord`, the word the footer puts beside Esc. Default "close", as before. An
app that keeps what the palette holds when it is dismissed passes "hide" while there is something to keep. The word
only: Esc and a click outside still call `onOpenChange(false)`.

## 0.125.1 — 2026-11-21

From the Ship issue "A divider typed in a comment box arrives as ---" (Miky, 21 November: a box draws only what a
message can hold).

**CommentBox**: typing `---` no longer draws a divider, `### ` and deeper no longer draw a heading, and `~~words~~`
no longer strikes the words. A message is sent as text, which has none of the three, so the writer saw a drawing
its readers never got: they saw `---` and `### words` as characters, and struck words unstruck. Now the box shows
the characters too. **One change for readers:** `~~words~~` now reaches them as typed, tildes included, where the
words used to arrive plain. `# ` and `## ` headings and every other
format are unchanged. A paste holding one comes in as its words, and a draft an earlier box kept with one opens with
every word (`---`, `### words`, the words unstruck). No prop changes; every caller gets it with the bump:
`peek/src/components/ConversationBox.tsx`, `ship/src/conversations/ConversationBox.tsx`,
`leaf/src/comments/CommentsColumn.tsx`.

## 0.125.0 — 2026-11-20

From the Ship issue "In Peek's ⌘K, a third word turns the search into a prompt" (project "⌘K in every app"; Miky
approved the shape on Peek's `concept/intelligence-next` prototype on 5 November). Peek needs it first; Leaf and Ship
mount the same box later.

**CommandPaletteSearch**: `prompt` (`{ onSubmit, submitWord }`). While it is passed, the field is three lines
with the sparkles in place of the magnifier, no row is lit until ↓ lights one, Enter with no row lit calls
`onSubmit`, Shift+Enter is a new line, and the footer names Enter with `submitWord`. ↑ from the first row, or writing
on, leaves the rows again; a row the pointer only passed over does not stay lit. `about` names what a prompt written
here would be about, in a chip above the field, whether or not the field is a prompt yet. Additive; no caller changes.

**CommandPaletteSearch, changed for every caller**: the field is now a `<textarea>` at one line, so that it can grow
without being swapped for another element mid-word. It looks and behaves as the one-line input did: Enter never writes
a line break in a search, and a pasted line break becomes a space. A caller or a test that selected the field as
`input` must select it by its role (`combobox`) or by `[data-command-palette-field]`. Callers read from the apps:
`peek/src/components/CommandLauncher.tsx` (its tests find the field by role and placeholder). Ship and Leaf have none.

## 0.124.0 — 2026-11-18

From PROD-5 ("A failure a person is told about … is reported in every app"): an app hears about a failure it showed,
not only a crash. Nothing on screen changes.

**Toast**: `failure` names what failed in the app's own short words (`not-saved`), and `reportFailuresTo(reporter)` sets
where every `error` toast, and every `warning` toast that names its `failure`, is reported when it is shown. The reporter
is told the `failure`, never the label, which may name a title or a person. Additive; no caller changes.

## 0.123.2 — 2026-11-18

From UIG-41 ("Accessibility pass"): the `a11y` job on `main` had failed on every merge since 24 September, so nothing
new it found was seen. Miky chose to fix the failures that are not a colour now (18 November). Nothing on screen
changes. What is left is the Signal theme's muted grey, whose value Katerina picks.

**Menu, Select**: the box that scrolls a long menu or option list no longer takes keyboard focus. A focusable box between
the list and its rows hid the rows' structure from a screen reader. The arrow keys still move the highlight, and the
highlight still scrolls the box.

**ScrollArea**: `focusable` (default `true`). `false` keeps the scrolling box out of focus, for a box between a list and
its rows. Additive; no caller changes.

**SuggestionMenu**: the line between two sections is hidden from a screen reader. A list of options may hold only
options and groups, and the groups already name each section.

**ListTable**: the heading over the row actions is named in text a screen reader reads, not by `aria-label` alone,
which counted as an empty heading.

**Storybook's accessibility check**: Base UI's focus guards (hidden spans that keep focus inside an open popup) are no
longer reported as hidden-but-focusable. Every other hidden element still is.

## 0.123.1 — 2026-11-18

From PROD-2 ("A crash in Peek is reported, and nothing a person wrote leaves the browser"): a crash a part of the page
catches can be reported.

**reportCrashesTo**: an app sets, once, where every `ErrorBoundary` sends the error it caught (Peek passes its error
reporter from `@estiva-app/platform`). Nothing on screen changes; a reporter that throws never breaks the message.
Additive: no caller changes.

## 0.123.0 — 2026-11-17

From EAC-2 ("Each company sets its own statuses"): every app counts a project's progress the same way, and a status no
listing names is shown, not lost.

**linkStateFrom**: a card's ring draws the `progress` interop 0.102 counts for every app (done over every item not
dropped, so a finished project reads full; Miky, 17 November). From an older interop it counts as before, the green
ones over all. The status picker shows a current value its app does not offer (a company's own status) first, by its
id, in the neutral grey (Katerina, 30 October), greyed and not pickable; picking another replaces it (Miky, 30 October).

**Select**: an option may be `disabled`: shown as a shut menu row, the arrow, no fill, its words and icon greyed, and not
pickable. Additive; no caller changes.

## 0.122.0 — 2026-11-17

From Katerina's review of Peek's navigation build (17 November). Both were tried in Peek first; she chose to release
them.

**ActivityLine**: a line not yet `seen` (under New) wears the accent's wash, `bg-accent-wash`; a seen one (under
Earlier) wears none, and either takes the hover fill under the pointer (U-06).

**ListTable**: the name and what it is about take the room on the left, and the facts sit together on the right
before the end, 24px apart and 24px from the name (12px until now): "Everything is crammed together on the left … we
need air for them to breathe … the names/desc at the left and the rest on the right was a more correct way". The 384px
cap on the name from 16 November goes.

**MembersPill** takes `readOnly`: who is in it and nothing to press, in the outlined pill's own look, not greyed as a
disabled one — in a list's row, which opens its thing ("clicking on the pill should not show the members list. And we
need to use the estiva ui component for the members pill"). Story: "Read only".

## 0.121.0 — 2026-11-17

From Katerina's trial in Peek's navigation build (17 November): "what if we make the height of the items 28px",
"show some vertical line for the tree", "a little stronger just a bit", "a bit more spacing between the parent
expandable items"; the indent she kept ("i dont like the indentation change"). "I think i like this design."

A list row is 28px tall, 32px until now: **NavItem**, **SectionHeader** (every heading and every fold, a row among rows
or the standard heading), and **SkeletonRow**, so a list being read and the list it becomes stand at the same height.

Rows under a row have the tree's line beside them: 1px, `border-default` (a step above the quietest border), down from
the middle of the icon above them — a **NavItem**'s rows, a **CollapsibleSection**'s with `look="row"` or `indent`, and
so a **NavTree** group's. The rows stay 24px in, their icons under the label above. The standard heading without
`indent` has none: its rows are level with its title.

**NavTree** takes `spaced`: 8px between the items the app draws as its children, none above the first — a tree whose
items are each a place with rows under it, as Peek's teams are. Groups drawn from `groups` keep their 4px. Story:
"Spaced".

## 0.120.0 — 2026-11-17

From Katerina's review of the navigation build (17 November): "I have scrolled down a little and then click on
something and it scrolls up back to top". She chose to release it (17 November).

**ListColumn** takes `rememberAs`, the column's name in the app (`teams`, `dms`): where its list was scrolled is
remembered by it in this tab, and the same column drawn again (on another page, as Peek's Teams column on a team's
page and then on a topic's) opens where the reader left it, not at the top. While its rows are still being drawn it
keeps trying, up to 2 seconds, until the reader scrolls or a row is brought into sight. Its open row: one it already
brought into sight is not brought back; a new one is brought into sight in the same moment it goes back, before it is
painted, so the reader sees one place, not the old one and a move after it. A **NavTree** inside a ListColumn leaves
bringing its open row into sight to the column, so the two never pull against each other. Without a name, a column
opens at the top each time it is drawn, as before. Story: "Drawn again where it was left".

## 0.119.0 — 2026-11-17

From Katerina's review of the navigation build (17 November): "the selected message could be somewhere above or below
the fold. It's a general problem we need to fix. Also in the left rail". She chose to release both (17 November).

**ConversationLayout**, two columns, lands on the open thread's comment: opened at a thread (a link to it, a line in a
list that names it), the comments open on that comment, in the middle and marked a moment (the kit's flash), not at
the newest; a thread opened from outside while the conversation is open lands on its comment too; one opened by
pressing its comment stays where it is. A comment not drawn yet (older than what is read) opens at the newest, as
before. Until now an app's own scroll to it was undone by the layout's opening at the newest. No change by callers:
every app's conversation that keeps `open` from its address gets it. Story: "Two columns, opened at a thread".

**ListColumn** brings the open page's row (an active NavItem) into sight once it is drawn, however late, once for each
new open page, and never pulls it back after the reader scrolls away; it did not at all before (Peek's DMs and Desk).
**NavTree** does so too for a row drawn late by a part inside it (a fold that reads its own rows once it opens, as
Peek's team Files); it used to look only when the tree itself drew again. One hook, `useRevealCurrentRow`.

## 0.118.0 — 2026-11-16

From Katerina's review of the navigation prototype (16 November): the parts the apps drew by hand for want of one in
the kit. She chose to release them all (16 November).

**ListTable** and **ListTableRow** (new): a list of things on a page under column headings, each row a link, its end
its own control. The columns give way by the list's own width, low ones first, not by the window's. The list takes
the whole width it is given, as every page's body does; the name keeps at most 384px, so its facts sit beside it and
the end stays at the right edge. A row's name and its line are 2px apart, as the kit's two-line rows are; every row
with an end is one height, 40px, with its ⋮ or without. With no `columns` it draws no headings, only its rows;
`headings={false}` hides the headings on screen where the part's own heading names the list, and assistive
technology still reads them. Peek's, Ship's and Leaf's Explore pages drew this by hand, class for class, and cut
names to two letters in a narrow window. Additive: no caller yet.

**ActivityLine** (new): one thing that happened, in a menu row's look: the mark beside the first line, who, what they
did and when; where, and the words, under it. A link or a button. Peek drew it twice by hand. Additive.

**PageHeader** takes `button`: one button with words (or two given together, such as a team's Follow and Join),
8px before the page's own buttons; several things given to `after` sit 8px apart.

**CollapsibleSection**, **NavTreeSection** and **NavTree**'s groups take `count`, drawn as SectionHeader's beside the
title; **NavTreeSection** takes `menuLabel`. "Other teams · 2" was typed into the title. Additive.

**ContainerHeader** and **DialogShell** take `back`: a dialog's way back is the bar's own arrow, whole. Add members drew
its back button inside the title's box, which clips, pulled 8px out by a negative margin, so its fill and focus ring
were cut off. Moves, with no change by their callers: **MembersDialog**'s and **WhoFollowsDialog**'s Add view, in every
app that opens Members or Who follows.

**Button**'s page gains a line: one action, two weights by where it is (Join outlined on a list's rows, primary on a
place's header).

## 0.117.0 — 2026-11-16

**WhoFollowsDialog** takes `self`, the viewer's own Join or Leave, as **MembersDialog**'s: Leave on their own row, first
in its group; with no row of their own, Join or Leave on top beside "Add someone" (Katerina, 15 November, on the
navigation prototype: "of course I need to leave"). Its group headings are **SectionHeader**s with their `count` beside
the title (her 7 October rule) in place of "All · 1" typed into a SectionLabel, and "Nobody" now starts on the same
line as the headings and the faces: it sat in a 20px box of its own on top of EmptyState's own 8px, measured 29px
against 21px (Katerina, 15 November). The text reads "All1" where it read "All · 1"; no app's test reads it.
Caller: Peek's `src/components/PlaceFollow.tsx` (no change needed; pass `self` to offer Leave in the dialog).

**MenuItem** takes `leadingAt`, `'center'` or `'top'` (beside the first line). A default-size row with a `description` now draws its
icon beside the first line rather than centred between the two lines (Katerina, 16 November: "an icon centred between
two lines belongs to neither"); a tall row, whose leading is a face, stays centred; a row whose `children` run to two
lines passes `top`. Story Menu/TwoLines. Moves, with no change by their callers: **FollowSwitch**'s three
levels and its "Back to … default" row (Peek's `src/components/PlaceFollow.tsx`), and the `[` link menu's rows that
carry a summary (`ComposerTriggers`, in every app's editor). The `@` rows are tall and do not move.

**NavItem**'s ⋮ menu and **SectionHeader**'s menus open toward the page: their left edge under the button, spreading
right over what a sidebar sits beside, where they hung from the button's right edge and spread back over the list and
the rail (Katerina, 16 November: "why does the menu not open on the other side?"; Base UI flips only when a menu would
not fit, so the side was ours). At the screen's right edge Base UI shifts one back in, as before. Moves, with no change
by their callers: Peek's topic, team and people rows (`src/components/views/FileTreeView.tsx`,
`src/components/ui/PersonItem.tsx`) and its section headings' sort and ⋮ menus. Ship and Leaf draw no row menus.

## 0.116.0 — 2026-11-13

**UnreadDot** takes `tone`: `'reaction'`, a reaction to you, draws the disc in the warning colour (the urgent mark's;
named for what it is, so Katerina can change the colour); `'blue'`, the default, is the dot as before. A dot that is
not quiet now says its tone in `data-tone`, `blue` or `reaction`, beside `data-unread`. **NavItem** takes `unreadTone`,
passed to its dot (`urgent` still draws the badge instead), and `onPreviewOpenChange`, told when its `preview` card
opens and closes. **PreviewCard** takes `onOpenChange`: once per open and once per close, whether a pointer, keyboard
focus or a tap opened it, and `false` once if it is unmounted while open. Peek draws a sidebar row's dot for a
reaction to your message, blue winning when a row has both, and counts the reactions the card listed as seen on the
`false` that follows a `true`, when you leave the card (ACT-7; the activity indicator prototype Miky approved on 10
November). The PreviewCard page now says focus on a link inside the trigger opens it too, which was already so.
Additive: nothing changes for a caller that passes none of them.

## 0.115.1 — 2026-11-13

**FollowSwitch**'s Not following line no longer says "Nothing lights.": a message that names you still lights a place
you do not follow, so it now reads "Shows its own conversation. Lights only when someone names you." on a topic or a
space, and "Lights only when someone names you." on a team's chat (ACT-5; Miky, 13 November).

## 0.115.0 — 2026-11-11

**FollowSwitch**'s three lines now say what the place shows at each level and what lights its dot: Important reads
"Shows its own conversation. Lights for new conversations, replies in yours, and what names you on its files." (ACT-5;
the activity indicator prototype Miky approved on 10 November — he had read the old line as what the topic shows). A
new `files` prop, `true` by default, picks the words: a topic or a space lists files; pass `false` for a team's chat,
whose lines say only what lights ("Lights for every message"). **Breaking:** `offDescription` is gone, the words are the
switch's own. No caller passed it: Peek's `src/components/PlaceFollow.tsx` is the only one and it should pass
`files={!chat}`; Ship and Leaf do not draw the switch.

## 0.114.0 — 2026-11-11

**PreviewCard** takes `openOnTap`: on a touch screen a tap on the trigger opens the card and a second tap closes it
(a screen reader's double-tap too); a mouse or a pen still opens it by resting. **UnreadDot** takes `quiet`: the same 6px as a ring, not marked `data-unread`.
Peek draws both as the dot beside a page's title, which opens the page's list of what lit it (ACT-4; the activity
indicator prototype Miky approved on 10 November). Additive: nothing changes for a caller that passes neither.

## 0.113.0 — 2026-11-10

**NavItem** takes `preview`: a `PreviewCard` that opens while the row itself is pointed at, the ⋮ included, and never
while a row under it is. Peek puts what is new on a lit topic, space, team chat or DM in it (ACT-3; the activity
indicator prototype Miky approved on 10 November), where the rows of a topic's files hang under the topic's row.
With a preview the label draws no `tooltip`, so one hover stands up one surface. Additive: nothing changes for a
caller that does not pass it.

## 0.112.0 — 2026-11-10

**useShortcut**: a key that does something from anywhere on the page while its caller is on screen, in the spelling
`shortcutLabel` reads (`Mod-O`), taking the key from the browser. Peek binds Ctrl/Cmd+O on a topic's page to Add to
Open work with it (TOPI-7; the topics level-up prototype Miky approved on 6 November), the first app key after
search's Ctrl+K. `TopBar`'s Ctrl+K now goes through it, unchanged: Cmd or Ctrl, Shift let through. Additive.

## 0.111.0 — 2026-11-10

**CornerMenu**: the "…" that floats over a row's or a card's top-right corner in a list the person arranges, where
`AttachedCard`'s ✕ sits, taking no room. Its menu: Show as Row or Card (the look in use ticked), then Remove. Peek
draws a topic's files with it, as rows and cards, in place of the card's ✕ (TOPI-5; the topics level-up prototype Miky
approved on 6 November). Without `menu` it draws only its child: no "…" where the person cannot arrange the list.
Additive: `AttachedCard` and its ✕ are unchanged for every caller.

## 0.110.0 — 2026-11-10

`QuotedLine` takes `href` (and `external`): the quoted words become the way to where they are in their file. Peek and
Ship show a comment written on a few words of an issue in Leaf as those words, where they drew the whole paragraph,
and the paragraph card's link to that spot goes with them (ONE-12; Miky, 10 November). Leaf, which shows the page
beside its comments, passes none. Additive: nothing changes for a caller that does not pass it.

## 0.109.0 — 2026-11-09

A conversation that mixes several places can say which place each comment is on (TOPI-2; the Per-app prototype Miky
approved on 29 October). Additive: nothing changes for an app that does not pass it.

- **ConversationHeading**: the place's icon in the face's column and its name beside it, a button (`onOpen`) or a
  link (`href`) that opens the place, never the thread.
- **ConversationCard** takes `heading`: drawn at the top of the card, above the author, on a deleted comment too.
- ConversationLayout's story **Several places** draws one list of three places, light, dark and narrow.

## 0.108.2 — 2026-11-09

`CommentBox` takes `reply`: a box that answers a message. A send from it refused because that message was deleted
meanwhile now says "Not sent: this message was deleted, or you can no longer write here. Your text is back in the box."
A box that starts something new keeps ONE-4's "Not sent: you can no longer write here." (ONE-10, Miky's call on
9 November). 0.108.1 bundled the conversation release that reads the relay's refusal as a deleted message, but the box
still said "you can no longer write here" for every send. Additive: an app passes `reply` on its reply boxes.

## 0.108.1 — 2026-11-06

The comment box's "Not sent:" line names a reply refused because its comment was deleted meanwhile: "Not sent: this
message was deleted, or you can no longer write here." (ONE-10; found by /land's product review of peek#623,
ship#387 and leaf#112). The relay now refuses such a reply with "invalid: reply parent not found in this team", which
the bundled `@estiva-app/conversation` 0.33 read as "something went wrong, try again". The bundled copy is now 0.35.0.
No API change.

## 0.108.0 — 2026-11-06

How you follow a place, and who follows it, for every app (TEA-6; the Teams and following prototype Miky approved on
2 November, estiva-ui `concept/cross-app-navigation`). Nothing changes for an app that does not take them.

- **FollowSwitch**: one button before a place's title, drawn as its level, opening Not following, Important and All
  with what each lights, and "Back to <name>’s default" when `backTo` is given. Controlled: `level` in, `onChoose`
  out (`'off' | 'important' | 'all' | 'default'`, the choices `@estiva-app/conversation`'s `switchWrites` takes); it
  waits while the promise runs. Without `onChoose` it cannot be changed (an archived team's place).
- **LevelIcon**: the icon alone, for a list of places: dashed circle Important, full circle All, dashed with a plus
  for Not following; with `people`, the same as people, for a team's chat.
- **WhoFollowsDialog**: who a place lists, All then Important, counted, "Nobody" when empty, and "Add someone",
  which opens **MembersDialog**'s own add layer (Miky, 6 November: adding someone is the standard modal, not a
  per-row list). `initialView="add"` opens on it, for a menu's "Add someone…". The prototype's footer line and the
  per-row "Joins at Important" caption are left out.
- **MembersPill** takes `label`, the button's accessible name, for a pill that opens something other than members
  ("Who follows Item one: 4"). Without it, it still says "4 members".
- **MembersDialog** draws its rows and its add layer from the parts WhoFollowsDialog shares; nothing a person sees
  changes.

## 0.107.0 — 2026-11-06

A comment the app could not read, with no sign it was deleted, says "This comment can’t be shown." in its place
(SPEC §6.5's "not returned"; Miky, 6 November, ONE-9). `unseen` on **ConversationCard**, **PinnedComment** and a
**Thread**'s `start`: drawn as `deleted` is (its `about` kept, read-only, its replies stay), in its own words. An app
sets it from `@estiva-app/conversation`'s `Thread.state === 'missing'`, as it sets `deleted` from `'deleted'`.
With both set, `deleted` wins. `goneWords(deleted)` and `GONE_CLOSED` ("This thread takes no new replies.") are
exported: pass `GONE_CLOSED` as the box's `closed` under either thread, in place of the app's own sentence (Peek
`src/components/views/useFileConversationView.tsx:499`; Ship and Leaf, wherever they close a deleted comment's box).

## 0.106.0 — 2026-11-04

One set of words for a refused send, edit, reaction or file, the same in every app (ONE-4; the words Miky approved
at its kickoff, 4 Nov). The box and the cards now say every refusal in `@estiva-app/conversation` 0.33's plain words,
bundled here, and never the relay's. A minor: `reactionRefused` is gone, and an app should hand reasons over raw.

What each app does on taking it (all three, in the ONE-4 adoption PRs):

- **Pass every refusal as it came**, never a sentence of its own: `send`, `edit.onSave` and `upload` answer
  `{ accepted: false, reason }` with the relay's words, the error or the HTTP body (`reason` is now `unknown`), and
  `edit.refused` takes the same. Until it does, an app's own sentence is read as a refusal of its own: most come out as
  "something went wrong, try again", and an upload's as "Could not upload, try again" — so take this version in the
  same PR that deletes the app's words.
- **Return the reaction's answer from `reactions.onToggle`** — a fire-and-forget `onToggle` still compiles, and then a
  refused reaction says nothing at all — and drop `reactionRefused`: Peek
  `src/components/ConversationCard.tsx:291` and `src/components/ReplyCard.tsx:194` (and `src/lib/reactions.ts`'s
  store); Ship `src/components/conversations/ThreadCards.tsx:95–140`; Leaf `src/comments/CommentsColumn.tsx:478–499`.
- **Delete its own size check and upload words**: the box checks the server's limits as a file is picked.

### Changed

- **`CommentBox` says why in the same words in every app.** "Not sent: *why*. Your text is back in the box.",
  "Not saved: *why*." with "Your changes are still in the box." only while the box holds something, through
  `refusalReason`: "it is too long", "this message was deleted, or you can no longer write here", "you can no longer
  write here", "this team is archived", "too many at once, try again in a moment", "your computer’s clock is wrong;
  set it and try again", "you are signed out; sign in again", or "something went wrong, try again" (also for a
  thrown send or save, which said "try again in a moment"). A send refused as on a deleted message says "you can no
  longer write here": "this message was deleted" is an edit's or a reaction's. `SendAnswer.reason`, `UploadAnswer.reason` and
  `CommentBoxEdit.refused` take `unknown`.
- **A file's card says why it was refused** in `uploadRefusal`'s words ("Too large: the most is 10 MB", "This type
  of file can’t be added", "This file could not be read", "Too many at once, try again in a moment", "Sign in
  again", "You can no longer add files here", "Could not upload, try again"), where it said the app's reason, or "It
  could not be uploaded." when the upload threw. **`AttachmentCard`**: a failed file's note takes up to two lines
  where it was cut at the card's width, so the limit in "Too large: the most is 10 MB" is read without hovering.
- **A file over the server's limit is stopped as it is picked** (Miky, 4 Nov: the server's limits, in every app): a
  GIF over 10 MB, another picture over 50 MB, anything else over 100 MB is a failed card saying "Too large: the most
  is *n* MB", and `upload` is never called.
- **An edit holding nothing cannot be saved** (Miky, at /land of estiva-foundation#201): Save is off, and Enter does
  nothing, while the box has no words and no file. One whose words are gone but that keeps a file still saves.
- **`ConversationCard` and `ReplyCard` hold a refused reaction themselves.** `reactions.onToggle` may return a
  promise of the relay's answer (`ReactionAnswer`); a refusal is said under the reactions, "Not reacted: *why*.",
  until the next reaction on that card or until the card goes, and only the latest reaction's answer is said.
  **Removed:** `reactionRefused`.

### Fixed

- **The editor bundle can import a bundled package.** `build.mjs`'s editor plugin turned every `./` import into one
  from `@estiva-app/ui`, `@estiva-app/conversation`'s own included, the first time the editor imported it at run
  time; only this package's own files are now.

### Stories

- `CommentBox`: Refused, Editing refused and File failed pick what the relay or the server said in the controls,
  so every sentence can be seen; Editing, emptied and File too large are new. `ConversationCard`: Edit refused and
  Reaction refused pick the relay's words and press Save or a reaction.

## 0.105.0 — 2026-11-04

### Changed

- **`MoveDialog` says team by default** (TEA-8: every app says team where it said Folder, on the same day; record
  a-team-is-the-folder-and-is-called-a-team). `folderLabel` is "Team", `noFolder` "There is no other team it can be
  moved to.", the placeholder "Pick a team", and an unnamed one "this team". Prop names are unchanged. A minor, not a
  patch, so that no app on `^0.104` says team before its own release-day bump. The placeholder and the
  could-not-be-read line have no prop, so every app says team there once it updates, even one passing its own
  `folderLabel` and `noFolder` (Ship's Move to team, Leaf's Move). A team whose name is empty is now "This team"
  there too, where it was a sentence with no name. The MoveDialog, FormDialog and ArchiveDialog stories and pages say
  team too.

## 0.104.3 — 2026-11-04

Three fixes and two lines of docs from the review of Leaf's adoption (Katerina, 4 November). No prop changes: an app
takes this version and changes nothing.

What each app sees:

- **Peek and Ship**: a cut title stops 12px before its bar's buttons; a comment's head fades out before its strip
  when it reaches it.
- **Leaf**: the same two, and a delete or resolve question that opens clean after a refusal.

### Fixed

- **A refusal is said only in the question it answered.** After a refused delete or resolve and a Cancel, the next
  Delete or Resolve on `ConversationCard` and `ReplyCard` opened already saying "Could not … Try again.", before
  anything was pressed: the app keeps `deleteRefused` and `resolveRefused` in its own state and is not told the question
  closed. Each question now opens clean, and says the refusal once its own press is refused. Peek and Ship pass
  neither prop.
- **A cut title stops 12px before the bar's buttons.** `ContainerHeader`'s bar had no gap, so a long title, and a
  button after it, ran right up to the right group: Leaf's "Open" touched "Edited 2 hours ago", 0px apart. The bar now
  keeps 12px there, the gap between the right group's own parts. Every `Panel`, `ListColumn`, `PageHeader`,
  `DialogShell` and one-column `ConversationLayout` bar; a bar whose title fits does not move. A cut title is cut 12px
  sooner.
- **A comment's head fades out before its strip.** In a narrow card with a time in words and "(edited)" (Leaf's 360px
  column), the strip covered the end of "(edited)". While the strip shows, a head that reaches it now fades out over
  16px, ending 8px before it; nothing in the head moves. A head that ends before the strip is left as it is.

### Docs

- **`ConversationLayout`'s `bodyRef`** lends the comments' scrolling box in both layouts, not only in two columns.
- **One column filling a page's height** inside an app's frame: a `flex flex-col` parent, and `className="min-h-0
  flex-1"` on the layout, as Ship and Leaf do.

## 0.104.2 — 2026-11-03

0.104.1 was never published: its release job stopped at the tests, twice, before `npm publish`. This version carries
its fix (below) and nothing else that an app sees.

### Fixed

- **The `gates:status` tests no longer fetch this repository from GitHub.** The apps they make sit inside this
  repository, so status read it as theirs and fetched its origin, once or twice a test; on the release machine that took
  up to 20 s and three tests ran out of time. Git now stops looking at `node_modules` in those tests. Tests only.

## 0.104.1 — 2026-11-03 (not published)

### Fixed

- **`ResolveDialog` tries again after a refusal.** The refusal was the note field's `error`, which marks the field
  invalid, and an invalid field stops the form: after a refused resolve, Resolve sent nothing until the dialog was
  closed and opened again (found in Leaf's adoption, Katerina, 3 November: fix it). It is now the same error line in
  the same place under the note, drawn pixel for pixel as before, and Resolve tries again. Every app that resolves
  (Peek; Leaf from its adoption) gets it on taking this version; nothing to change.

## 0.104.0 — 2026-11-03

### Added

- **`MoveDialog` `check`** (type `MoveCheck`): one box under the choice that only some Folders ask. `label(folder)`
  gives its words for the Folder picked, or `undefined` to leave it out; `checked` ticks it at open; `onMove` gets
  `checked` only when it was shown. Peek's Teams (TEA-5) asks "Keep it a space in <team>" when a space moves to a
  team the mover is in. Optional: an app that passes nothing sees nothing change.

## 0.103.0 — 2026-11-03

What Leaf's comment column did by hand that the kit could not, before Leaf takes the one conversation (ONE-5), and two
rulings from Leaf's adoption page (Katerina, 3 November). New options are optional: an app that passes nothing new
sees nothing change, except the four lines under Changed and Fixed.

### Added

- **`CommentBox` `about`** (type `BoxAbout`): a strip above the box naming what the new comment will be on, the
  `about` the posted card will carry (a `QuotedLine`, the app's words for a block), on the inset fill, with ✕ in it in
  the app's words ("Comment on the whole page instead"). 36px tall, 8px above the box. Leaf's "On “words”" and Ship's
  block note were each made by hand. Not drawn on an edit or a closed box.
- **`deleteRefused`** on `ConversationCard` and `ReplyCard`, and **`refused`** on `ConfirmDialog`: why the last delete
  was refused, in the error line under the question while it stays open (`onDelete` answered `false`), as
  `ResolveDialog`'s `refused` is said under its field. Before, the question stayed open and said nothing.

### Changed

- **A deleted comment keeps its `about`**: what it was on stays above "This comment was deleted.", 4px over it, so its
  replies still read against their place (Leaf's column did; now every app). An app that passes `about` on a deleted
  comment sees it; before, the kit hid it.
- **`LinkChip`, for a link it can't open, says what a row and a card say**: "You can't open this file", "Couldn't load
  this issue", "You can't open this file in Peek", not "File not available". Leaf showed both wordings after taking
  0.102. One function writes them for row, card and chip.
- **`QuotedLine`'s `label`** (a part with no words: a block, a picture) is on the grey, not the page's yellow: the
  yellow means "these words are in the page", and a name is not. Words still in the page stay yellow, on a deleted
  comment too.

### Fixed

- **A long section title stays on one line**, cut short with "…": `SectionHeader`'s heading look (NavTree's groups,
  `CollapsibleSection`) let it wrap, so a Folder named by its id ran onto three lines and out of its 32px row
  (Katerina, 3 November, in Peek). Its quiet and row looks, and `NavItem`, already cut it. A title that fits is drawn
  exactly as before.

## 0.102.2 — 2026-11-03

### Changed

- **A link whose read failed** (the network, a busy relay) says "Couldn't load this issue", not "You can't open this
  issue": a failed read says nothing about access (Miky, 3 November; ALO-4). The app says so with `failed` on the
  unavailable `LinkState`, and on `LinkUnavailable`; an app that passes nothing new keeps today's words.
- **A link you can't open, to a file whose type has no name**, reads "You can't open this file in Peek", not "You can't
  open this Peek": the app is where the file lives (Miky, 3 November; ALO-4).

## 0.102.1 — 2026-11-03

### Fixed

- **A link you can't open, to a file whose type has no name**, reads "You can't open this Peek", not "You can't open
  this peek": 0.102.0 put any one-word noun in small letters, an app's name too. `linkStateFrom` now marks a noun that
  is the app's name (`named` on the unavailable `LinkState`, and on `LinkUnavailable`), and that one keeps its letters.
  Found by Ship's tests on the bump to 0.102.0 (ALO-4). Nothing changes for an app that passes nothing new.

## 0.102.0 — 2026-11-03

What an editor shows when two people changed one text at once, and what a link to a deleted file or one you can't read
opens on, from the approved story *Project changes* (Miky, 2 November; ALO-4). Optional: an app that passes nothing
new sees nothing change, Ship, Leaf and Peek included.

### Added

- **`DocumentEditor`'s asks.** `onCommit` may answer `DocumentAsks` (`{ value, theirs, mine, blocks, sinceOpened? }`)
  where the app merged a refused save by blocks and a block both people changed asks. The editor holds `value`
  unsaved, marks each block that asks with a bar as long as its words, and draws "Your version" beside it (under the
  block, outside the bar, at phone width) with Use mine, Copy and Dismiss. Nothing is saved until every block is
  chosen; the last choice saves after `theirs`. Leaving first saves nothing and calls `onLeftUnsaved`. `sinceOpened`
  adds "This page changed since you opened it." above the text. Text typed while the refused save was out is kept:
  in `value` where they did not change that block, and as your version of a block that asks, which a block they
  changed too then does.
- **`DocumentEditor`'s `merges`**: a newer save arriving while you are in the editor waits with no Load it line, and
  leaving saves yours to be merged onto it.
- **`DeletedNotice`**: `ArchivedNotice`'s card for a deleted file — "Deleted by … · date", and Restore for someone
  who may edit it, waiting for its answer.
- **`NoAccessNotice`**: "You can't open this …", with no title, on the page a link opens.

### Changed

- **A link you can't open, under a message** (`LinkRow`, `LinkCard`, `PartCard` unavailable): "You can't open this
  issue" in place of "Issue not available", and no Open button, since there is nothing for them to open. One card for
  that moment in every app, in the story's words (Miky, ALO-4's review, 3 November). `openIn` is still accepted and no
  longer drawn; Ship, Leaf and Peek need no change. A deleted one still says "Issue deleted".

## 0.101.0 — 2026-11-03

A dot on an icon button, for Ship's "Show comments" while its comments column is hidden and holds something new
(Katerina, 3 November: on the icon's corner, not beside it). Optional: an app that passes nothing new sees nothing
change.

### Added

- **`IconButton`'s `unread`**, so `ToolbarButton`'s too: the `UnreadDot`'s 6px disc centred on the 16px icon's
  top-right corner, so it reads as this button's and not its neighbour's, and ", new" after its `aria-label`, since a
  disc says nothing to a screen reader. The `UnreadDot` in its own 24px slot beside the button sat as near the next
  button as its own. The disc carries `data-unread-dot`, not `data-unread`, so a `SectionHeader` does not move the
  button into its dot's place.

## 0.100.0 — 2026-11-02

What Ship needs to take the one conversation and keep its own words and behaviour (Katerina, 2 November: yes to
these seven, for Ship's adoption). Six are small options; the seventh, a move for a file listed in more than one
Folder, needed nothing new. Each is optional: an app that passes nothing new sees nothing change, Peek and Leaf
included.

### Added

- **`RepliesRow`'s `newCount`**, and `ConversationCard`'s `replies.newCount`: how many replies are new. The chip says
  "2 new", the row's name says it too for a screen reader ("3 replies, 2 new, open the thread"), and the comment takes
  its new edge as with `isNew`. Given, it decides; 0 says nothing new. `isNew` alone still says "1 new", and the row's
  name stays the count, as Peek has it.
- **`ReplyCard`'s `noun`**: what the delete question calls a reply, as `ConversationCard`'s does. "Delete this
  reply?" and "Delete reply" by default; Ship's `message` asks "Delete this message?", answered by "Delete message".
- **`deleteLabel` and `moreLabel`** on `ConversationCard`, `ReplyCard` and `ConversationMenu`, beside 0.98.0's
  `menuLabel` and `editLabel`: Delete's words in the ⋯ menu ("Delete" by default; Ship's "Delete message"), and the ⋯
  button's name and tooltip ("More actions" by default; Ship's "Message actions"). On `ConversationMenu`,
  `moreLabel` names its own ⋯, drawn when no `trigger` is given.
- **`ConversationLayout`'s `below` in one column** (`threads="under"`), as two columns has it: under the comments,
  after "On deleted blocks" and "Resolved", at the column's foot, so with few comments it sits on the box, as a short
  conversation's last line does in Peek's two columns (Katerina, 2 November); with many it comes after them and
  scrolls with them. The comments still start at the top. Not while the comments are read. Ship's reactions note
  goes there.
- **`MenuItem`'s `disabledReason`**: a row shown but shut, saying why, as `Button`'s, `Select`'s and `LinkPickers`'
  do. Its words and its icon take the disabled colour (the arrow, not the hand, over it), and it takes no fill under
  the pointer or the arrow keys (Katerina, 2 November); the reason shows there instead, on hover and where the arrow
  keys reach it, as Base UI keeps a disabled row among them. A press runs nothing and the menu stays open. On a bare
  `MenuPanel` too. For Ship's Archive on an issue archived with its project.

### Changed

- **`MoveDialog`'s page says what an empty `from` does**, and tests pin it: a file not listed in exactly one Folder
  (none, or two after a move that half-worked) has no Folder held back, the ones it is in included, since moving into
  either takes it out of the other; a refusal keeps it open and Move again is the retry. Nothing is chosen for the
  person even so; `startIn` opens it on one, held steady by the app. Ship's Move to Folder passes `from=""` then, and
  filters its `folders` itself (only Folders with state); a private Folder stays offered and its refusal is said, as
  today. No new prop: it always behaved so.

### Fixed

- **A `Thread` under its comment, in one column, watches its replies for `seen`**, as the thread beside does: a reply
  is read once it has been on screen 1.5 seconds, half of it or 120px of a taller one, in a tab that is not hidden.
  Before, a one-column thread's `seen` watched nothing, and no reply was ever counted as seen. No app passed it yet.

## 0.99.0 — 2026-11-02

What Peek still built by hand, moved into the kit for every app (Katerina, 2 November, on the audit "What Peek still
makes by hand": B1, B8, B10, B14 and C1–C19). An app that passes nothing new sees nothing change, except: every
editor paints the words you select (Ship and Leaf showed the browser's own colour), and Cancel waits while a dialog
that sends a form is sending.

### Added

- **Where a conversation scrolls is the kit's** (two columns, `ConversationLayout threads="beside"`). It opens at the
  newest comment, follows what arrives only while the reader is at the bottom (within 80px), goes down to the
  reader's own comment as it is sent from the layout's `box` (a refusal leaves them where they are), and holds still
  while cards and pictures fill in. Peek's, moved: an app keeps no place of its own in `bodyRef` any more.
- **`ConversationLayout`'s `rememberAs`**: the conversation's own name (its address). Going back to it in this tab lands
  where it was left: at the newest if it was left there, else on the same comment, also when another conversation was
  still being read between, or it is read again under the same name (where its placeholders pulled the box is never
  taken for the reader's place). **`useLeftAt(name)`** says when the reader left it away from the newest, for the
  app's "New" line in `before`; taken again on each visit, also after nothing was shown between.
- **A thread opens at its newest reply** (`Thread`, beside), goes to each new `ReplyCard` drawn in it, and stays at
  the bottom while its cards fill in. A line of the app's own among the replies takes it nowhere. Another thread opens
  at its newest too, with or without a `start` id, its replies keyed by their own ids. A reply deleted moves nothing:
  a reader scrolled up stays where they are (Peek's thread went to its bottom then).
- **`useSeenOnScreen(key)`**, handed to `ConversationLayout`'s or `Thread`'s **`seen`**: which comments or replies
  have been on screen a moment (half the card, or 120px of a taller one, for 1.5 seconds, in a tab that is not
  hidden). What reads them. Peek's, moved.
- **`showInConversation(id)`** and **`showInConversationWhenDrawn(id)`**: a link to a reply or to a thread's comment
  scrolls it to the middle and flashes it in the accent's wash, fading over 1.8s (Peek's cited flash, moved, held
  still for a reader who asks for less motion). `false` when it is not drawn; the second waits for it, every 50ms, up
  to 3 seconds, and stops (`false`) when a newer show is asked for: the reader's last link is the one that lands.
  `{ comments: true }` looks among a layout's comments too.
- **`ReplyCard`'s `id`**: on the card as `data-reply-id`, what a link shows and what `Thread` watches. An app draws no
  wrapper of its own round a reply to carry it.
- **`at`** on `ConversationCard`, `ReplyCard` and `PinnedComment` (a `Thread`'s `start.at`): its moment, in ms. The
  time then says the exact date and time under the pointer, in the reader's own way. A time that is a link says it,
  then the link's words ("… · Link to this"). A moment that is not a number draws the time as with none.
- **`ConversationLayout`'s `aside`**: what the 384px column holds while no thread is open, the page's own panel (an
  overview). The column now catches what throws in it ("Something went wrong in the thread panel."), and the comments
  stay. A thread that threw is let go once it is closed or another opens: each thread is drawn afresh in the column.
- **A comment's `thread` may be a function**, called only while it is the open one: for an app that builds only the
  open thread.
- **`ReactionHorizon`'s `keepRoom`**: while older comments are still read and the whole read will need the line, its
  room is kept, unseen, so nothing moves when the rest lands.
- **`useRememberedOpen(storageKey, fallback)`**: open or closed as this
  browser remembers it, the memory `CollapsibleSection`'s `storageKey` keeps,
  in the same words, known on the first draw. For a fold whose rows are read
  only once it opens (Peek's Folders): hand the pair to `open` and
  `onOpenChange`. `fallback` decides until the reader does, and stays live;
  only the reader's choice is remembered. `CollapsibleSection` keeps its
  memory through it, unchanged.
- **`NavTree`'s `selectedGroup`**: the group a link led to, a folder's own
  link. Each time it names a new group, the group opens, closed by hand too,
  and the column scrolls to it at once. It marks nothing. It is remembered
  open as a click would be, open already or not, so it stays open when the
  reader goes on to a row in another group (Peek's own). A group the app draws
  itself is found by its `NavTreeSection`'s `id`, and told through
  `onOpenChange` when the app holds it: nothing more to pass. `openFor` is
  unchanged: a group open only for its current row is never written down.
- **`NavItem`'s `onPlainClick`**: a row the app opens its own way, beside the
  list or in place, runs it on a plain click only; the link is not followed,
  and `navigate` is not called. Ctrl, Cmd, Shift, Alt and the middle button
  stay the link's, a new tab.
- **`isPlainClick(event)`**: the test every link part makes before it keeps a
  click in the app (the main button, no Ctrl, Cmd, Shift or Alt), for an app
  that still handles a link's click itself.
- **`EmptyState`'s `scope="rows"`**: the section line in place of a sidebar's
  rows, in a row's inset (8px in, 4px over and under), so it starts where a
  row does. `NavTree` says its own lines with it, pixel for pixel as before.
- **`NAV_TREE_PENDING_MS`** (2s), how long a pending group waits.
- **`FormDialog`**: a dialog that sends a form. The words and fields you give
  it, then Cancel and the button that sends it (`submitLabel`, `busyLabel`
  while it sends, `ready` for when there is enough to send). While it sends,
  the fields and both buttons wait; a send that went through closes it, and an
  answer of `false` (or a throw) keeps it open. Closed with Escape or the ✕
  while it sends, `onClose` is not called again when the send goes through.
  What Peek's Archive, New folder, Move and Start a topic each wired by hand,
  with their look.
- **`MoveDialog`**: Peek's Move, in the kit. The Folder first, then what it
  goes under there, read when the Folder is picked (`placesIn`), once; only
  moves that do something are offered, and nothing is chosen for the person
  but the top, when asked (`startAtTop`). The app passes its words
  (`description`, and `heading`, `folderLabel`, `noFolder`, `topLabel` where
  they differ) so Leaf's and Ship's moves can use it too.
- **`ArchiveDialog`**: Peek's Archive question, in the kit. What goes with it,
  counted, what stays visible elsewhere, and an optional resolution. The app
  passes the apps it goes out of (`apps`) and its last line (`getBack`).
- **`ConfirmDialog`'s `alternative`**: a third, safer answer — "Archive
  instead" — drawn after the words under its sentence, as Peek's delete
  question has it. It waits while the confirm runs, as Cancel does. Its type,
  `ConfirmDialogAlternative`, is exported.
- **`EditableText`'s `manner="buttons"`**: the text with a button beside it
  ("Rename", or `addLabel` with a plus while it is empty), then a field with
  Save and Cancel, and what happened said under it. `onCommit` may answer an
  outcome (`{ kind: 'error' | 'warning', message }`); `required`, `clean`,
  `draftNote`, `fieldPlaceholder` and `defaultEditing` are for it. Escape
  abandons the edit and nothing else. Peek's Details, drawn exactly: an empty
  value shows its `placeholder` as the kit's empty line for one part of a page
  (`EmptyState scope="section"`, 12px, muted), Peek's "No summary yet.".
- **`ChipInput`'s `single`**: a field that holds one, an owner, say. A later
  pick replaces the chosen one rather than adding a second.
- **`EmptyState`'s `action` on a `section`**: the one thing to do about it, at
  the end of the line, the package's Button, muted. A part that could not be
  read says so as the empty line beside it does, with its Try again.
- **`ConversationPlace`**: above a conversation shown away from where it was
  said, how it is related and where — a neutral `Chip` with the app's words
  (`relation`, "Mentioned in") and the place's name beside it (`place`, cut to
  the column), the card under them as `children`, 4px below. A place not
  named yet is drawn as nothing, never a placeholder. Peek's Activity row,
  moved as Peek draws it: pixel for pixel the same in Signal. Ship keeps its
  own "Mentioned in" line until it takes this.
- **`DocumentField`** (`@estiva-app/ui/editor`): a document written in a form —
  a description filed from a form. `DocumentEditor`'s blocks, marks, `[`, `@`
  and `/` (no Table, no upload) in a field's box, the same fill, edge, corners,
  hover, focus and height as a `Textarea` of three rows beside it. It is the
  form's: every edit goes to `onChange` as it is typed (`''` once emptied),
  nothing is saved on leaving, and Ctrl/Cmd+Enter sends the form around it. A
  value from outside (a prefill) loads as the document it is; its own edits
  coming back late are never loaded over newer typing. While the form sends,
  nothing can be written in it, as in the fields beside it (its look stays).
  Peek's `ProseField`, moved, on the kit's grammar and the kit's field look.
  It reads the form through **`useFormBusy()`**, now exported from the main
  entry for the editor's bundle: the kit's own wiring, which an app never
  needs. A document of nothing but spaces and blank lines is handed back as
  `''` too, so a required field is missing, as Peek's `ProseField` had it; a
  link or a picture among the spaces is something.
- **`Card`'s `onPress`**: a card that opens what it stands for on a press —
  anywhere on it but on a button, link or field inside it, never on a menu it
  opened (outside it in the page), a double click or picked words — and from
  the keyboard: Tab stops on it, Enter or Space opens it. `ConversationCard`'s
  press, now every card's; `ConversationCard` uses it, unchanged.
- **`AttachedCard`'s `remember`** (`{ memory, id }`, the app's
  `cardShapeMemory` and the card's address): the card measures itself, notes
  its shape and height (again 500ms after a resize settles; a card measured at
  0, not on screen, keeps the height it had), and while it loads next time
  holds that height and draws its placeholder in that shape, so nothing around
  it moves. Peek's and Ship's `MessageCard` did this by hand, with these
  timings. Without `remember`, nothing changes.

### Changed

- **A two-column conversation opens at its newest comment, and a thread at its newest reply**, in every app. Before,
  the kit opened both at their oldest and left the rest to the app (only Peek uses them, and did it by hand).
- **`ConversationLayout`'s two-column `bodyRef` and `onBodyScroll`** only read the box now: the layout owns where it scrolls.
- **A `NavTreeSection` still `pending` after 2 seconds opens on the skeleton**
  by itself, until its rows are in (Peek's Folders' own timer, moved in). Only
  Peek passes `pending`; Ship and Leaf see nothing change.
- **Cancel waits while a form dialog sends** (decided once, for every form
  dialog). Nothing can stop a send under way, so a Cancel then would close
  over a write still running, and its answer would have nowhere to land.
  `ResolveDialog` waits so now; `ConfirmDialog` and Peek's Archive already did.
- **`ResolveDialog` is a `FormDialog`**: a resolve that went through closes it
  (through `onCancel`), and Cancel waits while it resolves. It looks the same.
- **`estiva/no-field-outside-a-form` counts `FormDialog` as a form**, as it
  counts `Form` and `CommandPaletteForm`: a field drawn in one needs no escape.
- **Every editor paints the words you select in the selected colour**
  (`bg-selected`): `CommentBox`, `DocumentEditor` and `InlineText`, as the
  selection strip's kept selection paints them. Peek painted it itself (its
  `.tiptap ::selection` rule), so nothing changes there. **Ship and Leaf**
  showed the browser's own selection colour in their editors: when they bump,
  selected words take their theme's `bg-selected` — Ship's accent at 16%, Leaf's
  light grey `#e5e5e6`.

### Fixed

- **`ConfirmDialog` closed with Escape or the ✕ while its action runs** calls
  `onClose` once: before, it was called again when the action went through.
- **A comment box closed from the start builds no editor** to say why
  nothing can be written: the lock line alone, drawn exactly as before. A box
  that was open and is closed keeps its editor, and what was written in it, for
  when it opens again.

## 0.98.1 — 2026-11-01

Two things an independent review of Peek's adoption found (Katerina, 1
November: fix both).

### Fixed

- **A comment that opens on a press is reached by the keyboard.** Tab stops on
  the `ConversationCard`, which shows its strip (Reply, React), and Enter or
  Space opens it. A key in a link, button or field inside it stays theirs.
  Before, a comment with nothing focusable in it (no replies, no link) could
  not be opened without a pointer; in Peek, another app's comment with no
  replies, which had a "Reply" button before the kit's card. Every app's
  pressable comment gains the Tab stop.

### Added

- **`ReactionHorizon`'s `noun`**: what the app calls what is said, in the
  plural ("messages" in Peek). "comments" by default, as before.

## 0.98.0 — 2026-11-01

Peek taking the one conversation (Katerina, 1 November: "keep what the apps
show; only the highlights go"). Everything Peek needed to draw its messages,
replies, threads and pages with the kit's parts and change nothing for its
reader, and one fix she asked for in every app: nothing folds.

### Changed

- **Nothing folds, in any app.** A resolved comment whose thread was closed
  folded to its first line, without its cards, files or reactions; where an
  app draws its words in a box of its own (Peek), the words went too. Now a
  resolved comment keeps everything, with "Resolved" by the time and "Person
  two → the note" above its replies. Ship and Leaf see it when they bump.
- **`ConversationMenu`**: Delete stands apart from Edit, after a line, as a
  destructive row does.
- **`deleteNote`** on `ConversationCard` and `ReplyCard` now replaces all the
  kit's words under the delete question, "It is deleted for everyone." and
  how many replies stay, so an app that says its own (Peek: "Its 2 replies
  are separate events and stay.") is not followed by the kit's. `null` says
  nothing there. No app passed it before.
- **`ConversationLayout`, two columns** (only Peek's file page and DMs use
  them): a short conversation sits on its box, as a chat does, the room it
  leaves above it. If the column throws, its name stays with the message, as
  a Panel's does, and the thread beside it stays.

### Added

- **A card's words, the app's own** (all optional; without them the card reads
  as before): `ConversationCard`'s `noun` ("Delete this message?" in a direct
  message); `menuLabel`, a heading over the ⋯ menu's rows; `resolveHint`, the
  key that resolves from the app's box; `editLabel`, Edit's word; `menuAfter`,
  the app's own rows after Edit; `timeLabel`, the tooltip on a time that is a
  link ("Link to this message"). `ConversationMenu` takes `label`,
  `resolveHint`, `editLabel` and `after` the same way.
- **`Thread`**: `empty` (what an empty thread beside says, words or the app's
  own `EmptyState`; `null` for nothing, for an app whose thread stood silent,
  so it never flashes "No replies yet." while it reads), `closeLabel` (Close's name for a screen reader, "Close thread";
  its tooltip still says "Close") and `start.id`, put on the pinned comment as
  `data-thread-start` for a link that names it.
- **`ConversationLayout`, two columns, for an app that keeps its own list**:
  `bodyRef` and `onBodyScroll`, the comments' scrolling box, so the app keeps
  its own place in it (where it was left, its "New" line, following what
  arrives); a comment's `day`, a line naming each day's stretch that stays at
  the top while its stretch scrolls; a comment's `before`, a line just above
  it (the app's "New" line); `below` (a `ReactionHorizon`, not while the
  comments are read) and `top` (an `ArchivedNotice`, at the top however few
  the comments); `empty` takes the app's own `EmptyState` or `null`; `title`
  names the column in the message if it breaks. Storybook: Conversation/ConversationLayout,
  "Two columns, days" and "Two columns, archived".

### Fixed

- **An agent's face on a link card**: the face of whoever made the file
  ("Updated 3d ago" on a document's card) and the people in an owner picker,
  so an agent picked as owner, showed initials; they are the robot now, from
  the profile's `bot` (0.97.0 missed these two).

## 0.97.0 — 2026-11-01

Katerina, 1 November: an agent's face. Agents answer in every app, and each
showed a letter on a colour, as a person does ("C" for "Claude (steered by
…)"). Now an agent's face is a robot on lime. An app sees it once it passes
the profile's `bot` to the faces it draws; until then nothing changes.

### Added

- **`Avatar`'s `bot`**: a robot on lime in place of the initials, for a
  profile that says it is an agent (NIP-24's `"bot": true`, which Estiva ID
  publishes for every agent). Its picture still wins; if the picture fails,
  the robot shows. Take it from the profile, never from the name. The robot
  is Remix Icon's `robot-2-fill`, one path in the package (Tabler has no solid
  robot), drawn at 5/8 of the tile so it reads at 16px. Lime is the same in
  every theme, on the initials' light and shade; no person's colour is near
  it, nor the urgent mark's yellow. Storybook: People/Avatar, "Agent" and
  "An agent" on its page.
- **`bot` wherever a face is drawn**, passed on to the face: `Person`,
  `PersonTrigger`, an `AvatarGroup` member (so `MembersPill` and the replies
  row), a `MembersDialog` member and candidate, a `MentionPerson` (the
  mention menu), a `ConversationPerson` (a comment's, a reply's and a pinned
  comment's author), and the link parts' `LinkedPerson`, `PickerOption` and
  `LinkedProfile` (`linkedFrom` carries it from the profile). Storybook:
  People/MembersDialog "With an agent"; the mention menu lists an agent.

## 0.96.0 — 2026-11-01

Katerina, 28 October to 1 November: one conversation in every app. Peek's
comments, replies and threads move into the kit, with the looks she picked,
so Ship and Leaf draw the same conversation in their own colours. An app sees
none of it until it uses the new parts; what it sees on taking this version
is under **Changed**.

### Added

- **The conversation** (Storybook: Conversation). Peek's parts, moved and
  made one for every app:
  - **`ConversationCard`** and **`ReplyCard`**: who, when, "(edited)", the
    words, files, reactions, the replies row, the strip on hover (React,
    Reply, Resolve, ⋯) and the ⋯ menu (Resolve or Reopen, the app's rows,
    Edit and Delete on your own). It asks before it deletes, opens the
    Resolve dialog (`resolveRefused` says there why a resolve was refused),
    holds its edit box or lets the app hold it. A press anywhere on it opens
    its thread; a double click or a drag that picks words does not. No fill of
    its own at rest. New or urgent: the dot or the urgent mark, and the edge
    in the theme's outline colour. **Resolved is folded** (Katerina, 1
    November): "✓ Resolved" by the time, "Person two → the note · time"
    above the replies row, a 2px line from the face down to it; while its
    thread is closed, the words fold to their first line, without files or
    reactions, whatever box the app draws its words in. What it is about (`about`, a `QuotedLine`) stands under the
    name, above the words.
  - **`ConversationLayout`**: where the cards sit, two columns (the thread
    beside, 384px) or one 384px column (the thread under its comment, the
    two one card). It owns opening: a press anywhere on a card, its replies
    row or Reply opens its thread, a second press closes it in one column;
    the comment never moves as it opens, and the thread's box takes the
    caret. In one column, `resolved` items wait closed under "Resolved" and
    `gone` ones under "On deleted blocks", at the end, as Leaf's column has
    them.
  - **`Thread`**: a comment's replies and the box, in the right column
    (pinned comment, "Replies", Close, "Resolved") or under its comment.
  - **`RepliesRow`**, **`ResolveDialog`**, **`QuotedLine`** (the words in the
    page's highlight; "Changed since", "Deleted from the page"),
    **`PinnedComment`**, **`ConversationActions`**, **`ConversationMenu`**,
    **`MetaText`**, **`EditedMarker`**, **`UrgentMark`**,
    **`ReactionHorizon`**, **`SkeletonConversation`**, and `caretOnOpen`.
- **`PageHeader`**: the bar at the top of a page, with a place for its icon,
  lock, title, counts, when it last changed, members and buttons.
- **`Panel`'s `header`**: a page's own bar, a `PageHeader`, in place of the
  panel's, for a panel that is the page (Peek's file pages, Leaf's
  documents).
- **`ArchivedNotice`**: the card on an archived file, which Peek, Ship and
  Leaf each drew.
- **`useSidebarFold`**: a folded sidebar stays folded on this browser, opens
  for a file reached by a link, and opens folded in a narrow window.
- **`Divider`**: a node as `label`, `look="section"` between stretches of a
  list, `sticky` while it scrolls.
- **`LinkPickers`'s `disabledReason`**: the pickers shut, saying why on
  hover (an archived file).

### Changed

What an app sees on taking this version, before it uses any new part:

- **The sidebar fold, in every manner** (Katerina, 31 October). With
  `onNavOpenChange`, `AppShell` draws the fold in the floating manner too, and
  folding slides and fades in 300ms, as Peek's rail did; folded, nothing in
  the navigation can be reached. An app that passes no `onNavOpenChange`
  (Peek today) sees nothing new. `ListColumn` closed is also out of reach
  once it has faded.
- **`TopBar`**: with a menu button over a Sidebar (solid and inset: Ship,
  Leaf), the bar starts 14px in, not 20px, so the button's icon lines up
  with the rows under it.
- **Resolve** (`Button` and `IconButton` `resolve`): outlined, green when
  pointed at, in Ship and Leaf too, as in Signal. They drew it filled.
- **The comment box is a field**: the field's fill and edge. In Signal and
  Ship those are the colours it had; in Leaf its edge is darker (below).
  "Enter to send · Shift+Enter new line" shows in every theme, not only
  Signal. The edit box writes no keys under it (Cancel and Save say it) and
  has no Signal glow; its edge darkens on focus, in Leaf to the focus colour.
- **`IconButton` `primary`, disabled, in Leaf** (the comment box's Send while
  the box is empty): no fill, its icon in the muted colour, so it still reads
  on the box's grey.
- **`Card`'s `attention`** (a new or urgent card): the edge in the theme's
  `-outline` colour, not the `-muted` fill, which read near black in Signal
  and not at all in Ship (Katerina, 31 October). Peek's new and urgent cards
  draw it today: their edge goes from 11% to 30% of the cyan or the amber.
- **New and urgent edges as strong as Signal's** (Katerina, 1 November):
  Ship's `--accent-outline` at 64%; Leaf's `--accent-outline` at 52% and its
  `--warning-outline` in its own warning, #967000 at 52%. Read only by
  `Card` attention, `RepliesRow` and Signal's chips.
- **Leaf's greys and fields** (Katerina, 31 October): fields take the
  comment box's grey (`--bg-field` #e9e9ea) with a 2:1 edge
  (`--border-field` #b2b2b2) and no shadow; `--border-strong` #909090 (a
  field pointed at, an unticked checkbox, and wherever Leaf draws the strong
  edge: a link card's edge and its dividers, a scrollbar, a key, editable
  text at rest, a card's edge on hover); `--text-muted` #818285. Every field
  in Leaf changes; the Leaf theme work continues after this release.
- **`Select`** is always controlled: held by a reason it shuts, even when it
  was open, and stays shut once let go, with no warning from Base UI when the
  reason goes.
- **`NavItem`**'s urgent mark is the exported `UrgentMark`, the same look.

## 0.95.0 — 2026-10-31

Katerina, 31 Oct: a part's "Open in Leaf" button said again what its title
does. The title already opens it, in the app it lives in.

### Removed

- **`PartCard`'s `action`** (breaking): the "Open in …" button under a part's
  blocks. Its title is the way to it: a path of the app's own opens in place,
  another app's address in a new tab. `maxHeight` still cuts a long part behind
  Show more. Peek, Ship and Leaf each passed their own button; they stop with
  this version.
- **`ShowMore`'s `action`** (breaking): the button beside Show more, there for
  the part's "Open in …" alone. No other caller in the kit, Peek, Ship or Leaf
  (`origin/main`, 31 Oct). Its stories `WithAnAction` and `ShortWithAnAction`
  go with it; `PartCard`'s `WithItsWayOut` story is now `Long`.

### Changed

- **Not available: its way out is the kit's `Button`.** A row, card or part
  that is not available keeps its one way to where it may still open, since it
  has no title to click. It was a text link with a typed arrow ("Open in Ship
  ↗"). It is now a small `Button` with an open-out icon and the word "Open",
  a link to a new tab, the app in its name and tooltip ("Open in Ship"), as
  Peek's file header has it (Katerina, 31 Oct). An app test that reads the
  row's text reads "Open" now; one that finds the link by its name still finds
  "Open in Ship".

## 0.94.0 — 2026-10-30

Katerina, 30 Oct: a file opened from another app's card, in a new tab, sat
marked inside a shut Folder. Opening a file now shows where it lives, in every
app's sidebar.

### Added

- **NavTree opens onto the current row.** Each time `selected` names a new
  row, its group and every row above it open — a group closed by hand too —
  and the column scrolls to it once they have slid open. Nothing is closed for
  it. Once per row: closed again, they stay closed until another row opens. A
  group opened this way is remembered open under `storageKey`, as a click
  would be.
- **`selectedParent`**: the row the current one sits under, while the tree
  does not draw the current one — its rows are read only when it opens, or it
  is not a row in this tree. The tree opens onto that row and opens it, so its
  rows are read, and marks nothing for it.
- **`openFor`** on `CollapsibleSection`, `NavTreeSection` and `NavItem`: the
  current item, when it sits inside. The section or row opens each time it
  names a new one, as a click would. For groups an app draws itself; `NavTree`
  passes it to the groups and rows it draws.

### Changed

- `NavTree` draws its title and groups inside one `display: contents` box, so
  it can find its current row. It lays nothing out: the groups are still the
  column's own children for its gap and spacing.

## 0.93.0 — 2026-10-30

Katerina, 30 Oct: Undo on Peek's Screener Dismiss and Later, and a Sort menu on
Open work.

### Added

- **A toast says when it closes.** `showToast({ onClose })` is told once,
  however the toast closes: its timer (which pauses while pointed at), its
  action, a swipe, Escape or `dismissToast`. An Undo that holds a write until
  the toast goes writes there, with no timer of its own.
- **A section heading's action can open a menu.** A `SectionAction` takes
  `menu` in place of `onClick`: its button opens those items, a Sort or a
  filter, and the row stays lit while it is open. `NavItem`'s `action` is still
  a button that runs `onClick`.

## 0.92.1 — 2026-10-30

Katerina, 30 Oct: "Open" into another app is the kit's own Button with a real
icon, in Peek and Leaf, in place of a text link with a typed arrow.

### Added

- **A Button can be a link.** `href` draws an `<a>` with the button's look, so
  a modified click, a new tab and "copy link address" work, and a router app's
  `navigate` (AppProvider) moves in place, as `IconButton`'s `href` does.
  `external` opens another site or another app in a new tab, with `noopener
  noreferrer`, as `Link`'s does. A link cannot be disabled: with `disabled`,
  `disabledReason` or a busy Form it is the button again, and says why.

## 0.92.0 — 2026-10-30

Katerina's widget review, 30 Oct: how link widgets work in Peek, Ship and Leaf,
64 findings decided; this is the kit's share.

### Changed

- **A link in a document previews when the caret is not on its line.**
  `ReferenceNode` takes `editingLine`: a link's view is told `editing` only
  while the caret is on its line (its textblock, between hard breaks) and the
  editor has focus. `DocumentEditor` sets it, so a page that is always
  editable (Leaf's, Ship's description) still previews every link its writer
  is not working on. Callers that read `editing`: leaf `src/document/PageLink.tsx`,
  ship `src/components/editing/descriptionLinks.tsx` (both `preview={!editing}`,
  and `editing && focused` for a card's words, which the review drops: a card
  keeps its pickers while the text is edited).
- **A click on a card's own link follows it while a document is edited**: its
  title opens the file, its count the conversation. Only a click on the card's
  empty space opens the Show-as menu.
- **A press on a card's picker keeps the caret where it was**, so the picker
  opens while the text is edited: Leaf's mousedown fix (`PageLink.tsx`) and
  Ship's (`descriptionLinks.tsx`) move into `ReferenceNode`'s view, for every
  app. The record a-card-changes-what-a-files-app-shares said a card's values
  are words while the text is edited; Katerina decided against it.
- **The menu offers Open only when there is something to open**: the link the
  app drew, or its URL. A person, and a link still loading or not available,
  have none; a menu left with nothing does not open.
- **One chip look in every box.** `CaptionedReference` takes `view`, and
  `CommentBox` passes its `referenceView`: a `[` pick, and a draft opening with
  one, draws as the app draws its other links (the kit's `LinkChip`), told it
  is being edited. A click on a link in the box stays in the draft, a chip's
  (a `ReferenceNode` with no menu, being written) as the card's.
- **The card in the box follows no click**: in a box being written in
  (`inTheBox`), a card's title, its count, its items and a quoted person's name
  are words, and a part's title too. An app test that finds the card's title in
  the box by its link changes with it.
- **No card in a card.** An `AttachedCard` inside another draws only its card,
  with the outer one's ✕: the box wraps the card an app hands it, and Leaf,
  Ship and Peek hand it their `AttachedCard`.
- **Another site's address opens in a new tab** on a plain click, through
  `AppProvider` (`useInAppClick`), one that cannot reach back into the page, as
  "Open in …" does: another app's file never takes the reader out of the app.
- **A file whose type has no name is called by its app's name** (record
  a-file-is-labelled-by-its-type-not-its-app): `linkedFrom` sets `noun` from
  the type's noun, else the app's name, and `linkStateFrom` says "App not
  available" for an unreadable one, over the noun the address gave. The kind's
  own word is left for a link the app built by hand.
- **A row of words a person wrote is one line**: their face, their name, the
  words cut to fit, the time.
- **"Unassigned" is the silhouette**, in the owner picker, its list and as
  words: an option whose value is `''` is nobody, never the letter "U".

### Added

- **Deleted, apart from not available** (SPEC §13.6.1). A not-available
  `LinkState` takes `deleted`: "Issue deleted" in a chip, a row and a card, and
  no way out. `linkStateFrom`'s `unread` takes `deleted`, which the app knows
  from a trusted deletion naming the address. `LinkUnavailable` takes
  `deleted`.
- **A part's two missing states, and deleted.** `PartCard`'s `state` (now the
  exported `PartCardState`) takes `deleted` ("A part of this issue deleted"),
  `detached` ("This part was deleted") and `unaddressable` ("This part can't
  be shown", its words opening the whole file at `href`): the SPEC's words, in
  the not-available row.
- **The URL as written.** A not-available `LinkState` takes `url`: a link
  written as an app URL that cannot be shown stays that URL, a plain link, in
  a chip's, a row's or a card's place (SPEC §13.1, C21); "not available" and
  "deleted" are only for a `nostr:` reference. `linkStateFrom`'s `unread` takes
  `url`.
- **"Archived" in the meta line.** `Linked.archived`; `linkedFrom` sets it from
  an archived file, whose values already read as words.
- **Kind icons in every box by default.** Without `referenceIcon`, `[`'s rows
  wear the kit's icon for the kind each address names.
- **A pasted `nostr:` address becomes its link at once** in a box with a
  `referenceView`: a file (`naddr`) or a message (`nevent`, `note`). A person's
  stays text.
- **`cardShapeMemory(storageKey, { limit, firstDraw })`**, with `CardShape` and
  `CardShapeMemory`: the shape and height each card last drew at, per device,
  for its placeholder. Peek's and Ship's `lib/cardShapes.ts`, lifted for Leaf,
  beside `unavailableMemory`.

### Fixed

- **A comment count is said whole**: "1 comment", "3 comments — open the
  conversation". A screen reader heard the figure run into the noun
  ("3comments") and the plural for one. `noun` stays the plural; one is its
  singular. An app test that finds the count by its name matches the figure
  now (found by the Ship worker).
- **A file with no address is not a link to nowhere.** Another app's file with
  no https address had `href=""` on its chip, its row's and card's title, its
  items and its count: each is words now, and `ReferenceMenu` offers no Open
  for it (found by the Ship worker).

### Removed

- **The deprecated `ReferenceCards`, its story and its page** (breaking, in
  `@estiva-app/ui/editor`): the extension `ReferenceCards`, its hook
  `useReferenceCards` and the type `ReferenceCardSlot`, the card slot after a
  line that `LinkPlaces` replaced. No caller in Peek, Ship or Leaf (`origin/main`,
  30 Oct). What reads and writes a chip's card stays: `referenceAtSelection`,
  `referenceCardPlacements`, `setReferenceCard`, `setReferenceCardAt` and their
  types (`ReferenceMenu` writes Row and Card through them).

### Docs

- `LinkCard`'s page: any app drawing a card offers the file's shared actions
  (record a-card-changes-what-a-files-app-shares), words only where the reader
  can't act.
- `LinkChips`' page pairs it with `LinkPlaces` and `ReferenceMenu`.

## 0.91.2 — 2026-10-30

Katerina, 30 Oct, on the see-through card in 0.91.1.

### Changed

- **A link card's pickers are see-through, as the card is.** `Select` takes
  `fill`: a form's `field` (default), or `wash`, one step over a see-through
  card. A link card's status and owner pickers use `wash`: with a field's
  fill they read as dark holes in a card on a selected message, in Signal and
  Ship. Leaf's white fields stay white, raised on their shadow.

## 0.91.1 — 2026-10-30

Katerina, 30 Oct, on 0.91.0 live in Peek.

### Changed

Her look pass's open notes (Ship, "Katerina's look pass on the widget kit").

- **One wording for a link that is gone: "Issue not available"**, in the app's
  word for it, in a chip, a row, a card and a part ("A part of this issue not
  available"). The chip said "Issue, not available"; the rest "Issue — not
  available.".
- **A card's time beside its faces reads "Updated 2h ago", in italic**, as it
  does alone.
- **A person's words with no time have no "Open"**: their name is the link
  then, the only action word on a card gone.
- **An attached card's ✕ is named "Remove"**, not "Remove card". An app test
  that finds the button by its name changes with it.

### Fixed

- **A card with nothing for its footer draws no footer row.** A topic with a
  title and a summary alone drew an empty row under the summary, 36px of
  nothing (its hover preview most of all).
- **A part's way out sits under the quote bar, not beside it** ("the vertical
  line should not be covering the button"). `PartCard` takes `action`, the
  small button to where the part lives ("Open in Leaf"), and `maxHeight`, the
  height to cut a long part at behind Show more: it draws them on one row under
  the blocks, the quote bar beside the blocks alone. Peek and Ship put the
  button in ShowMore's row inside the blocks: they pass it to `PartCard` now.
  `ShowMore` takes `contentClassName` (on its content alone) and an `elevated`
  fade, for a part in a box being written in.
- **A card's conversation count sits on its title's line**, at the right, between
  its ring and its faces, as a row's does ("progress, comment, people"); alone
  there when the card has neither. The footer keeps the pickers, or who and
  when, and is not drawn for the count alone.
- **A card says when its file last changed, and who made it** ("no date no
  person"). `linkedFrom` fills `updated` from interop's `changedAt`, in the
  same words in every app ("5m ago", "2h ago", "3d ago", then the date) unless
  the app passes `whenOf`, and `authors` from the key the file's address is
  signed by, when the app's people name it and no owner picker already names
  a person. A topic's key is its relay's: it names nobody. A message's time
  is when it was written.
- **A card inside a message is see-through** (`Card fill="inset"`, the link
  card, row and part): the theme's wash, `bg-wash`, one step over whatever
  the message is drawn on, as an inline chip is. A solid fill was as light as
  a selected message's tint in Signal and Ship, and the card melted into it
  (Katerina, 30 Oct). `ShowMore`'s fade is a mask on the content now, so it
  ends in whatever is behind; its `surface` is ignored.
- **Cards and rows stop at 480px in a box being written in too** ("in the
  bigger compose box it's not looking good"); in a narrow box they fill it as
  before.

## 0.91.0 — 2026-10-29

One release for Katerina's review of the kit's Storybook on 29 Oct: where
things are, and her notes on the parts she found there.

### Changed

- **The Storybook is sorted by what a part is for** (Katerina, 29 Oct: "I am
  extremely lost in the estiva ui storybook… the writing experience needs its
  own"). Eleven headings — Start here, App frame, Page structure, Buttons &
  links, Forms & fields, Menus & windows, Status & feedback, People, Writing,
  Links & references, Conversation — each listing its parts A to Z, no
  sub-groups. Every story id changes with its title; the Introduction's "Where
  things are" table, the hand-written addresses and `registry.json` follow, so
  an app's `ui:find` prints the new links once it bumps.
- **`CardUnder` is `AttachedCard`, and it goes inside the box** (her notes 1,
  2 and 7, from the options she was shown). **Breaking:** rename the import,
  and drop `revealOnHover`, which has nothing left to say. Callers: Peek's and
  Ship's `MessageLinks.tsx`, Leaf's `CommentCard.tsx`.
  - `CommentBox` draws the card and the live parts inside the box, under the
    text after the files, in the send box and the edit box alike; nothing
    shows under the box any more (`data-box-under` stays, on their row).
  - In the box a card and a part sit on the files' fill, `elevated`, and a
    card's values read as words, not pickers, until it is sent. Apps change
    nothing: their box card is a `LinkCard`, which reads `inTheBox` itself.
  - The ✕ is a file's: the round one on the card's corner, from
    `AttachmentCard`, shown on hover or focus (while writing too; it always
    showed while writing before) and always on a screen that cannot hover.
- **A link in text starts with the link icon, with one underline under the icon
  and its words**, as Slack draws one (her note 8: "icon before but also
  underlined"; "I want the icon to be underlined as well like Slack does").
  It is `Link`'s `text` look, so RichText's links have it, and the editors'
  links (`LINK_CLASS`) wear the same `WEB_LINK_CLASSES`. A chip of an Estiva
  thing keeps its kind's icon and gains nothing. The browser's underline skips
  an icon, so the line is the link's own background, 1px of its colour; the
  icon is a mask on `::before`, so nothing is added to what is saved or copied.
- **The link widgets have a new look, C** (Katerina, 29 Oct: "Many things look
  unprofessional, messy, misaligned"; she chose it from seven, drawn side by
  side). A link and a file are one family: a link's kind sits in the 36px tile
  a file's type has (`TYPE_TILE_CLASSES`, written once for both).
  - **LinkRow**: the tile, the title and one line under it (the key and what it
    is: "ABC-2 · Issue"), and on the title's line the state or ring, the comment
    count (now on every row), then the faces at the far right. 48px, not 36.
    Words a person wrote: their face, their name with the time beside it, the
    words under them.
  - **LinkCard** starts as its row does; then its summary, its items in a box of
    their own, its newest conversation as a quote (12px under its label), and
    the footer. Words a person wrote: a 24px face, the name, the time beside it
    as the link, the words in the secondary colour. A title keeps to one line.
  - **PartCard** starts as a card does, "A part of ABC-2" under the title, its
    blocks behind a quote bar that starts where the tile does.
  - **LinkChip** keeps its look: its key a step lighter (`LinkKey`'s new
    `tone="secondary"`) and 8px from the title; up to 40 characters.
  - **Not available** draws as the card or row it would have been, on the same
    fill and edge.
  - Loading cards and rows take the same shapes.
  - **What it is, in a word, only from the apps' own words**: `Linked` gains
    `noun`, which `linkedFrom` fills from the file's own noun ("issue",
    "project"); absent, the kind's: Issue, Project, Topic, Document. Another
    app's file and words a person wrote have none. The story examples no
    longer carry a `subtitle` ("Group one", "Shelf one"): no app sends one.
  - Times of what people said (words a person wrote, the latest conversation)
    take Peek's conversation type in Signal: mono, small, even digits
    (`TIME_CLASSES`).
- **Cards and rows stop at 480px** in a message or a document; inside a box
  being written in they fill the box. Leaf's document card was the page's
  whole width.
- **The link preview opens above** its chip or row, and below only when there
  is no room; its card has 12px round its words, as every card (PreviewCard's
  own 12px is off for it: it was 24).
- **The comment count is a small button's shape**: 24px tall like the pickers
  beside it, 6px each side, 14px from the faces or ring next to it; it was
  15px tall. Its number, and the progress ring's, in the small size (10px),
  the ring 6px from its count. A status and a person drawn as words sit 16px
  apart.
- **ReferenceCards says "deprecated"** beside its name in the sidebar, and its
  page opens with what to use instead (LinkPlaces). Any part's stories can
  carry the `deprecated` tag; `.storybook/manager.ts` writes the word.

### Added

- `inTheBox`: the context `CommentBox` provides around what is in its box.
- **`InlineText`'s `variant="heading"`**: a document's title at the largest heading size (h1), as
  Leaf's file page has it (Katerina, 29 Oct, of three ways: "I choose A").
- `Linked.noun`, `LinkKey`'s `tone`, `AvatarGroup`'s `on` (the colour its faces'
  ring takes: the card's, not the page's, which drew a dark outline round them).
- `Popover`'s `anchor` takes a place that moves, `{ getBoundingClientRect,
  contextElement }`, asked again each time the panel is placed.
- `SuggestionMenu`'s `rect` takes a function, Tiptap's `clientRect`.

### Fixed

- **The `/` and `@` lists follow the caret when the page scrolls.** They were
  handed the caret's rect as they opened and stayed on the screen while the
  text scrolled away under them. `suggestionPopup` now hands `clientRect`
  itself, with the editor as the element whose scrolling moves it.
- **A card in a narrow comment box stays inside the box** however long its
  title (it ran past the box's edge), and **a chip never runs past its line**:
  it truncates, with no gap after it.
- **A link in the comment box looks like a link.** Tiptap's link had no class
  there, so linked words read as plain words; it now takes the document's
  `LINK_MARK_ATTRIBUTES`.
- **The reactions panel is as wide as its emoji.** `AddReactionButton`'s panel kept
  a menu's 180px, which left 24px empty right of the last emoji (Katerina, 29
  Oct: "a weird gap on the right"). It fits its strip, as SelectionToolbar's
  and Peek's quick menu's already do.
- **SuggestionMenu's Docs page:** each example draws in its own frame, so its
  list stays in its box (they floated over the page's words, and flipped over
  them as the page scrolled).

### Gates

- **The gate refuses a restyled part from the editor entry** — `CommentBox`,
  `InlineText`, `SelectionToolbar` — and counts any `@estiva-app/ui/…`
  import in an app as the package. A look pushed into `CommentBox` had passed.
  Leaf set `className="text-h1"` on `InlineText` (`src/pages/FilePage.tsx`,
  `ShipFilePage.stories.tsx`), which this refuses: it takes `variant="heading"`.
- **The package's gate and its editor hook read the root `stories/` too**,
  where a prototype is built; only `src/` is asked for pages and stories.
  TokensPage's two browser tooltips are `WithTooltip`.

## 0.90.2 — 2026-10-29

### Fixed

- **An inline chip's words sit level with the sentence's again** (PEE-72:
  Katerina, 22 Oct, "mention tag or widgets have been misaligned recently").
  `InlineChip` was pinned to the line's top (`align-top`), which held only for
  a 19.6px line with the chip as the line's own child. RichText's 21px lines
  (0.64) put every chip's words 1px high, measured on peek.estiva.app as QA-1:
  a mention everywhere, a `LinkChip` on a phone. On a screen that hovers a
  `LinkChip` was level only by chance, inside its hover card's trigger with
  its baseline taken from its icon.
  The chip now sits on the sentence's baseline (`align-baseline`,
  `items-baseline`), its icon, picture or empty swatch centred; the quiet tone carries an
  invisible body-sized strut so its smaller letters keep the line's height.
  `WithTooltip inline`'s wrapper is on the baseline too (was `align-top`, F1),
  so a chip inside it — the comment box's reference chip, Peek's
  `Reference.tsx` — is level as well. Measured in the stories at 19.6px and
  21px lines, desktop and phone: every chip 0px off, no line taller. Callers
  change nothing; Peek, Ship and Leaf get it on their next bump.

## 0.90.1 — 2026-10-28

### Fixed

- **`AppShell`'s fold now hides the navigation** (LED-3, found by the
  production check of Leaf's fold). Folded, 0.90.0 set only the `hidden`
  attribute on a `contents` wrapper, and Tailwind 3's `[hidden]` rule has no
  `!important`, so `.contents` won: the button flipped and the sidebar stayed
  drawn. It is now hidden by the class too. `InsetFolds` measures the sidebar's
  drawn width before, folded and after, in a real browser.

## 0.90.0 — 2026-10-28

### Added

- **`AppShell` folds its navigation** (LED-3: Miky, 16 Oct, and Katerina,
  18–22 Oct, asked to fold Leaf's sidebar away to write in peace). Pass
  `navOpen` and `onNavOpenChange` and the frame draws the fold as the top
  bar's menu button, "Hide the sidebar" / "Show the sidebar" (Katerina, 28
  October: top left, on the menu button); folded, the inset card keeps a 16px
  left margin as its right one. A caller that passes neither sees no change;
  a `menu` passed in still replaces the button. Where the state is kept is the
  caller's. Leaf takes it first; Ship can take it by passing the two props.

## 0.89.0 — 2026-10-28

### Changed

- **`archivedLine` comes from `@estiva-app/conversation` 0.22** (PEEKM-8), so
  the agent's refusal on an archived file prints the words Peek, Ship and Leaf
  show. It is handed on unchanged: every call that worked still says the same.
  It now takes `options.in`, where to unarchive for an app with no Unarchive of
  its own ("Archived. Unarchive it in Peek to comment."), and `options.to`,
  what waits ("…to edit."). Its sentence tests moved with it.
- The `@estiva-app/protocol` devDependency goes to ^0.45, conversation 0.22's
  peer. It is a devDependency only: nothing ui exports changes with it.

## 0.88.1 — 2026-10-27

### Fixed

- **Every `/` row works mid-line in a list line** (Katerina, 22 Oct, LFB-3).
  In a bulleted, numbered or checklist line, Quote, Note and Warning ate the
  `/` and changed nothing: a list item's first line cannot be wrapped where it
  is. `applyFormat` now takes the line out of its list first, as Heading and
  Code already did, so it becomes the quote or callout. Peek's, Ship's and
  Leaf's `/` all go through it.
- **Enter in a checklist line picks the open list's row.** `Checklist`'s Enter
  ran before the `/`, `@` and `[` lists and split the line under them, leaving
  the `/` behind and the caret on the next line — Katerina's report. It now
  leaves Enter to an open list.

## 0.88.0 — 2026-10-26

### Added

- **A file can be added while editing**, in every app (Miky, 26 Oct, PEEKM-4).
  With `upload` and the new `edit.writesFiles`, `CommentBox`'s edit mode takes
  `/` → Upload, a pasted picture and a dropped file, as the send box does. It
  still draws no paperclip, since the edit box shows only its keys (Decided
  2026-10-17). Save waits for an upload and holds while a file did not upload,
  and `onSave`'s `files` carries the message's own files and the new ones.
  `writesFiles` is the app saying its `onSave` writes the files it is handed;
  without it the edit box takes no file, as before, so a bump alone loses
  nothing. Ship's `src/components/conversations/ConversationBox.tsx` and
  Leaf's `src/comments/CommentsColumn.tsx` (both `onSave: (body) =>
  send(body)`, dropping the files) turn it on once their save writes them, and
  pass the message's own as `edit.files`. Peek's edit moves onto this box in
  the same ticket.
- **`edit.refused`**: the reason an edit was refused, said under the box as it
  opens ("Not saved: … Your changes are still in the box."). It is for an app
  that closes the edit box as Save is pressed and reopens it when the relay
  says no. It is read as the box opens, so the reopen is a new box (a new
  `key`), given the body and files that save carried as `edit.body` and
  `edit.files`, so a file added in the refused edit comes back too.

## 0.87.1 — 2026-10-25

### Fixed

- **`DocumentEditor` no longer sends a refused save twice.** Closing the
  editor while its blur's save was still out queued a second save; when the
  first was refused, the second sent the same text again, and an app that
  tells a person about a save refused after they left said so twice. Now only
  a change made while a save is out is saved next, as Ship's own description
  editor did before it moved onto this one (WBD-7: Ship's
  `description.wire.test.tsx`, "left while the save made on blur is still
  out"). No export changes.

## 0.87.0 — 2026-10-23

### Added

- **`archivedLine(archive, noun)`**: the line in the comment box's place on
  an archived file, the same in every app (PEEKM-2). Archived itself:
  "Archived. Unarchive it to comment."; archived with a file above it, the
  closest one by its kind: "Unarchive the page to comment.", "Unarchive the
  Folder to comment.". `archive` is interop's `Archive` (its `with` is the
  file above); `noun` is that file's, read by the app. Ship's own
  `archivedLine` (`src/lib/archive.ts`) moves onto it in the Ship PR, passing
  its parent's address and kind, and its parent line loses "Archived with its
  project." as the record says; Peek and Leaf use it in PEEKM-3 and PEEKM-8.
  Additive: no existing export changes.

## 0.86.1 — 2026-10-21

### Fixed

- **`keepCommentBoxWarm` is exported** from `@estiva-app/ui/editor`. 0.84.0
  announced it and its page tells an app to call it, but it was never in the
  entry point, so no app could build a box ahead (PEEKM-1's last check). In
  Chromium, an empty box went from a click to the page in a median 9.5 ms
  built ahead against 13.9 ms cold, and 72 ms against 113 ms at 4× CPU
  slowdown.

## 0.86.0 — 2026-10-21

One file, one card, in every app (5ebf2756). Peek, Ship and Leaf each built
the kit's `Linked` from interop's projection in a copy of their own, and the
copies drifted: the same project drew its key, issues and progress in Leaf and
pickers with a comment count in Peek (Miky, 21 Oct: "The one in Leaf is
correct").

### Added

- **`linkedFrom(object, options)` and `linkStateFrom(object, unread,
  options)`**: interop's `ForeignObject` → `Linked` / `LinkState`, with its
  key, summary, status and owner (pickers through the file's own actions, words
  without `onAct`, for an archived file, or where its app shares no control),
  conversation, its items as rows and its ring. The app passes what needs the
  protocol: `hrefOf(object, top)`, `previewText(body, people)`, and, for a link
  not yet read, its kind and noun.
- **A card lists its 7 most recently changed items**, newest first by interop
  0.64's `changedAt`, a tie going to the address so every app lists the same 7
  (Miky, 21 Oct); a Folder's files keep the Folder's order, and an object from
  an older interop keeps interop's. The ring counts every item; a muted
  (cancelled) one is in the total and not done.
- `LinkedSource`, `LinkedSlot`, `LinkedAction` and `LinkedProfile`: the part of
  `ForeignObject` it reads, so the package depends on neither interop nor
  protocol. `LinkedFromOptions<T>` takes the app's own object type in `hrefOf`.

## 0.85.0 — 2026-10-21

One box for writing: `CommentBox`. ComposeBox was the frame it is built on,
offered as a part of its own; no app used it alone, and two names invited the
wrong pick (Katerina, 21 Oct).

### Removed

- **`ComposeBox`, `ComposeKeys`, `COMPOSE_EDITOR_CLASSES` and
  `ComposeBoxProps`** from `@estiva-app/ui/editor`, with ComposeBox's page and
  stories. Callers, read from the apps on 21 Oct: none (Peek, Ship, Leaf and
  estiva-agent import none of them; Peek's own `ComposeBox` is its own file).
  Write with **CommentBox**.

### Changed

- **The send box and the edit box are one frame** (`commentBoxFrame`, inside
  the package): the text in its `ScrollArea`, the bar while marked, what is
  attached, and a footer. A change to the box is made once; 0.84.0's
  scrollbar fix had to be made in two copies. The edit box keeps its own
  footer (the keys, Cancel and Save). Nothing else drawn changes.
- **The edit box has the selection strip**, as the send box does: Bold,
  Italic, Underline and Link over selected words (Katerina, 21 Oct: writing
  and editing work the same way). With words selected, the first Escape
  closes the strip and keeps the edit; the next cancels, as with an open list.
- `CommentBox` gains the story **With a file** (a file attached and ready),
  which was ComposeBox's.
- **The package's own gate refuses a box that scrolls with the browser's
  bar** (Katerina's review of #198, 21 Oct: the comment box's long draft drew
  the browser's scrollbar, and none in some browsers). `estiva/no-hand-rolled-
  behaviour` reads a scroll class (`overflow-auto`, `overflow-y-scroll`…, behind
  a variant too) in any string, and `overflow: 'auto' | 'scroll'` in a style,
  and names `ScrollArea`. The apps' rule already did; only the package's inward
  set lacked it. Nothing in the package trips it today. No app changes: the
  inward set runs in this package alone.


## 0.84.0 — 2026-10-21

The comment box takes what only Peek's own box does, so Peek can move onto it
(project "Peek moves onto the shared box", issue "The shared comment box takes
what only Peek's box does today"; Miky's PEE-57 and PEE-59, 14 October).

### Added

- **`CommentBox` `marked`**: the bar down the text, as Peek draws it, while
  the app's own reason holds (Peek: a highlight). An urgent mention draws it
  in every app, in the send box and the edit box (`data-marked` on
  `[data-composer-editor]`).
- **`CommentBox` `onEditor`**: the box hands out its editor, and `null` as it
  goes, so an app's launcher writes into the box last used (Peek's
  `composerRegistry`).
- **`keepCommentBoxWarm({ extensions, referenceView })`**: an editor built
  while the page is idle, taken by the next empty box with the same
  extensions, as Peek's `useWarmEditor` (4ef41d41) does for its composer. In
  jsdom a box drew in a median 5.9 ms built ahead against 10.7 ms cold.

### Changed

- **A long draft scrolls inside the box** (PEE-59): the text sits in the
  package's `ScrollArea`, capped at half the window (`COMPOSE_SCROLL_CLASSES`),
  so the first line of a long draft or edit can be reached, and the package's
  bar shows while there is more. Every `ComposeBox` and `CommentBox` takes it.
  The editor itself never scrolls (Katerina, 21 Oct: it drew the browser's
  bar, and none at all in some browsers).
- **A URL pasted over words leaves the caret after the link** (COMM-8's
  production check): with the words still selected, the selection strip's
  Link field opened and took the first Enter, so Leaf's box needed two to
  send. The same in `DocumentEditor`.
- `CommentBox` builds its editor itself rather than through `useEditor`, so
  a box can take one built ahead; it is still built once per box and
  destroyed when the box goes, and built again from its draft when a
  loading page (a Suspense boundary) hid the box and shows it again.

## 0.83.0 — 2026-10-20

### Added

- **`LinkPlaces`: a link in a document draws where it sits** (WBD-4; SPEC
  §13.3, C22): its chip in a sentence, its row alone on its line, its card in
  the row's place when its writer chose one (`embed` `detailed`). A person or a
  Folder alone stays a chip; a heading, a quote, a callout, a table cell and a
  marker around it make a sentence. `ReferenceViewProps` gains `place` and
  `editing`, so the app's view draws the kit's `LinkChip`, `LinkRow` or
  `LinkCard`. `linkPlaceAt` and `staysChip` answer it for one link. The rule
  is the protocol's `documentLineDrawOf`, read off the editor's tree; a test
  holds the two to one answer.

### Changed

- **`ReferenceMenu` offers Open, and alone on its line Show as Row or Card**
  (the record *a-lone-links-chip-menu-offers-row-or-card*). Card writes `embed`
  `detailed`; Row removes it; nothing writes `compact`, and an older writer's
  reads as Row until one is chosen. A link in a sentence, and a person or a
  Folder alone, offer Open only. It opens by itself only after a paste or a `[`
  pick on a line of its own. Leaf's `LiveDocument` gets this menu with the
  bump, while its cards still draw after their line through `ReferenceCards`.
- **`DocumentEditor` draws a link's card in the row's place**, with
  `LinkPlaces`, and its `cards` prop is gone (nothing called it). A card on a
  link in a sentence draws nothing, as §13.3 reads it.

## 0.82.1 — 2026-10-20

### Changed

- **`DocumentEditor`'s `/` → Insert reads Table · File `[` · Upload · Mention
  `@`** (Miky, 20 October, walking the Storybook). The row that opens `[`'s
  list is called File (it was *Link to a file*); the row that uploads from the
  computer is Upload (it was File); a new Mention row opens `@`'s people, when
  the app passes `mentions`. No prop changes; nothing calls the editor yet.
- **The message box's `/` upload row is Upload too** (it was File; Miky,
  20 October), so File never means "upload from the computer". Its `[` row
  stays Reference, since there `[` also picks messages. `commentBoxRows.file`
  keeps its name and key; Leaf's comments (`CommentsColumn.tsx`) get the new
  word with the bump.

## 0.82.0 — 2026-10-20

### Added

- **`DocumentEditor`, one document editor for every app** (WBD-3; Miky,
  19 October: "the docs are in the shared packages so all apps … has the very
  same capabilities and behavior"). The union of Leaf's `LiveDocument`,
  Ship's `LiveDescription` and Peek's `BlockDocumentField`: save on leaving,
  someone else's save loaded or waiting with "Load it", the text held when
  the sign-in ends (`hold`), `/` Format and Insert (Table, File, *Link to a
  file*, which opens `[`), `[` and `@` from the app's lists, a link on words,
  pasted pictures and markdown, link chips, checklists, callouts, tables,
  block ids, the block handle with the app's rows, comments on a selection
  when the app switches them on, and a read-only mode of the same editor. It
  takes a `codec` for the saved text, so the package still does not depend on
  `@estiva-app/protocol`. Nothing calls it yet: Leaf, Ship and Peek switch in
  their own issues (WBD-5, WBD-7, WBD-8).
- **`PersonReference`**: `@` in a document, a `ReferenceNode` whose `uri` is
  the person's `nostr:npub…`, which `@estiva-app/conversation`'s
  `mentionAddsFor` reads. `PersonMention` stays the message's `@`.
- `@tiptap/extension-table` is an optional peer, as the other Tiptap packages
  are: `DocumentEditor` uses its `TableKit`. Every app with an editor already
  has it.
- `@estiva-app/protocol` 0.41 and `@estiva-app/conversation` 0.17 as
  devDependencies, for the editor's stories and tests only. Because protocol
  is now the package's own, `create-estiva-app` gives a new app its range
  (`^0.41.0`) instead of asking npm.

### Changed

- `CommentBox`'s paste over words and its non-inclusive link moved to a module
  the document editor shares.
- **A URL pasted over words in a quote or a list item links them**, in
  `CommentBox` as in the document editor. Before, the quote or list around
  the line counted as something other than plain words, and the URL went in
  after them. Found walking the document editor's callout.
- `SelectionToolbar` draws no separator before the app's buttons when nothing
  comes before them (a read-only editor's strip: Comment alone).

## 0.81.0 — 2026-10-19

### Added

- **The card under the comment box while you write** (COMM-8). `CommentBox`
  takes `under: { read(body), changed? }`: `read` is the app's reading of the
  draft (conversation's `boxReadOf`), giving the one card with the app's own
  view of it, the live parts, and everything the draft names. The box draws
  the card with an always-visible ✕ and the parts under it, beside the files;
  an edit box draws the card and no part. A ✕ is forgotten once its link is
  taken out, and a send shown at once and refused puts back what ✕ took off.
- `send`, `edit.onSave` and `onSent` get a third argument, `{ card }`: the
  card still shown as it was sent. Additive; Peek and Ship ignore it.
- `CardUnder` takes the app's own card as `children`, instead of `link`.

### Changed

- **A URL pasted over words in `CommentBox` links them only when a message
  can carry them as a link on words** (one line of plain words, no bracket,
  no chip, no line break, not code, and no `)` or space in the URL); otherwise
  the words stay and the URL goes in after them. Before, StarterKit linked any
  selection, and a link a message cannot carry was sent as its words only.
- Typing right after linked words is no longer linked (Peek's
  `inclusive: false`).

## 0.80.0 — 2026-10-19

### Changed

- **A file that did not upload holds Send until its ✕ takes it off**
  (COMM-6, Leaf; Miky, 19 October, on the issue). In `CommentBox`, a file in
  the `failed` state now holds Send and Enter as one still uploading does, and
  a line under the box says "Remove the file that did not upload to send."
  ("the files" when more than one failed). Before, the card said why it failed, but Send went out without it. An edit
  adds no file, so it is unchanged. No prop changes; Leaf
  (`src/comments/CommentsColumn.tsx`) is the only caller and takes it in
  leaf#41.

## 0.79.0 — 2026-10-19

### Added

- **A table's header row turns off and on** (LEAF-12, Leaf 1; Miky, closing
  Rich text and blocks on 14 October; Katerina approved the place on 18
  October). `EditorTableControls`' first-row menu
  opens with Header row, ticked while the first row is the header; choosing it
  makes the first row ordinary cells, or header cells again
  (prosemirror-tables' `toggleHeader('row')`). With the header off, the first
  row takes Insert above and deleting it promotes nothing.
  `toggleTableHeaderRow` is that row's action. A table with no header row has
  no text spelling (SPEC §13.3), so the agent keeps it as written (Miky, at
  LEAF-12's kickoff). Ship, Leaf and Peek get it with the bump; nothing else
  changes for a caller.

## 0.78.0 — 2026-10-18

### Added

- **`NavItem`'s `tooltip`: a sentence about the item while its label is
  pointed at** (Peek #515 moves Desk's rows onto `NavItem`; SUM-9 shows a
  file's summary there on hover, which Peek's own `PersonRow` drew with
  `WithTooltip` on the name; Katerina, 18 Oct: "add it to NavItem"). The
  package's `WithTooltip` on the label alone, so the ⋮ and the `action` keep
  their own tooltips; the row stays one 32px line. Absent or blank, no
  tooltip. Nothing is renamed, so no caller changes; Peek takes it in #515.

## 0.77.0 — 2026-10-17

### Added

- **`EntryShell`, what an app shows while nobody is signed in** (AUT-3, *Coming
  back to an app renews your sign-in in place*: Ship and Leaf are to draw the
  same screen as Peek). Peek's `AuthShell` (PEEK-116) moved into the package
  with its look unchanged: the app's `logo`, one `message`, at most one primary
  `action`, and `busy` for the logo alone, faded in after 150ms. The words stay
  the caller's (the apps pass `@estiva-app/identity`'s), so the package takes
  no dependency on identity. A busy screen is a busy status named `busyLabel`
  ("Loading" by default) and the line is a polite status, so a screen reader
  hears both; `action.disabled` holds the button while what it started runs.
  Peek moves onto it in its own PR; Ship and Leaf in their own issues. No app
  takes it in this release.
- **`ButtonAction`**, the `{ label, onClick }` a part draws as its own Button:
  `EmptyState`'s `action` is now typed by it (the same shape, so no caller
  changes), and `EntryShell`'s adds `disabled`.

## 0.76.0 — 2026-10-17

### Added

- **One comment box and one reaction row for every app** (*Comments work the
  same in Peek, Ship and Leaf*, "The shared comment box and reaction row in
  estiva-ui"; the prototype Miky approved on 17 Oct, `concept/comments-everywhere`
  534fe73; record *every-app-writes-and-reacts-with-one-shared-box*). Leaf and
  Ship move onto them in their own issues, Peek in stage 2; no app takes them
  in this release.
  - `CommentBox`, in `@estiva-app/ui/editor`: `ComposeBox` with `@`, `!@`, `[`
    and `/`, Enter and Ctrl/Cmd+Enter to send, Escape to cancel an edit,
    drafts, files (paperclip, `/` → File, a pasted picture, a dropped file),
    the edit mode, a send held until the relay answers or shown at once
    (`showsAtOnce`), a refused send putting the words back with a line under
    the box, and a line in its place when nothing can be written (`closed`).
    It speaks the editor's document; `@estiva-app/conversation` 0.13.0's
    `composerText`, `composerDocument` and `composerDraft` turn it into the
    message and back. `commentBoxRows` are the kit's `/` Insert rows: File,
    Mention, Urgent, Reference.
  - `ReactionRow`, `AddReactionButton` and `whoReacted`, in `@estiva-app/ui`:
    the `Reaction` pills in the order first chosen, yours lit, who reacted on
    hover, and the picker. No row when nobody reacted. The counts are the
    app's, from `@estiva-app/conversation`'s `groupReactions`.
- `@tiptap/starter-kit` is an optional peer dependency, as the other Tiptap
  packages are: `CommentBox` makes its editor with it. Peek, Ship and Leaf all
  have it.

### Fixed

- `ComposeBox` sent a box holding only spaces, and drew no placeholder over
  one: a text node counted as a chip in its emptiness check. Only Leaf uses
  it today.

## 0.75.0 — 2026-10-16

### Added

- **The link widgets, one kit for every app** (*Widgets 2: build 1 —
  messages*, "The approved widgets become the ui kit's real components";
  the prototype Miky approved on 15 Oct, `concept/widgets-2` 5a3207b, tag
  `v0.72.0-widgets2.2`). Peek and Ship each draw links with their own copy
  today; they switch to these in their own issues.
  - `LinkChip` (in a sentence), `LinkRow` (alone on its line),
    `LinkCard` (the card; a person's words drawn as theirs), `CardUnder`
    (the one card under a piece of text, with its ✕), `PartCard` (a part of
    something longer), `LinkPreview` (the card on hover, read only, and
    none on a screen that cannot hover; `useCanHover`), and their parts in
    `LinkParts`: `LinkPickers`, `CommentCount`, `StatusMark`,
    `ProgressRing`, `LinkedIcon`, `LinkKey`.
  - Each takes a `LinkState`: `loading` (drawn at the row's or the card's
    own height, `LinkCardLoading`, from `loadingShapeOf` or the kind's usual
    card), `unavailable` (`LinkUnavailable`, "Item — not available.") or
    `ready` with a `Linked`, the view-model the app builds from its lookup,
    hrefs included. A picker with no `onChange` reads as words: the reader
    may not change it.
  - `CardUnder`'s ✕ always shows under a box being written in; with
    `revealOnHover`, under text already sent, it shows on hover or focus,
    and always on a screen that cannot hover (Miky, 16 Oct, kickoff).
  - `unavailableMemory(key)`: what the device found it could not show,
    remembered across reloads (Peek's `lib/unavailableCards.ts`, moved here).
- `InlineChip` tone `muted`, and `SkeletonBar` `on="inset"` and `shape`
  (`bar`, `round`, `control`), so the kit places them without restyling.

The unlisted prototype entry `@estiva-app/ui/widgets-2` stays on
`concept/widgets-2` only. Nothing renamed or removed; no caller changes.

## 0.74.1 — 2026-10-16

### Fixed

- **`CommentHighlights` reads a block's text as the protocol does** (LEAF-7,
  the code review of estiva-app/leaf#30). A line break inside a paragraph
  now counts as `\n`, and the blocks inside a block (a quote's lines, a list
  item's paragraphs) are joined with `\n`, the text `inlineTextOf` gives on
  the wire. Before, both counted as nothing, so a comment on words across two
  lines of a quote carried a quote Peek and the protocol never found, and
  they drew it as reworded from the first second. `anchorOfSelection` writes
  `line\ntwo` where it wrote `linetwo`, and `commentPlace` finds it. A URL
  chip counts as its URL (it counted as nothing), and a list item as its own
  words, the items of a list inside it following it, as the wire holds them.
  A selection of only a line break anchors nothing, as the edge between two
  blocks already did.

Nothing renamed or removed; no caller changes.

## 0.74.0 — 2026-10-16

### Added

- **A row's summary line** (SUM-7, "A short summary on every file"; the
  approved story `concept/short-summary`, *In the picker and search*, option
  A, Miky 2026-10-15). `CaptionedItem.summary` is a line of plain text about
  the thing: when set, `[` draws it as the row's second line, and the row's
  `description` (where it sits, an issue's ref and project) moves up after the
  label, muted. Without one the row is as before. The chip does not wear it,
  and the query is not matched against it.
- **`MenuItem` / `MenuItemBody` `aside`**, and the same on
  `SuggestionMenuRow` and `CommandPaletteRow`: muted text after the label, on
  its line, never cut; the label truncates first. The launcher's file rows use
  it for an issue's project when the second line is the summary.

Nothing renamed or removed; no caller changes.

## 0.73.0 — 2026-10-16

### Added

- **`InlineText`, a page's title or the line under it, edited where it
  stands** (SUM-4; Miky, 16 October: editing a summary "feels like a
  document, not a form"). Ship's title editor (Katerina's findings E1 and E2,
  29 September), moved here so Ship, Peek and Leaf edit a header the same
  way: no box and nothing moving, the size and colour of a `title` or a
  `summary` the same at rest and while written, Enter saves and moves on,
  Escape and leaving save, pasted lines become one line, and a refused save
  keeps the text. From `@estiva-app/ui/editor`, on the Tiptap peers it
  already had.

Additive: no caller changes. Katerina is out; Miky judges it on the preview,
and she reviews it when she is back.

## 0.72.0 — 2026-10-16

### Added

- **`ComposeBox`, the box a message, a reply or a comment is written in**
  (LEAF-4, Leaf 1; from Katerina's Leaf prototype, `proto/text-comments`,
  9–13 October). Peek's box and its keys, with what only Peek knows left in
  Peek: the app makes the editor, adds `ComposeKeys` and puts
  `COMPOSE_EDITOR_CLASSES` on it; this draws the box and sends. From
  `@estiva-app/ui/editor`.
- **`SelectionToolbar` takes `actions`**: the app's own buttons after the
  marks and `children`, past a separator (Leaf's Comment). Each runs with the
  selection in place. `keepSelection` and `releaseSelection` are exported.
- **`CommentHighlights`** draws comments where they are in a block document:
  on words, on a passage across blocks, or on whole blocks (LEAF-7's shape,
  SPEC §13.6). `commentPlace` says whether a comment's words are still there,
  reworded, or detached; `commentElement(editor, anchor)` finds it on the
  page; `anchorOfSelection` gives a selection's anchor in protocol 0.37's
  shape; `quoteText` the words quoted.
- `CaptionedReference`'s chip shows its whole caption on hover, in the
  package's tooltip.

Additive: no caller changes. Miky decided on 16 October to release Katerina's
prototype as drawn while she is out; she reviews it when she is back.

## 0.71.0 — 2026-10-15

### Changed

- **`EditorBlockHandle`'s Turn into is the same in every app, and a list and a
  quote get one** (LEAF-11, Leaf 1; Miky at its kickoff, 15 October: one set
  of rows for Ship and Leaf; a list offers Bulleted list, Numbered list,
  Checklist and Text, a quote Quote, Note, Warning and Text). `turnInto`
  defaults to the new `turnIntoRows`, which gives a block of text the `/`
  menu's formats, code as a block, plus Checklist, Note and Warning where the
  editor has `Checklist` and `Callout`. A list or a quote turns whole and keeps
  its id and every item's, so the comments anchored to it stay: Checklist
  keeps the ticks there are, Bulleted and Numbered drop them, Text makes each
  item a paragraph under the item's id. Not Tiptap's `toggleList`, which gives
  the list a fresh id and joins it into a list of that type beside it.
  `turnListInto` and `turnQuoteInto` are those rows' actions.
- Breaking, for a caller that passes no `turnInto`: it now gets
  `turnIntoRows`; pass `[]` for none. A list of rows still applies to a block
  of text only. `BlockTurnInto.run` is handed the block's position as a second
  argument. Callers: Ship's `src/components/editing/LiveDescription.tsx` (its
  own `TURN_INTO` from `slashMenu.tsx`) and Leaf's
  `src/document/LiveDocument.tsx` (its own `TURN_INTO`) pass their rows and
  are unchanged until they drop them for the default; Peek has no
  `EditorBlockHandle`.

## 0.70.0 — 2026-10-15

### Added

- **`PastedMarkdown`**, from `@estiva-app/ui/editor` (LEAF-10, Leaf 1: a
  markdown table pasted into a page becomes a real table; Miky, 15 October:
  every block the text spells, in Leaf pages and Ship descriptions). Markdown
  pasted as plain text lands as the headings, lists, checklists, quotes and
  tables it spells, read by the reader the app passes — the protocol's
  `descriptionTextToBlockDocument`, so a paste reads text as the agent's write
  does. A paste with HTML, a Shift paste, a paste into code, text that spells
  only paragraphs, and a table pasted into a table cell all paste as before.
  Nothing changes for an editor that does not add it.

## 0.69.2 — 2026-10-14

### Fixed

- **`AttachmentCard`'s loading picture is the size of the picture it becomes**
  (OPT-10, Widgets: a conversation stays still while its cards load). It drew
  a 112px box, and the ready card is that box plus the name row, so every
  picture grew 34px as it arrived and pushed the messages under it. It now
  draws the ready card's shell — the picture's area pulsing, the name under
  it — and is replaced without anything moving.

## 0.69.1 — 2026-10-14

### Fixed

- **`LinkChips`' `limit` counts the URLs the document holds unanswered**, not
  every URL the editor was ever asked about (OPT-19 review). A message box
  lives across many messages: after about 24 links sent, of any site, a pasted
  app link stayed text until a reload. A document pasted full of links still
  asks about only its first `limit`.

## 0.69.0 — 2026-10-14

### Changed

- **`LinkChips` in a message box** (OPT-19, Widgets: Ship's comment box and
  Peek's message box turn a pasted app link into its chip, as a description
  does; Miky, 14 October).
  - A pasted URL's chip is its own undo step: Ctrl+Z gives the URL back, a
    second takes the paste away — as Peek's own pasted link did. Before, the
    chip was no step, so Ctrl+Z took the whole paste. A typed URL's chip is
    still no step.
  - A link mark whose text is its own URL — a composer's autolink, or its
    link mark's paste rule — is that URL and becomes its chip, its other marks
    kept and the link mark left behind. A link on words stays a link. Before,
    every text under a link mark stayed text, so an editor with a link mark
    never made a chip.
  - Callers: Ship `src/components/editing/LiveDescription.tsx`, Peek
    `src/components/ui/BlockDocumentField.tsx` — neither has a link mark, so
    only the undo step changes for them.

## 0.68.0 — 2026-10-14

### Added

- **A chip's card in a document** (Widgets, with `@estiva-app/protocol`
  0.33.0, SPEC §13.3 "A reference's card"). A chip can ask for a compact or
  detailed card after its line; the choice is the chip's own.
  - `ReferenceNode` (`@estiva-app/ui/editor`) declares `embed` (`compact`,
    `detailed`, or null) and `extra` (the mark's keys this version does not
    know), so ProseMirror keeps both. Take this release with protocol 0.33.0:
    an older `ReferenceNode` drops a chosen card when the document is saved.
  - `ReferenceCards` (`@estiva-app/ui/editor`) places an empty, non-editable
    slot after each line whose chips ask for a card, keyed by block id, and
    `useReferenceCards(editor)` hands the app the slots to portal its cards
    into. It draws no card itself.
  - `referenceAtSelection(state)` and `setReferenceCard(editor, layout)` read
    and set the selected chip's card; `referenceCardPlacements(doc)` lists the
    slots.
  - `SelectionToolbar` takes `children`: the app's own `ToolbarButton`s after
    the marks, for what is selected.
  - `RichText` takes `renderAfter(block)`: drawn after a paragraph, a heading
    or a quote, and inside a list item or a table cell after its words — where
    a document that is only read draws a chip's card.
  - Nothing draws differently until an app passes a card: no look of the
    package's changes.
- **A URL in a document reads as its chip** (Widgets; Miky, 14 October: a URL
  is the one way a person addresses a file). It stays the URL when saved.
  - `ReferenceNode` declares `href`: set, the chip is a URL chip, written back
    as its URL by protocol 0.33.0's translation. Its view is handed `href` too,
    and while `uri` is empty (not resolved yet) the node draws the URL as text.
    It copies as plain text as its URL. Pasted as HTML, a URL chip keeps only
    its URL (`data-href`) and `LinkChips` resolves what it names, so a
    clipboard cannot show one object while the text saves another URL; a
    plain chip now takes its `uri` from `data-reference`.
  - `LinkChips` (`@estiva-app/ui/editor`) turns each URL the app recognises
    (`referenceOf`) into a URL chip, asks the app about the rest (`ask`) and
    looks again when that settles. The URL being typed, a URL in code and one
    under a link mark stay text; making a chip is not an undo step. It asks
    about each URL once and at most `limit` (24) in an editor's life, and
    never about the URL being typed or selected (a caret in it or at its end,
    trailing dot included, or a selection over it), so typing a URL spends one
    ask, not one per keystroke. A `ask` that throws is forgotten and retried.
  - `ReferenceNode` takes a pasted `data-href` only when it is http(s).
    `findLinkChips` and `refreshLinkChips` are the two halves for an app that
    learns answers some other way.
  - `ReferenceCards` and `referenceAtSelection` skip a URL chip that names
    nothing yet: there is no card to place or choose.
- **A chip's menu while writing** (Widgets; Miky, 14 October: a click on a
  chip offers Open and its card, and a chip just put in offers it by itself).
  - `ReferenceMenu` (`@estiva-app/ui/editor`) holds which chip the menu is
    open on, and `ReferenceMenuView` draws it under that chip, on the package
    `Popover`, taking no focus: Open, then Card — None, Compact, Detailed,
    the chip's own checked. While the editor is editable a click on a chip
    opens it instead of following the chip; Open hands the click to the chip.
    A chip pasted, picked from a list, or a pasted URL becoming its chip opens
    it by itself; any edit or caret move closes it, so typing on leaves no
    card. Enter on a selected chip opens it from the keyboard; ↓/↑ move, Enter
    chooses, Escape closes; a key with a modifier stays the editor's. The menu
    closes when the editor loses focus. Open is offered only when the chip has
    a control of its own or a URL. `isReferenceMenuOpen(state)` lets an editor's own
    Escape step aside; `referenceMenuClick` is the node view's half.
  - `setReferenceCardAt(editor, pos, layout)` sets the card of the chip at a
    position, for a menu open on a chip that is not selected.
  - `LinkChips` makes a pasted URL its chip at once, the caret still at its
    end, and asks about it at once: a pasted URL is not being typed.
  - Nothing changes in an editor that leaves `ReferenceMenu` out: a click on a
    chip follows it, as before.

## 0.67.0 — 2026-10-13

### Added

- **A table's rows and columns, added and deleted from the table itself**
  (RIC-21; Miky, 2026-10-13: Notion's shape, a Delete table item, Enter left
  as it is). `EditorTableControls` (`@estiva-app/ui/editor`) wraps an editor's
  `EditorContent`, inside an `EditorBlockHandle` where there is one. Point at a
  cell: a handle on its row's left edge opens Insert above, Insert below,
  Delete and Delete table; one on its column's top edge, Insert left, Insert
  right, Delete and Delete table. From the last row a ➕ bar under the table
  adds a row; from the last column one right of it adds a column. Deleting a
  table's only row or column deletes the table. A header row offers nothing
  above it, and deleting it makes the next row the header, so the table still
  reads as one in `RichText` and in the agent's description text.
  - The controls go whenever the document changes, someone else's edit loaded
    without an `update` included, and are measured again on every move.
  - Built on TableKit's own commands (`@tiptap/pm/tables`); Tiptap's own table
    handles are a paid component, so the controls are the package's.
    `appendTableRow`, `appendTableColumn`, `deleteTableRow` and
    `deleteTableColumn` are the actions, for a caller that offers them
    elsewhere.
  - A ➕ press keeps the focus in the editor, so a field that saves when you
    leave it does not save half-way; a handle's menu takes the focus, as every
    menu does.
  - Nothing is drawn while the editor is not editable, and nothing on a touch
    screen yet (no hover there).
  - `@tiptap/extension-table` 3.31.3 joins the dev dependencies, for the tests
    and the story; the component itself needs only `@tiptap/pm`, already a
    peer.
  - The look is to Katerina's review (14 October): the handles' grip is the
    block handle's, at its 16px; the ➕ bars are 16px, so they are easier to
    hit.
- **`NavItem` takes one button of its own beside the ⋮** (#173, Katerina, 14
  October). `action` is `{ icon, tooltip, onClick }`, the shape of a
  `SectionHeader`'s actions: one thing done often enough to stay in sight,
  such as taking the row off a list. It shows in the count's place, and
  before the ⋮ when the row has a menu too. One, never a row of them.

### Changed

- **A table has 16px above and below it**, as a divider has (Katerina, 14
  October; the 8px between blocks before). The row ➕ under a table sits in
  that room instead of over the next line, and the column handle clears the
  line above. In `RichText` and in an editor that wears `richTextClassName`.

## 0.66.0 — 2026-10-13

### Added

- **A checklist and a callout, in the editor and where the text is read**
  (RIC-19, with `@estiva-app/protocol` 0.30.0, SPEC §13.3). A checklist item is
  a list item with `checked`; a callout is a quote with a `tone`, one of
  GitHub's alert kinds (`note`, `tip`, `important`, `warning`, `caution`).
  - `Checklist` (`@estiva-app/ui/editor`): the box before the item, the
    package's `Checkbox`, ticks with one click; `[ ] `, `[] ` or `[x] ` at the
    start of a line makes one; Enter starts the next item unticked; Backspace
    at the start takes the box away. `isChecklistTick(transaction)` says a
    change was a tick, for an app that saves on blur — a click on the box does
    not focus the editor.
  - `Callout` (`@estiva-app/ui/editor`): keeps `tone` and draws it as
    `RichText` does.
  - `formatSection('block')` offers Checklist, Note and Warning after the other
    formats (Miky, 2026-10-13: Note and Warning in the menu). A message's `/`
    (`'inline'`) does not: its text has no spelling for either.
  - `RichText` draws `checked` and `tone` (the protocol's `RenderBlock` carries
    both) and takes `onTick(blockId, checked)`: with it the box is a control,
    without it a picture. `calloutLook(tone)` is the tone a callout is drawn in.
  - The look is to Katerina's review: the box where the bullet was, a ticked
    item muted and struck through, a callout's line in its tone's colour on its
    wash.

## 0.65.3 — 2026-10-13

### Added

- **`RichText` draws an indented list item inside the one above** (MAN-13),
  from the new `RichTextBlock.indent` (protocol 0.29.0's `RenderBlock.indent`).
  The list it sits in has no `data-block-id` and the type of the list around
  it; an item is never drawn more than one level below the one before nor
  deeper than 8 levels (§13.3, found in review), and an
  `indent` that is not a whole number above 0 draws at the left. Same classes
  as before, so it looks as the editor already draws it while typing. Story:
  *Indented Items*. No caller changes; without `indent` nothing differs.

## 0.65.2 — 2026-10-12

### Fixed

- **An item indented with Tab keeps its id, and the list Tab puts it in gets
  none** (MAN-13, with `@estiva-app/protocol` 0.29.0). §13.3 now keeps a list
  flat and marks an item's depth (`attrs.indent`), so the save writes no block
  for a list inside a list item and walks into it for its items. `BlockId`
  names an item there that arrives without an id, as it does in the outer list,
  and clears an id such a list arrives with. Before, the save dropped the
  indented item and its text. Nothing on screen changes: the editor already
  drew the item indented; now the save keeps it.

## 0.65.1 — 2026-10-12

### Added

- **`CollapsibleSection` and `NavTreeSection` take `pending`**: opened while
  their rows are still being read, the title turns open at once (and says
  `aria-busy`) and the panel stays shut until `pending` is false, then
  slides open once with every row. A click while pending closes it. For
  Peek's Folders (OPT-11, Katerina, 7 October: "just a few items appear and
  in a second, the whole list fully shows up, making the tree jumping"): the
  skeleton the rows replaced moved everything below a Folder twice. No
  caller changes; without `pending` nothing differs.

## 0.65.0 — 2026-10-09

### Changed

- **Code in a sentence is the code fill with a thin border, in the heading
  colour**, no longer amber (Katerina, 9 October: the amber was too much;
  option B of the research page). The box now shows in Leaf too, where the
  fill alone was 1.06 : 1 against the page.
- **`CodeBlockColours` colours a block only by the language it names.** The
  editor library guessed a language for a block that names none, so a block
  made from the `/` menu was coloured while written and plain once read.
  Now it stays one colour in both, as on GitHub (Katerina, 9 October: never
  guess). Name the language by typing ```` ```ts ```` then Enter.

### Fixed

- **An app that draws no formatted text no longer carries highlight.js.** The
  code colourer was made when the package loaded, which every bundler keeps:
  an app importing only `Link` was 55 KB gzipped. It is now made the first
  time code is coloured, and that app is 3 KB.

### Removed

- **The `text-code` token** (`--text-code`, `text-text-code`), added in 0.64.0
  for the amber. Nothing in Peek, Ship or Leaf used it.

## 0.64.0 — 2026-10-09

The look of formatted text, after a research page and Katerina's answers of
9 October. Every app that draws `RichText` or wears `richTextClassName`
changes look when it takes this version; nothing it calls changes name.

### Changed

- **`RichText`: more room.** Blocks sit 8px apart (6px in `small`; 4px
  before), and lines 1.5 apart in the default size (1.4 before). A list's own
  items still touch. A divider has 16px either side. Headings, lists and
  tables keep their sizes and spacing.
- **`RichText`: clearer colours.** Bold takes the heading colour, not only a
  heavier weight. Bullets and numbers are the text's colour: a number is
  text, and the muted grey was 2.4 : 1 in Leaf. The quote line is the muted
  text grey (the border grey was 1.3 : 1 in Leaf). An underlined word draws
  a faint line, so it does not read as a link.
- **Code in a sentence is amber**, from a new token, `text-code`: amber in
  every theme, one shade darker in Leaf and light so it reads on the code
  fill (4.8 : 1). Code is 0.85 of the text around it (0.9 before), and a code
  block has 12px either side and 10px above and below (8px before).
- **`Link`'s `text` look is the theme's link colour** (`text-interactive`),
  not the info colour. In Peek they are the same; Ship's moves a hair
  (#94a9f0 → #9ca3e7); Leaf's links are its text colour, as Leaf's own
  link colour says, instead of a blue at 3.2 : 1. Only `RichText` draws
  this look today.

### Added

- **Code blocks are coloured by their language** — keywords, names, strings,
  numbers, comments — in `RichText`, for highlight.js's 37 common languages.
  A block in another language, or none, stays one colour. Seven new tokens
  per theme, `syntax-keyword`, `-function`, `-constant`, `-string`,
  `-variable`, `-comment` and `-tag`: GitHub's set, the keyword one shade
  darker in the light themes. Adds `lowlight` as a dependency, about 52 KB
  gzipped in an app's bundle.
- **`CodeBlockColours`** (`@estiva-app/ui/editor`): an editor's code block,
  coloured as you type with the same colours. Use it in place of the starter
  kit's: `StarterKit.configure({ codeBlock: false })`, then
  `CodeBlockColours`. Needs `@tiptap/extension-code-block-lowlight`, a new
  optional peer, like the other Tiptap parts.

### Where it lands

- Peek: `MessageBody.tsx`, `ForeignBody.tsx`, `PartCard.tsx`,
  `BlockDocumentField.tsx`; the editors in `extensions/peekEditor.ts` take
  `CodeBlockColours`. The message box's `[&>p+p]:-mt-1` must become `-mt-2`,
  or lines typed with Enter sit 8px apart while writing.
- Ship: `ThreadList.tsx`, `Related.tsx`, `LiveHeader.tsx`, `ForeignObject.tsx`,
  `ShipRichText`; the editors in `MessageBox.tsx` and `LiveDescription.tsx`
  take `CodeBlockColours`.
- Leaf: draws no formatted text yet.

## 0.63.0 — 2026-10-08

### Added

- **`KindIcon` and `thingKindOf`: the icon for what a thing is** — a topic, a
  project, an issue, another app's file, or a message. One table for every
  app, so the same thing wears the same icon wherever it is named (Katerina,
  8 October; the one part allowed to name Estiva's kinds of thing).
  `thingKindOf(eventKind)` turns an event kind into one. 16px in a row, 14px
  in a chip; `tone` is the row's quieter grey or the ink around it. Moved from
  Peek's own `GlyphIcon` and `fileGlyph`.
- **`ReferenceTrigger`'s `iconFor(uri)`**: every row of the `[` list wears the
  icon of what it points at, from one function, instead of the app setting an
  icon on each row. A row's own `icon` still wins.
- **`PastedImages`, `pastedImages` and `pastedImageName`** (`@estiva-app/ui/editor`):
  pasting a picture into an editor hands it to the app as named files, the
  way the file picker would. Text on the clipboard wins, so a copy from a
  spreadsheet stays text; a screenshot is named
  `Screenshot 2026-09-07 14-32-05.png`. Moved from Peek, so every app's
  editor can attach a pasted picture.

## 0.62.1 — 2026-10-08

### Fixed

- **`MembersDialog`: the icon in the Add members and Join squares reads in
  Ship.** It was the button blue, 2.7:1 on Ship's grey square; it is now the
  accent as text (`--accent-text`), 6.6:1 (Katerina, 8 October). Every other
  theme draws the two in one colour, so only Ship changes.

## 0.62.0 — 2026-10-08

### Changed

- **`MembersDialog`: Leave sits on your own row, in red.** Your row always
  comes first, with a small red Leave at its end. A non-member has no row of
  their own: Join is a row on top, like "Add members" (Katerina, 8 October:
  the Leave row on top looked like an invite, the same as Add members, and
  your name in the list before you joined looked like you were in).
  **`self` now takes `id`**, the viewer's row in `members`: apps pass it.
  Everywhere the dialog is used, it looks like this now: Peek's and Ship's
  Members.

## 0.61.0 — 2026-10-08

### Added

- **`ShowMore` takes an `action`**: one small muted `Button`, with a leading
  icon, at the right of the toggle's row (Katerina, 8 October: Peek's block
  card puts "Open in Estiva Ship" level with Show more). Its words end where
  the content does. The row is drawn for it when the content fits too, with
  no toggle.

### Changed

- **Show more / Show less is the small outlined button, with a chevron**:
  down on Show more, up on Show less (Katerina, 8 October). Its edge starts
  where the content does. Everywhere ShowMore is used, it looks like this
  now: in Peek, a Ship card's long description.

## 0.60.2 — 2026-10-08

### Fixed

- **A link written as the app's whole address changes page again.** Since
  0.60.0 `AppProvider` handed `navigate` the `href` as written, and a router
  reads `https://peek.estiva.app/message/…` as a path under the current page:
  Peek's reply timestamp landed on an empty page. `navigate` now gets the
  path, query and `#` part (`/message/…`) whichever way the link was written.

## 0.60.1 — 2026-10-08

### Fixed

- **A click on the top bar's search field leaves focus where it was**, as
  Peek's own field did. Peek's launcher acts on the text box you were typing in
  and its selection; in 0.60.0 the click moved focus to the field first, so the
  launcher saw neither and closing it left focus on the field. Tab still
  reaches it, and Enter or Space presses it.

## 0.60.0 — 2026-10-08

### Added

- **`AppProvider`: what the parts need to know about the app, said once at
  its root** (Katerina, 8 October: "we would handle these in estiva-ui so we
  don't keep copies"). `pictureFor(name)` is where the app keeps people's
  pictures: `Avatar` asks it whenever it is handed none, and so does every
  part that draws a face through it — `Person`, `AvatarGroup`, `MembersPill`,
  `MembersDialog`, `PersonTrigger`, `IdentityMenu`. `navigate(href)` is how the
  app changes page: a plain click on a link to the app's own address goes
  through it instead of reloading — `Link`, `Card`, `Breadcrumb`, `NavItem`,
  `NavTree`, `RailItem`, `Chip`, `InlineChip`, `IconButton`, `ToolbarLink`.
  A picture handed in still wins; the browser keeps every other click (Ctrl,
  Cmd, Shift, Alt, the middle button, a new tab, a download, another site or
  scheme, one the caller already handled), and a link's own `onClick` runs
  first, so an app that passes its router click per link is unchanged.
  Without a provider nothing changes. Peek's `Avatar` and `Person` and both
  apps' `NavItem` existed only for one of these two jobs. Page *Frame/AppProvider*.

- **`TopBar` and `AppShell` draw the search field themselves** (Katerina,
  8 October). Given `onSearch`, the bar's centre is `SearchInput`'s look,
  290px, as a button showing `searchPlaceholder` (default "Search…") and the
  shortcut; a click on it and Ctrl+K (Cmd+K on a Mac) anywhere call
  `onSearch`. Before, each app drew its own field there and listened for the
  keys itself: Peek through an inert `SearchInput` and an escape (UIG-9). The
  stories now use it, and every top bar story is identical to the pixel in
  all three themes. A `search` of the caller's own still takes the centre.

### Changed

- **The catalogue refuses an app part with a package part's name** unless the
  reason it is kept is written beside it: `@registry namesake: <reason>`
  (UIG-49). Peek's own `MembersPill` stayed in two headers for two days after
  the package gained one in 0.58.0, built from the package's parts, so no rule
  saw it. An app that takes this release fails `registry:check` until each of
  its namesakes is deleted, renamed, or kept with its reason.

## 0.59.0 — 2026-10-07

### Added

- **`[` can offer several kinds of thing, each with its own icon** (Katerina,
  7 October). `CaptionedItem.icon` is a row's own 16px icon, drawn in place of
  the list's `icon`; `CaptionedReference`'s `iconFor(uri)` picks the chip's
  14px icon from what it points at, so the chip wears what its row wore.
  `undefined` from `iconFor`, or neither prop, keeps the one icon: an app that
  passes neither looks as before. Story *Primitives/ComposerTriggers →
  References Of Several Kinds*; the usage page says how. Peek takes it for a
  topic, a Ship project, an issue and a message.

- **`Tabs`: a tab can say something new is behind it.** `TabDef` gains an
  optional `unread`: the `UnreadDot` after the label (and count), without
  its 24px slot so the row keeps one height, and "new" in the tab's
  accessible name. Ship's issue and project pages light their Activity tab
  with it once opening Overview stops reading the conversation
  (ship 66b31c4b, Miky 2026-10-06). Nothing changes for a tab without it. (estiva-ui#148, Miky)

- **`MembersPill` and `MembersDialog`**, moved from Peek, where they have
  been unused since the Convex topics went (FOL-23). They are Katerina's design
  of 22 July: a pill with up to three faces and the count, opening a roster
  with a count chip, 48px rows and an "Add members" layer. Ship needs them to
  let a person Join or Leave an issue or project and add somebody (SHI-31; Miky,
  2026-10-06: "follow the old designs"), and Peek's file page gets them next.
  Peek's copy now ships here with three additions: `self` (a Join or Leave row
  on top that waits while the change runs), a caption per row in place of
  Peek's profile-role lookup, and `note` under the roster. No caller changes:
  Peek's own files are unused. (estiva-ui#152, Miky)

### Changed

- **`MONO_CAPTION_CLASSES` in `looks.ts`**: `Kbd`, `CommandPalette`'s footer
  and `MembersPill`'s count wrote the same four classes. Nothing moves a pixel.

## 0.58.0 — 2026-10-07

### Changed

- **A column's title is 16px in, where its content starts** (Katerina,
  7 October; it was 20px). `ContainerHeader` and so every `Panel` and
  `ListColumn` bar; a title with a menu moves with it (`pl-2.5` plus the
  button's 6px). Dialogs keep their 20px: `DialogShell`'s title, body and
  footer stay lined up with each other. Apps take it with a bump; no caller
  changes.

### Added

- **`ShowMore`**: long content cut at a height (96px by default) behind a
  fade into the surface under it, with "Show more" / "Show less". It
  measures, and content that fits is drawn whole with no button; focus
  arriving inside the cut part opens it. For a long description above
  controls a reader needs.
- **`SectionHeader`'s `count`**: how many, 8px after the title, in the
  count style a `NavItem`'s number has (`COUNT_TEXT_CLASSES` in looks, now
  shared by both). `trailing` stays at the row's end; its page said "beside
  the title", which it never was, and now says where it is.

## 0.57.4 — 2026-10-06

### Fixed

- **Clicking out of a box with a `[`, `@` or `/` list open leaves the box.**
  0.57.3 ended the list on blur, but the closing panel handed focus back to
  the editor (Floating UI's return focus, with `document.activeElement` on
  the body mid-blur). So the click outside put the caret straight back into
  the box. Found on production as QA-1 in Peek and Ship (71a4577b).
  `SuggestionMenu` now closes with `finalFocus={false}`.

### Added

- **`Popover`'s `finalFocus` takes `false`**: nothing is focused on close.
  This is an addition to the prop's type, and no caller changes.

## 0.57.3 — 2026-10-06

### Fixed

- **Leaving the box ends a `[`, `@` or `/` list**, as Escape does. Clicking
  or tabbing into another box closes it, so `isSuggestionOpen()` and
  `isSuggestionActive()` stop counting it (with no grace); coming back finds
  no list, and Enter sends. Before, a list left by a click stayed drawn and
  counted, and Ship's description (and Peek's composer beside a reply box)
  gave Escape away to a list that was not theirs. Switching windows keeps the
  list, and a press inside the list's panel (its scrollbar) no longer takes
  focus from the text (Miky, 2026-10-06). Found by review on ship#260
  (71a4577b). Peek and Ship take it with a bump; no caller changes.

## 0.57.2 — 2026-10-06

### Changed

- **`[`, `@` and `!@` take more than one word**: a space no longer closes
  the list, so `[relay search` finds a title and `@ada lo` a full name.
  The list hides while nothing matches and comes back if the words do; it
  stops at `]` (for `[`), at another `@`, at a new line, at Escape, at a
  pick, or when the caret leaves — so "see [the notes] above" stays text.
  A space straight after the key is prose ("meet @ 5pm", "- [ ] task")
  and opens nothing.
  Found by QA-1 on production during PEE-21's check; the rule is Miky's,
  2026-10-06 (f586437a). Peek and Ship take it with a bump; no caller
  changes.
- **`isSuggestionActive()` and `isSuggestionOpen()` count a list only while
  it shows rows**, not while its trigger listens. Otherwise "meet @ada at
  noon" would leave `@` listening behind a hidden list, and that Enter would
  not send, nor the first Escape cancel an edit. The 100ms grace follows only
  a list that closed, not a keystroke that left it with no rows. Peek's `ComposeBox`,
  `ConversationCard`, `ReplyCard` and `MessageBox` ask them, unchanged.

## 0.57.1 — 2026-10-06

### Changed

- **The block `/` menu hints ```` ``` ```` beside Code**: `formatSection('block')`
  makes a code block, and a backtick makes inline code, so the hint now says
  what makes a block. `formatSection()` keeps `` ` ``. `FormatDef` gains an
  optional `blockTrigger` for it. Ship set this itself (`codeAsBlock` in
  `src/components/editing/slashMenu.tsx`, CON-25) and drops that override
  with this release (CON-32).

## 0.57.0 — 2026-10-05 — 0.56.0, reviewed

A review of 0.56.0 found small things: lists that missed the 2px,
a first folder 4px too low, buttons a keyboard or a touch screen could not
reach. What people see change:

### Changed

- **2px between every picker's rows too**: Select's options (they
  touched), ChipInput's suggestions, and the editor's `@`, `/` and `[`
  rows where a section has no heading, and the search palette (Ctrl+K),
  between its rows and under each heading. Row heights are the same.
- **A heading's buttons show when its title gets keyboard focus**, as a
  row's ⋮ shows when its link does. They showed only once Tab reached one
  of the buttons.
- **Touch screens show every ⋮ and every heading's buttons**: with no
  pointer to hover, they were out of reach. What shares their place (a
  count, a dot) steps aside, as it does under a pointer.
- **A row's label is 4px longer beside its ⋮** when nothing else is on
  the right (the room kept for the ⋮ was 4px wider than the ⋮).

### Fixed

- **The first folder under a tree's title sat 6px under it, not 2.**
  0.56.0 said "none above the first", but a tree with a title still gave
  its first group the 4px; now only a group after a group takes it.
- **A heading's unread dot steps aside wherever it is wrapped**: it moved
  into the ⋮'s place only when it was exactly `<UnreadDot />`; in a
  tooltip or an app's own wrapper it sat beside the buttons instead.
- Checked, nothing to fix: after a ⋮ menu is used with the mouse, the ⋮
  goes once the pointer leaves (the focus comes back to it, but not as
  keyboard focus).

## 0.56.0 — 2026-10-05 — Folders you can manage from the tree

Katerina's work on Peek's Folders (direction A of her proposal, 5 October:
no Folders page; one column, Topics and Folders, managed from ⋮ menus),
and what she ruled while reviewing it in Storybook the same day. It changes
how every app's sidebars and menus look: see "Changed".

### Added

- **A heading's ⋮ menu** — `SectionHeader`, `CollapsibleSection`,
  `NavTreeSection` and `NavTree`'s groups take `menu` (and `menuLabel`): a
  folder's own actions (Start a topic, Rename, Archive…, Delete). It is
  NavItem's ⋮, revealed with the heading's buttons and kept while open.
- **A heading's icon** — `icon` on the same four: a folder before the
  title; the arrow takes its place under the pointer or the keyboard, as a
  row's icon turns into its arrow.
- **A title that opens a menu** — `ContainerHeader` and `ListColumn` take
  `titleMenu`: the title and its chevron are one button opening the
  column's views (Peek's Topics / Folders; an Archive view later).
- `MENU_TRIGGER_CLASSES` and `MUTED_CONTROL_CLASSES` in `looks.ts`, shared by
  `PersonTrigger`, `IconButton` and the title menu.

### Changed

- **One arrow for everything that folds**: a row's 16px arrow (it was 12px
  on headings), the title 8px after it, and an indented section's rows
  under the title (`pl-6`). Peek's Starred and Screener, Ship's and Leaf's
  folder headings.
- **Every Peek section label is Ship's type** (Signal drops the mono
  uppercase micro-label), folding or not. Leaf keeps its own rule.
- **2px between every line of a list**: menus (0 → 2), a tree's and a
  sidebar's rows (1 → 2), under a heading and under a row with rows
  (0 → 2) — as a list column's rows already were.
- **Folders closer**: 4px between a tree's groups (was 8), none above the
  first, so every list column starts 16px under its header.
- **One axis on the right**: a row's ⋮ and its unread dot or urgent mark
  sit where counts and a heading's buttons end; a heading's `UnreadDot`
  sits in its last button's place and steps aside for it.

### Fixed

- **A clicked row kept its focus, and lost its icon and dot** while the
  arrow and the ⋮ stayed hidden (also in Peek's tree). `NavItem` and
  `SectionHeader` reveal on the pointer or the keyboard (`:focus-visible`),
  never on any focus.

## 0.55.0 — 2026-10-05 — A handle on every block

### Added

- **`BlockHandle`** (main entry) **and `EditorBlockHandle`** (in
  `@estiva-app/ui/editor`) — RIC-18: Miky, 2026-10-02, "edit a description
  like a Notion page"; Ship's description is the first caller. The handle
  left of the block under the pointer, and the block's menu behind it.
  `EditorBlockHandle` drags the block and offers Turn into (the caller's
  rows, for a block of text), Duplicate and Delete, then the caller's own
  rows. `BlockHandle` over a document being read offers the caller's rows
  only, so someone who cannot edit can still link to or comment on one
  block (Miky's ruling in the kickoff). Two entries because a reader must
  not download an editor: the main entry still loads no Tiptap.
  - The drag is the browser's own, started as ProseMirror starts one of a
    selected node, so ProseMirror's drop moves the block **with its id** —
    a comment anchored to it still finds it. Measured with a real mouse drag
    in Chromium on the story, not only in jsdom.
  - `duplicateBlock`, `deleteBlock`, `startBlockDrag` and `blockAtY` are its
    actions, exported for a caller that offers them elsewhere. A duplicate
    gets a fresh id from `BlockId`; the original keeps its own.
  - **From Katerina's review in Storybook, 5 October**, each measured with a
    real mouse in Ship, Signal and Leaf:
    - The handle can be reached. The pointer left the frame in the 4px
      between the text and the handle, so the handle went before it could be
      pressed; the 28px gutter is now the block's, as in Notion.
    - Its menu opens on the click (and Enter), not the press, so starting a
      drag no longer flashes it open.
    - A block dragged down the gutter lands by height — the top half of a
      block puts it before, the bottom half after — and a line shows where.
      Over the text the editor still draws and drops. **`moveBlock`** is that
      move; the node moves whole, so it keeps its id.
    - **`blockDropCursor`** draws the editor's drop line in `accent-primary`
      instead of the text's colour: `StarterKit.configure({ dropcursor:
      blockDropCursor })`.

## 0.54.0 — 2026-10-05 — Peek's tree and Ship's sidebar on NavTree

### Added

- **`UnreadDot`** moves into the package from Peek, unchanged: the 6px
  accent dot in a 24px slot, marked `data-unread`.
- **`NavItem` `unread`**: the words and icon brighten, the label is set in
  medium, and the `UnreadDot` sits at the right. **`urgent`** with it draws
  the warning badge in the dot's place (Katerina, 2 October: Peek's row).
- **`bg-nav-active`**, a colour each theme sets: the current row in a
  sidebar. Signal's is its blue (Peek's selected row); Ship, Leaf and the
  rest keep the grey they had. `NavItem` `active` uses it.
- **`NavTree`** grows for Peek and Ship: `titleActions` beside the label, a
  group's `actions`, `trailing`, `open`/`onOpenChange` and `onIntent` (the
  pointer resting 150ms, or the keyboard reaching it); groups and rows read
  as they open (`nodes={null}`, `message`, a node's `hasChildren` and
  `childrenMessage`). With no groups and no `emptyMessage`, it says nothing.
- **`NavTreeSection`**: one group of a `NavTree`, for an app that draws its
  own groups as `NavTree`'s children. Marked `data-nav-group`.

### Changed

- Sidebar rows (`NavItem`, `SectionHeader`'s `row` look) take a `MenuItem`'s
  8px corners, from 6px.
- A `NavItem`'s ⋮ keeps no room at rest: it lands on the count, or on the
  dot, or takes a 24px slot only while it shows, so a label at rest has the
  row's whole width.

## 0.53.1 — 2026-10-03 — A made app stays on its registered port, and its tests ignore .env.local

### Fixed

- **`create-estiva-app` sets Vite's `strictPort`** (docs.estiva.app Quickstart,
  `a7a4ddbb`). Estiva ID matches a redirect exactly, and the relay matches an
  origin exactly, so a made app is registered as `http://localhost:5173/`. On
  a busy port Vite used to move to `:5174`, and the app then failed at sign-in
  with nothing saying why. It now stops at `npm run dev` with "Port 5173 is
  already in use". Only newly made apps change; an existing app adds
  `server: { strictPort: true }` to its `vite.config.ts` itself.
- **A made app's tests pass once `.env.local` is filled in.** Vitest loads
  `.env.local` as the dev server does, so the made `App.test.tsx`, which checks
  the anonymous frame, failed for anyone who had configured sign-in and the
  relay. The made `vite.config.ts` now empties the three `VITE_` settings
  for tests.

## 0.53.0 — 2026-10-03 — `[` draws sections that fill in as answers land

### Added

- **`ReferenceTrigger` takes `sections` and `subscribe`** (PEE-21, slice 3 of
  CON-26: Miky, 2026-10-02, "`[` lists messages and files, ranked by where you
  are"). `sections(query)` answers the labelled groups to draw, already
  narrowed and ordered by the app — Peek and Ship rank them with
  `@estiva-app/conversation`'s `rankReferences` — and an empty one is not
  drawn. `subscribe(listener)` lets the app say a search answer has landed;
  the open list is drawn again for the same query, with no spinner while it
  waits. `ReferenceSection` is the group's type. The redraw is
  `suggestionPopup`'s own `subscribe` and `refresh` options, so any trigger can
  take late data.
- **`CaptionedItem.description`**: a row's second line. The chip does not wear it.

### Changed

- **`SuggestionMenu` keeps a row the person arrowed to** when the list is drawn
  again and that row is still in it (PEE-21 review): a search landing late no
  longer moves the highlight back to the top under the Enter key. An untouched
  list still highlights its first row.

### Unchanged

- `items`, `filterReferences` and `REFERENCE_LIMIT` keep working for an app
  that has not moved to `sections` — no caller changes. Nothing new is drawn:
  the rows, headings and box are `SuggestionMenu`'s as before.

## 0.52.0 — 2026-10-02 — `@`, `!@`, `[` and `/` for every composer

### Added

- **ComposerTriggers in `@estiva-app/ui/editor`** (CON-27, slice 1 of CON-26:
  Miky, 2026-10-02, "all of that should be across apps"). Peek's four composer
  triggers move here unchanged from its `mention.tsx`, `slashCommands.tsx`,
  `MentionMenu.tsx`, `FilesMenu.tsx` and `composerFormats.ts`, so Ship
  (CON-25) takes them rather than copying them:
  - `PersonMention` (`@`) and `UrgentPersonMention` (`!@`), configured with
    the app's `people`, and the `peopleMenu` they open. `urgentPubkeys(editor)`
    is what the write turns into `["urgent", <pubkey>]`.
  - `CaptionedReference` and `ReferenceTrigger` (`[`), configured with the
    app's `items`, its copy and its icons, and the `referenceMenu` they open.
    An app keeps its own node name with `.extend({ name })` and `nodeName`.
  - `SlashCommands` (`/`), configured with `sections`: `formatSection()` first
    (`formatSection('block')` for code as a block), then the app's own rows.
    `typeTrigger('@')` makes a row that opens another list. `FORMATS` and
    `applyFormat` come with it.
  - What a pick writes in the body is `@estiva-app/conversation` 0.3.0's
    (`mentionText`, `messageReference`, `urgentTagsFor`), not this package's.
  - Classes are Peek's, verbatim except the reference chip's `24ch` cap, which
    was an inline `style` and is now `max-w-[24ch]`: the same rule. The
    package's review: Miky, 2026-10-02, landed without Katerina's because
    nothing on screen changes.
- **New optional peer `@tiptap/extension-mention`** (^3.22.1), which Peek
  already installs. Only an app that imports `@estiva-app/ui/editor` needs it.

### Fixed (found reviewing CON-27)

- **A chip survives a copy and paste.** Peek's chips wrote none of their values
  into their HTML, so a mention or a reference that went through the clipboard
  came back with every value null and was sent as `@null` / `null`. The chips
  now carry `data-id`, `data-label`, `data-pubkey`, `data-snippet` and
  `data-uri`, and read them back checked: a `data-pubkey` that is not a 64-hex
  key, or a `data-uri` that is not a `nostr:` reference, is dropped, so crafted
  HTML cannot put another person's key or a foreign link into the body.

## 0.51.0 — 2026-10-02 — A sidebar's tree

### Added

- **`NavTree`**: a sidebar's tree from one nested list (Katerina, 2 October:
  Leaf's folder tree). A quiet label, then each group as the standard
  heading folding its rows, lightly indented under its title; rows under
  rows to any depth. `selected` opens the group that holds the current row;
  `onSelect` is for a router app; `groups={null}` draws a skeleton and `[]`
  the caller's `emptyMessage`; `storageKey` remembers each group.
- **`NavItem` `children`**: rows under a row. The row stays a link; while it
  is pointed at or focused its icon becomes the arrow that folds them, in the
  icon's own place. `defaultOpen`, `open` and `onOpenChange` as
  `CollapsibleSection` has them.
- **`NavItem` `hint`**: shown only while the row is pointed at or focused,
  left of the count (a neutral `Chip`, typically). The label ends with "…"
  before it instead of running under it.
- **`CollapsibleSection` `indent`**: the heading look's rows start under its
  title, 16px in.
- **`SectionLabel` `folds`**, passed by `SectionHeader` whenever it draws the
  chevron. In Leaf a group that folds keeps Ship's type; every other Leaf
  label keeps Signal's micro-label (Katerina's ruling of 28 September,
  narrowed on 2 October). Signal and Ship look as before.

### Changed

- The Collapsible slide is written once (`COLLAPSIBLE_PANEL_CLASSES` in
  `looks.ts`) and shared by `CollapsibleSection` and `NavItem`.
- A `NavItem`'s ⋮ is found by its own marker, so an open arrow beside it
  does not hold it open. No change for a row without `children`.

## 0.50.4 — 2026-10-01 — The `/` menu and a typed `> ` keep the paragraph's comment too

### Fixed

- **`BlockId` hands the id over when the wrap deletes what was typed**
  (MAN-12, found by its production check). 0.50.3 asked whether the
  paragraph's *first character* survived the change. The `/` menu (`/quo`,
  `/bul`, `/num`) and the typed shortcuts (`> `, `- `, `1. `) delete what
  was typed at the very start of the text in the same change as the wrap.
  So on production the quote or list item still got a fresh id. It now asks
  whether the paragraph's own opening survived, which a wrap or a lift never
  deletes and a paste over the whole block does. No API change.

## 0.50.3 — 2026-10-01 — A paragraph turned into a quote or a list keeps its comment

### Fixed

- **`BlockId` hands a paragraph's id to the quote or list item it becomes**
  (MAN-12, found reviewing MAN-11). A wrap left the id on the paragraph
  inside, which `@estiva-app/protocol`'s `fromEditorDocument` flattens and
  drops, and gave the quote or item a fresh one — so the save published it
  under a new id and every comment anchored to the paragraph was detached.
  Now the quote or the list item takes the paragraph's id, the list around
  it gets its own, and the paragraph inside keeps none, as one loaded from a
  stored document has none. Lifting the text back out (turning the quote or
  a one-item list off, Backspace at its start) hands the id back to the
  paragraph instead of minting one. Text a change deleted hands nothing on.
  No API change; Ship's and Peek's editors get it by taking this version.

## 0.50.2 — 2026-10-01 — A pasted block keeps one id, and clicking away writes nothing

### Fixed

- **`BlockId` gives a block that arrives without an id one, as it arrives**
  (MAN-11): a paste, a `/` menu insert (a list and its items, a quote, a
  divider), the paragraph StarterKit keeps at the end, the empty paragraph
  a new editor starts with, and a paragraph lifted out of a quote or a
  one-item list (a wrap or lift step is always checked now). `@estiva-app/protocol`'s
  `fromEditorDocument` mints an id for such a block on every save and the
  editor never got it back, so each blur gave the block a different id: a
  blur with no edit published again, and a comment anchored to it between
  two saves was detached. It fills exactly the blocks the save keeps an id
  for — not the paragraph inside a list item or a quote, which the save
  flattens. The editor's first document is filled when it is created,
  outside the undo history and without an `update`, so opening a
  description is not an edit. A paragraph turned into a heading or code
  keeps its id, as before. No API change; Ship's and Peek's editors get it
  by taking this version.

## 0.50.1 — 2026-10-01 — Enter at the start of a paragraph keeps its comment on its text

### Fixed

- **`BlockId` gives the new half of a split its own id, as the split
  happens** (MAN-10). ProseMirror copies a split node's attrs to both halves,
  so Enter at the very start of a paragraph put a copy of its id on the new
  line above. Once something was typed there, the save could not tell the
  halves apart, and the id — with every comment anchored to it (SPEC §13.6) —
  went to the new line. Now, in the same transaction (so an undo takes it
  back), a repeated id stays with the copy the original block's text carried
  on into, read from the change's mapping: the lower half for Enter at the
  start, the upper for Enter anywhere else, and the original — not the copy —
  when a block is pasted above itself. An unknown block always keeps its id.
  Where the change says nothing, it falls back to `@estiva-app/protocol`
  0.26.1's rule (the copy that holds text), which `fromEditorDocument` keeps
  as the backstop. Most keystrokes skip the check: only a step that brings in
  blocks can make a repeat. No API change; Ship's and Peek's editors get it
  by taking this version.

## 0.50.0 — 2026-10-01 — Words before a form's fields go inside the form

### Added

- **`estiva/no-restyled-part` refuses a `Form` spaced from outside**: a box
  of your own, with a gap (`gap-*`, `space-*`, on its `className` or a part's
  `bodyClassName`), holding the form and something beside it. The gap above
  the first field is then the box's, not the form's 24px. The fix is to put
  the words inside the form, as one block before the fields, as Peek's
  `MoveDialog` does. Katerina, 1 October: Peek's and Ship's Archive read 12px
  between its sentences and the Resolution field, where Move reads 24px. On
  the apps' main it finds those two and nothing else; the package has none.

## 0.49.0 — 2026-10-01 — A dialog's title keeps to one line, and a field needs a form

### Added

- **`estiva/no-field-outside-a-form`**, an app rule that blocks: a `Field`,
  `TextInput` or `Textarea` with no `Form` around it in its file (the
  palette's `CommandPaletteForm` counts as one). Without a form nothing owns
  sending the field — Enter and Ctrl+Enter, `busy`, focus after. A question
  with a field is `DialogShell` with a `Form`, never a field inside
  `ConfirmDialog`. `EditableText` and `SearchInput` pass. Katerina, 1 October,
  after Peek's and Ship's Archive dialog. On the apps' main today it finds
  their two Archive dialogs (fixed in each app) and Peek's launcher fields,
  which sit in the palette's form and take an escape.

### Fixed

- **A long dialog title lost its top.** `DialogShell` (and so every
  `ConfirmDialog`) let its title wrap to two lines inside the 48px bar. It
  keeps to one line now and ends in "…"; the bar and the ✕ do not move.

## 0.48.0 — 2026-09-30 — The block nodes, in the editor corner

### Added

- **`BlockId`, `UnknownBlock`, `ReferenceNode`, `AttachmentNode`** in
  `@estiva-app/ui/editor` (MAN-9): the Tiptap nodes an editor of a SPEC §13.3
  block document needs beside StarterKit and TableKit — an id on every block
  as `blockId` (drawn as `data-block-id`, as `RichText` does), a block the
  editor has no design for kept whole, a `nostr:` reference as an atom, and a
  file with every `imeta` field declared. The reference and the file take the
  app's own view through `configure({ view })`, and draw as text without one.
  Moved from Ship's `src/components/ui/editorSchema.tsx` (RIC-14, SHI-2):
  Peek edits Ship's descriptions from a card, and an editor without these
  re-mints every block id on save and detaches each anchored comment. They
  pair with `@estiva-app/protocol` 0.26.0's `toEditorDocument` /
  `fromEditorDocument`; this package still does not depend on protocol.
  Nothing existing changed.


## 0.47.0 — 2026-09-30 — The close: the status tool knows the next phase, and reads what CI reads

### Added

- **A ticket can be moved to the next phase** (`later` on the ticket list).
  `gates:status` still checks it, shows it ⏭ with the reason under it, and
  the closing ticket's "every other ticket" no longer waits for it. The
  summary counts them: `⏭ 7 next phase`. UIG-26, Katerina's ruling of 30
  September.
- **`nameableParts`** in `@estiva-app/ui/registry`: the parts a usage page
  may name under When and When not, the package's and the app's own.

### Fixed

- **`gates:status` read a usage page as broken when CI passed it.** Its
  contract check knew only the app's own parts, so a *When not* naming a
  package part (`ListColumn`, `Panel`) failed there and passed in
  `estiva-ui check`: six of Peek's pages. Both now read `nameableParts`.
- **A made app's UIG-33 row printed with no title.** A test now holds every
  row an app checks to a title.
- **The skill's Gotchas are brought up to date** (R21): a header row is
  `Panel` now, not `ContainerHeader` alone; a panel's body scrolls; a class
  list joined by hand is read since 0.44.0.

### What an app does to take it

- Bump `@estiva-app/ui` and its lockfile entry. Peek's UIG-17 reads 2 of 2
  once it takes this.
## 0.46.0 — 2026-09-30 — Ship's blue reads as text, and a sidebar row's own menu

### Added

- **`NavItem` `menu`** (UIG-44): the row's "More options" menu. Pass the
  `MenuItem`s; the row draws a vertical ⋮ beside its link, shows it while the
  row is pointed at, focused or its menu is open, fades the count under it, and
  keeps the row's hover look while the ⋮ is used. With no count, the count's
  place is kept so a long label stops before the ⋮. `menuLabel` names it
  (default "More options for {label}"). Without `menu` the row is unchanged.
- **`SectionHeader` `look`** and **`CollapsibleSection` `look`**: `quiet`, a
  small grey label over a list with its action held on screen ("Folders", with
  its +); `row`, a fold that is a row among rows (a folder in a sidebar), its
  title at a row's size and colour and its rows indented under it. Katerina's
  pick from Leaf's vision sidebar (30 September). The row's look is NavItem's,
  written once in `looks.ts`.
- **The token `--accent-text`**, the accent as text, in every theme. Brand
  `Chip`, a person `InlineChip`, your `Reaction` and the palette's hint number
  draw with it.

### Changed

- **Ship's theme only**: the blue as text is lighter (`--accent-text` #9ca3e7,
  `--info-default` #94a9f0; 2.7:1 → 6.6:1 on a tag, 4.0:1 → 6.9:1 on an info
  banner), and the fills behind them (`--accent-muted`, `--info-muted`) are the
  neutral grey instead of navy. Buttons keep #4b58d4. Other themes draw exactly
  as before.

## 0.45.0 — 2026-09-29 — The editor menus: one list for / and @, and the selection toolbar

### Added

- **`SuggestionMenu`**: the list a text editor opens as you type, `/` for
  commands and `@` for people, while focus stays in the text. The package
  `Popover` at the caret; ↑ and ↓ (wrapping), Enter, the pointer, a press that
  chooses without taking focus; back to the first row when the list changes;
  a listbox of options, with the editor pointing at the active one. Sections
  with headings, tall rows with a face, keys you could type instead, Enter's
  hint. UIG-31: what Peek's `SuggestionPopover` and its four menus each wrote,
  once, now that Ship's description needs a `/` menu too (Katerina, 29
  September).
- **`@estiva-app/ui/editor`**, a corner of the package for apps with a Tiptap
  editor (her ruling, 29 September: one corner, option A). Its own bundle, so
  the main entry stays free of Tiptap; the Tiptap peers are optional. It draws
  with the main entry's parts, never a copy of them.
  - **`SelectionToolbar`** and **`KeptSelection`**: Peek's selection toolbar,
    moved here at her word, unchanged but for two props: `marks` (bold,
    italic, underline by default; code available) and `link` (the Link button
    and its field; off by default).
  - **`suggestionPopup`**: the `render` of a Tiptap suggestion plugin, drawn as
    a `SuggestionMenu`; **`isSuggestionActive`** and **`isSuggestionOpen`**, so
    the key that chose a row does not also send or cancel.
  - **`normalizeHref`**: what a typed address becomes (`https://` for a bare
    host; `http`, `https` and `mailto` only).
- **`shortcutLabel`** and **`isApplePlatform`**: a key named in words for the
  platform (`Cmd+B`, `Ctrl+B`), never a glyph.

### Changed

- `no-rebuilt-behaviour` names `SuggestionMenu` for a list an editor drives.
- The catalogue reads the editor corner too, each entry with its own import
  path: 100 names over 63 files (86 components, 13 helpers, 1 hook).

### What an app does to take it

- Nothing, unless it has an editor. **Peek** draws its `/`, `@`, `!@` and `[`
  lists with `suggestionPopup` and takes `SelectionToolbar` and
  `KeptSelection` from `@estiva-app/ui/editor`, deleting `SuggestionPopover`,
  its own `SelectionToolbar`, `keptSelection` and the popup controllers in
  `mention.tsx` and `slashCommands.tsx`, and with them the seven escapes that
  named UIG-31. One difference in Peek: the `@` list's arrows wrapped at
  neither end; the shared list wraps, as `/` already did.

## 0.44.1 — 2026-09-29 — The RichText check stops flagging a feed

### Fixed

- **`gates:status` UIG-30 flags only a file that takes the text tree.** It
  flagged any file that imports from `@estiva-app/protocol` and draws a
  `<blockquote>` or an `<ol>`, so Ship's Activity, a feed of related
  conversations that imports only `Imeta`, failed it. It now looks for the
  text tree's names (`toRenderTree`, `RenderBlock`, `RenderInline`, the
  inline parsers) in that import. The two renderers UIG-30 replaced are
  still caught.

### What an app does to take it

- Nothing. Ship's UIG-30 reads 2 of 2 once it takes this.

## 0.44.0 — 2026-09-28 — The gates read three places they missed

### Changed

- **A class behind an arbitrary variant is read.** The type-ramp, palette,
  raw-colour and opacity rules read only plain variants, so
  `[&_pre]:text-sm`, `group-hover/row:bg-gray-100` and `!text-sm` passed.
  They read every variant now, as the hand-written-value rules already did
  (UIG-42).
- **A class list joined by hand is read.** `['text-sm', 'p-2'].join(' ')`
  passed every rule: the Tailwind plugin stops at a function call. A new
  rule, `token-joined`, reads each class in the list with the same patterns
  and messages, as `token-joined/classes`, `/values` (errors) and
  `/spacing` (warnings). A sentence joined with spaces passes.
- **A box that centres or pads a page `EmptyState` is refused**
  (`no-handmade-empty-state`, UIG-42). The state centres itself in the room
  a flex column gives it; a box that places it can push it out of the middle,
  as one did on the starter's home page (UIG-10). The flex column it asks
  for passes, and so does any box round a `section` state.

### What an app does to take it

- **Peek:** its direct-message view with nothing open draws `<EmptyState />`
  in a box that centres it. Drop the box; the screen is byte-identical
  without it.
- **Ship:** the story `ProjectCard` "Nothing archived" pads a page state.
  It is a stage: keep it with a reason, or drop the box.
- **Leaf:** nothing.
- The colour and size checks find nothing new in any of them. An escape for
  a joined list names `token-joined/<rule>`.

## 0.43.0 — 2026-09-28 — The palette draws a proposal

### Added

- **`CommandPaletteProposal`: something the palette offers to make, before
  anything is made.** A card above the rows: where it would be made
  (`source`, with the app's `mark`), then what it would be, in a sentence.
  Peek's launcher drew its Make card by hand inside a `Card`; this is that
  look, unchanged, drawn by the palette as its ruling P4 asks of Ask, Draft
  and Make (UIG-40, Katerina, 28 September). Story *Proposal*.
- **`gates:status`, UIG-40:** the package exports it.

Nothing existing changes: no prop, class or token was renamed or removed.

## 0.42.0 — 2026-09-28 — Fields 24px apart, and one hover per field

### Changed

- **`Form` places its fields: one column, 24px apart.** It drew no layout and
  every caller chose the space between fields, three ways: Peek's dialogs
  8px (the label's own distance from its box, so a label sat as close to the
  field above as to its own), Ship's 24px, the launcher 16px. Katerina, 28
  September: the package owns it, 24px. `CommandPalette`'s fields are 24px
  apart too.
- **`no-restyled-part` refuses a layout passed into a `Form`**: a display, a
  direction, a gap, a grid or an alignment. Its own space around and size
  still pass.
- **A field is one hover.** The label, the space under it, the box and the
  line under the box: the pointer anywhere on a `Field` strengthens the box's
  border, as the box alone did (Katerina, 28 September). A focused box keeps
  its focus colour; a switched-off one no longer lights up when its label is
  hovered, which it did before.

### Added

- **`<Form layout="free">`**, for a form that is not a list of fields — a
  field and its button, a composer. It places nothing, and `className` lays
  it out, as every form did before.

### What an app does to take it

- A `Form` with `className="flex flex-col gap-…"`: drop those classes (the
  lint names them). Its fields move to 24px apart.
- A `Form` that is a row or a composer: add `layout="free"` and keep its
  classes.
- A `Form` with no `className` now stacks what is inside it 24px apart; with
  one child nothing moves.

## 0.41.0 — 2026-09-28 — A row that is one link

### Added

- **`<Link cover>`: a row that opens one thing wherever you click it.** The
  link lays an invisible layer over the nearest `relative` box, a row or a
  table row, and the keyboard ring moves onto that layer, round the whole row
  instead of round the words. The row keeps its own size, fill and hover.
  Both apps stretched a link over its row by hand under an escape (UIG-33);
  Katerina picked a setting on `Link` over a new row part on 28 September,
  from photos showing it identical to what the apps draw today.
- **`<Chip href>`: a chip that is a link.** A real anchor with the chip's
  round shape, so its keyboard ring is round, and `relative`, so inside a
  covered row it still opens its own thing. A router app passes `onClick`,
  as with `Link`.
- **`gates:status`, UIG-33 in an app:** the installed package has both, and
  no file in `src` puts `after:absolute` on a link itself.

### Changed

- The `no-restyled-part` message for `Link` names `cover` beside `variant`
  and `truncate`, so a hand-stretched link is told what to use.

Nothing existing changes: no prop, class or token was renamed or removed, and
a `Link` or a `Chip` without the new props draws exactly as before.

## 0.40.0 — 2026-09-28 — RichText: formatted text in one look for every app

### Added

- **`RichText`: the protocol's text tree, drawn.** Headings, paragraphs, both
  lists, a quote, code in a sentence and as a block, a divider, a table and
  links. Peek's `MessageBody` and Ship's `RichText` drew the same tree two
  ways and had drifted (UIG-30); the look is Katerina's twelve picks of
  28 September, made from photos of both apps. It takes the parsed tree
  (`blocks`), not the text, so the package does not depend on
  `@estiva-app/protocol`; the protocol's `RenderBlock` fits `RichTextBlock`.
  Links are found in every run that is not code. What a word points at stays
  the app's: `renderReference`, `renderText`, `renderBlock`. `size="small"`
  keeps every structure one step down, for an item inside a card.
- **`richTextClassName(size)`: the same look for an editor's root**, so what
  is being written looks the same as what is read.
- **`bg-code`, a colour token:** the fill for code and a table's header row.
  The dark themes keep `bg-active`; `light` takes `#E9E9EB` and `leaf`
  `#e9e9ea`, lighter than `bg-active` on a white card (Katerina, 28 September).
- **`gates:status`, UIG-30 in an app:** no file in `src` both imports
  `@estiva-app/protocol` and draws a `<blockquote>` or an `<ol>` itself.

Nothing existing changes: no prop, class or token was renamed or removed.

## 0.39.0 — 2026-09-28 — AppShell's third manner, inset

### Added

- **`<AppShell variant="inset">`: the structured frame the other way round.**
  The TopBar and the Sidebar stand on the ground with no line or surface, and
  the content is a Card on it: 16px from the right and bottom, as the floating
  card is, with 8px corners. Linear's layout, as a choice an app makes in any
  theme rather than a theme's (Katerina, 28 September). The Sidebar learns it
  from the frame, so the caller passes nothing; `TopBar` gains the same
  `inset` manner. Stories *Inset* and *Inset with banner*.

`solid` and `floating` are unchanged: their five stories in Signal and Ship
are pixel-identical to 0.38.0.

## 0.38.0 — 2026-09-28 — the Leaf theme, and tooltips and fields with colours of their own

### Added

- **`leaf`, Leaf's theme: Linear's light colours on the same tokens.** Read
  from the Linear app itself (its named `--color-bg-*`, `--color-border-*`,
  `--color-text-*` and `--focus-ring-color`), turned from LCH into sRGB by
  Chrome. Menus and the toolbar are white; tooltips are dark. Where Linear
  names no colour, the light theme's stays, marked in `tokens.css`. After
  Katerina's review: lines one step darker so cards and chips show, an inset
  fill that is not the ground, a see-through hover, and a readable warning.
  Select it with `data-theme="leaf"`; `create-estiva-app --theme leaf` offers it.
- **A `leaf:` variant**, like `signal:` and `ship:`. Keys, the palette's hints,
  the Menu's move target and section labels are mono in Leaf, and every toast
  is one grey pill with an edge and a shadow, as in Signal.
- **Tooltips have their own colours:** `bg-`, `text-` and `border-tooltip`,
  and the same three for a shortcut key on one (`Kbd tone="tooltip"`, which
  `Tooltip` passes). The Lightbox's close button wears them too.
- **Fields have their own colours:** `bg-`, `border-` and `shadow-field`, used
  by TextInput, Textarea, Select, SearchInput and ChipInput.
- **Every docs page draws, in the gate job** (`npm run test:docs`): the built
  Storybook, each docs page opened in Chromium.
- In Storybook, the docs pages follow the theme: light chrome under a light one.

Every existing theme keeps exactly what it drew: its tooltips, keys and fields
take the colours they had. Measured against 0.37.2 in Signal and Ship: 38
pictures, pixel-identical.

### Fixed

- ErrorBoundary's docs page crashed on `{label}` in its prose from 0.25.0 on.
- Stories: AppShell's empty state is centred (no `h-full`), Tooltip's toolbar
  story is a Toolbar, the selection toolbar lost its double padding, and
  MenuItem has one Submenu story, the working one.

## 0.37.2 — 2026-09-27 — create-estiva-app runs from npm again

### Fixed

- **`create-estiva-app` runs from `npx` in an empty folder again.** From
  0.34.0 to 0.37.1 it stopped before writing a file, with "Cannot find
  package 'typescript'": it loaded the lint rules, and one of them imports
  TypeScript, which npm does not install with this package. It now reads
  the rule names from a file with no imports. A test walks the built
  command for any package npm would not install, and CI runs the command
  from the packed package in an empty folder.

## 0.37.1 — 2026-09-26 — Panel fills any box

### Fixed

- **`Panel` fills a plain box with a height**, not only a flex column. In
  0.37.0 a panel in a plain box grew past it instead of scrolling: moving
  Peek's thread panel onto it pushed the reply box out of its frame in
  Storybook. Caught before any app took 0.37.0. A new story, *In a plain
  box*, holds it.

## 0.37.0 — 2026-09-26 — scrolling comes from the package

Katerina, 26 September: "I want the scrolling to work from the package, not a
fix in each app". Peek's panel beside a Ship file cut off a long description,
because the app built it from the package's header and a box of its own.

### Added

- **`Panel`**: a panel of a page. Its name in a `ContainerHeader`, a body that
  scrolls whenever it is taller than the room it has (`bodyClassName`,
  `bodyRef`, `onBodyScroll`), and a `footer` that stays put under it, such as a
  reply box. It keeps a crash inside itself, as `ListColumn` does.
- **`no-handmade-header` refuses the package's `ContainerHeader` on its own in
  an app**, naming `Panel`: a header over a box of the app's own is a panel
  made by hand, and the box is what forgets to scroll. A header drawn by hand
  now names `Panel` too. The package's own parts are not read. On main it
  refuses 8 places in Peek and none in Ship.

### Changed

- **`ScrollArea`'s bar shows whenever there is more to scroll to**, not only
  while the pointer is over the region or it is moving. A long list said
  nothing about its length until someone hovered it: Katerina found Peek's
  folder list in the File page's side column looking complete. A region with
  nothing more to show still has no bar. Every `ListColumn`, `Sidebar`, menu
  and dialog that scrolls gets it, in both apps, with no change of theirs.

## 0.36.0 — 2026-09-25 — Katerina's rulings on the audit and the second review

Everything she ruled on 25 September that the package holds. A made app gets
all of it from its first commit.

### Added

- **`estiva-gates ci`** (R13): CI's job `gate` as one command, the same in
  every repo. The gate lint and its count; **the count committed** (B2: a pull
  request that moves what the gate finds and leaves the old count fails); the
  token contract; the catalogue; and **the wall's own settings** (B13): the
  committed editor hook refuses a raw button, and every folder the gate skips
  is named on the debt page. `gates:status` counts a job that runs it as
  running the scripts it runs.
- **Every escape listed, with its age** (B1): `gates:status` shows the total
  and the ones older than 30 days, `-- --escapes` every one. It reads the
  gate's markers and the token lint's directives; age comes from git.
- **`estiva-gates name-escapes`** (B3): once, after taking this release, it
  writes the rule into every escape marker.
- **The editor hook runs the token contract** (B4): a raw colour or a
  hand-written size is refused before the write. A copied look, which only
  warns, reaches Claude as a note on a write let through (R10).
- **A clickable plain element is refused** (R5): `<div onClick>`, and any
  plain element with a press handler, names `Button`, or `Card` with `href`.
  A handler that only stops the click passes.
- **The gate draws every story** (R19): `npm run test:stories`, with axe off.
- **The code under every page's How compiles**, in the gate (R18).
- **When not names the part to use instead** (B8), or starts a line "No
  alternative:" saying why there is none. The package's page test and every
  app's `estiva-ui check` hold it.
- **`gates:status` in an app** lists the parts nothing uses, for Katerina to
  rule on (R20), and counts the one-offs with no Storybook link (R22).

### Changed

- **An escape names the rules it keeps off** (B3):
  `// @estiva-escape(<rule>): <reason>`. An unnamed marker is an error that
  shows the named form, and a marker keeps off only the rules it names.
- **`style` on a part passes placement only** (B6): a corner, an opacity or a
  weight is refused as it is in `className`. The token lint reads a style's
  quoted keys, and follows `style={name}` to its `const` (R9,
  `token-style/no-token-style`).
- **A reusable app part links to its page** by the page's `<Meta title>` when
  it has no story file (B10): every reusable part in Peek and Ship now links.
  One with no link fails `estiva-ui check`; a one-off needs none.
- **What a part owns is worked out from the code** (B9): the Base UI parts it
  draws, and what the part it returns at its root owns, followed through parts
  inside parts. App parts inherit it.

### What an app does

Take this release, then:

1. `npx estiva-gates name-escapes`, and commit what it rewrites.
2. Put `npx estiva-gates ci` in the job `gate` in place of its steps.
3. Name every folder the gate skips on `docs/GATES-DEBT.md`, with why.
4. Fill the When not lines `estiva-ui check` names, with the words Katerina
   approved.

## 0.35.2 — 2026-09-25 — the fixes the second review asked for

Found by the re-review after the audit before UIG-26 (R6, R14–R18).

### Added

- **`estiva-ui check` refuses a usage page that names what is not there**: a
  part named in bold or backticks under *When* or *When not* that neither the
  package nor the app has, and a story a **Seen in** line names that neither
  Storybook has. FOL-23 left seven Peek pages naming deleted parts and stories.
- **"Choosing a component" names every part with a page**, and a test holds it.
  It had no row for ContainerHeader, ListColumn, ScrollArea, Lightbox,
  ErrorBoundary or Chip.
- **`find` notes a neighbour whose checkout is behind main**, as last fetched.

### Changed

- **The gate and the hook read every script type in an app's `src`**:
  `.js`, `.jsx`, `.mjs`, `.cjs`, `.mts` and `.cts` too. The package's own gate
  stays `.tsx`.
- **The Storybook-map check** reads the headings from Storybook's own index,
  understands `storySort: { order: [...] }` and bulleted Introductions as well
  as Peek's forms, and runs in the package's own check too. The package's
  order names Layout, last, where it already sat.
- **An app page's code must sit under *How* itself**, not in a later section.

### What an app does

Take this release. `estiva-ui check` may now refuse pages that name deleted
parts or stories, or a heading order that has drifted: fix the lines it names.
Peek (#364) and Ship (#195) carry those fixes.

## 0.35.1 — 2026-09-25 — a made app is green on its first commit again

Found by the re-review after the audit before UIG-26.

### Fixed

- **A made app's required `gate` failed on its first commit.** Its Storybook had
  no `tags: ['autodocs']`, so the home page's stories had no Docs page, and
  `registry:check` refused the catalogue's link to it ("pages-home--docs" leads
  nowhere). Probably since 0.27.0, when the link check came in. The made
  `.storybook/preview.tsx` now turns Docs pages on, as Peek's and Ship's do;
  proved with the real CLI on a made app, both ways.
- **`gates:status`'s hook check names the button.** It passed on any exit 2; in
  this package a new file is refused for having no page, so the check could pass
  without the button being read. The probe is nested, and the refusal must name
  `<button>`.

### What an app does

Nothing. An app made before this adds `tags: ['autodocs']` to its
`.storybook/preview.tsx`.

## 0.35.0 — 2026-09-25 — the gates, fixed after the audit before UIG-26

An audit of the UI Guardrails against the plan they were built from found five
things broken and two gaps in what a new app gets (docs/GATES.md, the audit).

### Added

- **`estiva-ui check` holds an app's map of its Storybook against it.** The
  heading order in `.storybook/preview.tsx` (`const HEADINGS`) must name every
  top-level heading and nothing else; the Introduction page
  (`src/stories/Introduction.mdx`) must name exactly the sidebar's headings in its
  table, and its "**N parts worth reusing**" must be the catalogue's count. Each
  runs only when the app keeps that map. Moved from Peek's own status checks,
  which ran only in `gates:status` and read a gitignored `registry.json`.
- **`gates:status` says how far each checkout is behind main**, after fetching
  it: a copy seven commits behind once reported a finished ticket as not started.

### Changed

- **The editor hook fails closed.** A gate that cannot run — no ESLint in the
  app's install, a config that does not load — refuses the write with exit 2 and
  asks for `npm ci`. It used to crash with exit 1, which Claude Code lets through.
- **`gates:status` runs the committed hook** on a raw `<button>`, as Claude Code
  would, and passes only on exit 2. It used to pass any command containing
  "gates", so a hook pointed at a missing install read as done.
- **A made app's `gate` job runs the token lint**, as Peek's and Ship's do; it ran
  only in `check`, which no merge requires. Its `CLAUDE.md` points at the skill
  for what the gate refuses, instead of listing three of the rules.
- **Ship is read at the top of its repository** (PER-19 moved it out of `web/`):
  `gates:status`, `gates:compare`, and this repository's rules and skills.

### What an app does

Take this release, and run `npm ci` in the repository's top folder. Then:

- **Peek:** fix `src/stories/Introduction.mdx` (the count, and the Huddles row)
  and the Huddles entry in `.storybook/preview.tsx`'s `HEADINGS`, or `gate` fails;
  delete the three checks this release takes over from `scripts/gates-checks.mjs`.
- **Ship:** nothing more.

## 0.34.0 — 2026-09-24 — UIG-25: a look copied by hand is warned about

### Added

- **`estiva/no-copied-look`, a warning** (Katerina, 13 September: likeness is a
  judgement, so it never blocks), in `recommended` and in the package's own set;
  `strict` makes it an error. A class list that shares four or more look words
  with a part's look, covering 80% of the shorter list, is a copy: in an app the
  message names the part to use; in the package it says to write the look once
  in `src/looks.ts`; a copy of a shared `…_CLASSES` constant is told to use it.
  Placement words never count. A part's look in its own file, and a component
  named like the part it wraps, are left alone.
- **`registry.json` records each part's looks** (`looks`, optional), so an app
  compares against the parts of the package it has installed, and a part added
  later is covered with no change to the rule. A part's look includes a shared
  look it imports.
- **`SectionLabel` takes `tone="muted"` and `truncate`**, for a label that marks
  a place in a list, such as Peek's date line.
- `MIN_SHARED` and `MIN_COVER` are exported from `@estiva-app/ui/eslint`.

### Changed

- **Looks shared by several parts are written once**, in an internal
  `src/looks.ts`: the field box, words, sizes, disabled look and focus ring
  (TextInput, Textarea, Select), the input shell (SearchInput, ChipInput), the
  floating surface (Menu's panel, Tooltip), the chip's words (Chip, Reaction's
  count) and the bare input (SearchInput, ChipInput). 58 before-and-after photos
  are identical to the pixel.
- Stories draw their frames with `Card` and `MenuPanel` instead of typing them.
- `gates:status`: UIG-9's check lets any fingerprint rule follow the three app
  rules; UIG-25 checks the rule, the catalogue's looks and its tests, and its
  probes use today's `SectionLabel`.

### What an app does

Take this release. The gate count gains `estiva/no-copied-look` with its
warnings; nothing blocks. A warning says which part a class list copies: use
the part, or keep it with an escape and its reason.

## 0.33.0 — 2026-09-24 — UIG-24: the browser's tooltip is refused

### Added

- **`estiva/no-native-title`**, in `recommended` and in the package's own set.
  It refuses a `title` attribute — the browser's grey hover box — and names
  `WithTooltip` and its page. It fires on a plain element, and on a part of the
  package (or an app's wrapper of one) that hands `title` on to its element, as
  `<Button title>` does. It passes the parts whose `title` is their own heading
  (`PARTS_WITH_A_TITLE`, held to the catalogue by a test), an `<svg>`'s
  `<title>` element, the app's own components, and a story's `title`. Over the
  three repos it finds none today; on older commits it finds the Folders
  conversation's timestamp (peek `3dc663b~1`) and the six `Reference` titles
  UIG-14 converted.
- `PARTS_WITH_A_TITLE` is exported from `@estiva-app/ui/eslint`.

### Changed

- `gates:status`: UIG-9's check lets any fingerprint rule follow the three app
  rules, not only `no-handmade-*`; UIG-24 checks the rule, its cases, and the
  package.

### What an app does

Take this release. The gate count gains `estiva/no-native-title`. A `title` on
an element becomes `WithTooltip` (or `IconButton`'s `tooltip`), or keeps an
escape with its reason.

## 0.32.0 — 2026-09-24 — UIG-23: a hand-made empty state is refused

### Added

- **`estiva/no-handmade-empty-state`**, in `recommended` and in the package's
  own set. It refuses two things, each naming the scope to use:
  - **a line drawn by hand**: a box holding only words (a short line, a name
    may sit in it) that shows where a list's rows would be when the list is
    empty — one side of a condition whose other side is the list, or under a
    condition that asks whether it is empty (`rows.length === 0`,
    `!rows.length`, `isEmpty(rows)`). It reads where the line sits, not what
    it says: words missed four of Peek's dialogs ("There is nowhere else to
    move it…") and fired on a hint beside a button;
  - **a `page` state that cannot centre**: a `page`-scope `EmptyState` inside a
    `ScrollArea` whose `contentClassName` does not fill it, drawn there
    directly or by one of the app's own components, followed into its file.
    That is how four arrived on Peek's Folders page in one merge (`7f22e5e`).
  Over the three repos it found Peek's four dialogs and two package stories,
  and on older commits every case the ticket names; it stays silent on the
  hint, the status note and the launcher's replies.

### Changed

- `FilePicker` and `ReactionPicker` stories draw their empty lines with
  `EmptyState`. The file picker's line is the section manner now, 12px muted.
- `gates:status`: UIG-23 checks that the rule is on for the apps and is tested
  on the ticket's cases.

### What an app does

Take this release. The gate count gains `estiva/no-handmade-empty-state`. A
line saying there is nothing, drawn where a list's rows would be, becomes
`EmptyState` (`scope="section"` inside a section, `scope="page"` for a whole
page), or keeps an escape with its reason.

## 0.31.0 — 2026-09-23 — UIG-22: a hand-made header bar is refused

### Added

- **`estiva/no-handmade-header`**, in `recommended` and in the package's own
  set. It refuses a column's header bar drawn by hand: a row first in a column,
  with side padding of its own and a title in it, where the column fills its
  height or the row has a header bar's height or hairline. It reads the shape,
  not the class names, and names `ContainerHeader`. It leaves alone a group
  heading in a list, a label strip on a card and a row a person presses. Over
  Peek and Ship it found three (Peek's `FilesPanel`, `ThreadPanel` twice) and
  would have found both panes the Folders work once headed by hand.

### Changed

- **`DialogShell` draws its bar with `ContainerHeader`**, with the dialog's own
  18px title and the Close part as its action. Every dialog, confirm and
  palette story photographs the same, in both themes.
- `gates:status`: the apps' UIG-22 probe is the Folders pane's own row; a group
  heading must pass.

### What an app does

Take this release. The gate count gains `estiva/no-handmade-header`. A header
row drawn by hand at the top of a column becomes `ContainerHeader`, or keeps an
escape with its reason.

## 0.30.0 — 2026-09-23 — UIG-21: CLAUDE.md becomes an index

### Added

- **The token lint refuses a plain `tailwind-merge`.** `tokenLint` (and so
  `tokenConfig` and every app's token lint) reports an import of
  `tailwind-merge` and names the package's `cn()`: stock tailwind-merge does not
  know the type ramp and drops `text-body-2` beside a text colour. This was a
  sentence in all three repositories' CLAUDE.md, and nothing checked it. The
  package's own `src/cn.ts` keeps its import, with a reason.
- **`gates:status` measures what loads into every Claude session**: a helper,
  `instructions(limit)`, counts `CLAUDE.md` with every file it imports with
  `@`, and refuses a `.claude/rules` file with no `paths:` (it would load in
  every session). UIG-21's checks use it, for the package and each app, with
  the token lint in CI's `gate` job and the `tailwind-merge` probe.

### Changed

- **CI: the token lint runs in the `gate` job**, the only one a merge
  requires. It ran in `check`, which does not block a merge.
- **ScrollArea's page and stories** put the padding on `contentClassName`, as
  the component's own comment says; the `max-h` cap goes on
  `viewportClassName`. Nothing in the component changed.
- **The skill names both exception forms**: a gate escape is
  `// @estiva-escape: <reason>`; a token-lint one is
  `// eslint-disable-next-line <rule> -- @estiva-escape: <reason>`.

### What an app does

Take this release. Move the token lint into CI's `gate` job. An app that
imports `tailwind-merge` anywhere gets an error naming `cn()` (Peek and Ship
import it nowhere).

## 0.29.0 — 2026-09-23 — UIG-20: the Claude skill, and one search from anywhere

### Added

- **The Claude skill.** `skill/estiva-ui.md` is its text, once, in the package:
  when it applies, five steps with the search first, and 24 Gotchas, the
  mistakes made here more than once (`docs/GATES-SKILL.md` reconciles them
  against 542 recorded defects). A repository loads it with a loader,
  `.claude/skills/estiva-ui/SKILL.md`, that holds only the trigger and a line
  reading the installed package's text in.
- **`estiva-ui skill`** writes that loader, and allows `npm run ui:find` in the
  repository's `.claude/settings.json`. `--out <folder>` writes one for a folder
  that holds the repositories. **`estiva-ui check` fails when the loader is
  missing or differs**, so every app's `gate` job holds it. An app made by
  `create-estiva-app` gets both.
- **`estiva-ui find` with nothing else typed searches every app beside it**:
  a folder, or one folder inside it, that installs `@estiva-app/ui`. Found, not
  named, so it answers the same from any repository, from Ship's `web/`, or from
  the folder that holds them. Each app once: a worktree or a second copy is
  skipped. `--here` searches no neighbour; `--also` still names them.
- **The editor gate's hook searches first.** The first Write of a new file that
  draws a new part is stopped once, with what `estiva-ui find` has for the
  part's name. Writing it again goes through.

### Changed

- **Ranking:** a package part whose name carries one of the words comes before
  an app's part answering as many. "panel header" now answers `ContainerHeader`
  first, not an app's own `Header`.

### What an app does

Take this release (it carries 0.28.0's UIG-37 too, so one bump takes both), change `ui:find` to `estiva-ui find --repo <name>` (no
`--also`), run `npx estiva-ui skill`, and commit the loader and settings.

## 0.28.0 — 2026-09-23 — UIG-37: the gates know TypeScript's rule names

### Added

- **`tokenConfig()`** in `@estiva-app/ui/gates`: the token lint on its own, as
  an app's `eslint.tokens.config.js` runs it, shaped like `gateConfig`. It takes
  `quiet` (plugins whose `eslint-disable` comments appear in the source, every
  rule off), `ignores`, and `tokenLint`'s own options. An app's file becomes
  `export default tokenConfig({ quiet: { 'react-hooks': reactHooks } })`.
- **`gates:status` checks UIG-37 in every app:** a TypeScript `eslint-disable`
  comment is no error in the gate or in any token config, and a token lint that
  runs on its own is `tokenConfig`, not built by hand.

### Fixed

- **The gate and the token lint refused TypeScript's own comments.**
  `// eslint-disable-line @typescript-eslint/no-explicit-any` failed with
  *Definition for rule … was not found*, because ESLint refuses a comment for a
  rule it does not know (Peek PR #324). `gateConfig` and `tokenConfig` now
  register TypeScript's plugin, every rule off. Only these two: a full lint
  that loads TypeScript's rules itself would refuse the same name twice. An app
  that names the plugin in `quiet` keeps its own copy.
- **`create-estiva-app`** writes the one-line token config.

## 0.27.0 — 2026-09-23 — UIG-19: the usage-page contract is locked in CI

### Added

- **`estiva-ui check` holds an app to the usage-page contract.** Every part it
  classifies reusable (or promote-candidate) needs a page beside it, with an
  opening line, then When, When not, How (with code) and What it owns, in that
  order. And it must be drawn somewhere: a story of its own, or a
  `**Seen in**` line on its page. Every app's `gate` job already runs
  `registry:check`, so taking this release is all an app does.
- **Story links.** `check` asks Storybook for its own index (`storybook index`:
  no server, seconds) and fails on a catalogue story or docs link it does not
  have, or on a page it cannot compile. In the package too.
- **What a story never shows.** `check` fails when a part draws something only
  behind a prop, `{onReply && …}`, and no story that draws it passes the prop.
  Strict (Katerina, 23 September): a part's own stories show everything it can
  draw, including what it hands to a smaller part. A prop that only reaches a
  dialog is skipped, since the dialog is shut in the story.
- **`@estiva-app/ui/registry`** exports the contract's pieces:
  `contractProblems`, `pageProblem`, `hasSeenIn`, `linkProblems`,
  `PAGE_SECTIONS`, `CONTRACT_KINDS`. **`h.contract(appDir)`** in the gate
  helpers runs the same check for `gates:status`, so no app pastes it.
- Stories for what the package never showed: SectionHeader **Folding**,
  CollapsibleSection **With trailing**, ListColumn **With chevron**, Person
  **With picture**, PersonTrigger **Row with picture**, MenuItem **A topic**
  (EnterHint's `target`).

### Changed

- The catalogue counts a story file named after a part whose stories draw its
  `…View` half from the same file, so such a part is no longer called drawn
  nowhere.
- MenuItem's **Tall** story passes its Enter hint as `hint`, as its own docs and
  every app do, not as `trailing`. It looks the same.

## 0.26.0 — 2026-09-21 — UIG-35: a picture opens full screen, and the card does the whole job

### Added

- **`Lightbox`**: a picture full screen on a scrim, on Base UI's `Dialog`.
  Escape, the scrim and its own close button close it; a press on the picture
  does not; focus is held inside and given back; the page behind cannot
  scroll. Both apps had written this by hand and neither had any of that —
  Ship had no viewer at all. `src`, `alt`, `onClose`. Swapping `src` swaps the
  picture, which is how a thumbnail stands in while the original arrives.
- **`--scrim-strong`** (black at 80%, all four themes): what a picture viewer
  dims with, against `--scrim`'s 50% for a dialog.
- **`AttachmentCard`: `remoteSrc`, `remoteFullSrc`, `fetchImage`** — a picture
  the reader needs permission for. The card owns the wait, the refusal and the
  swap; the app says only how to fetch, because only it has the authorization.
- **`AttachmentCard`: `download`** — the card saves the file under its name,
  the original where there is one, without opening it first.

### Changed

- **`AttachmentCard` opens a picture full screen by itself**, in `Lightbox`.
  `onOpen` still replaces that with an app's own.

## 0.25.0 — 2026-09-19 — UIG-14: a crash stays in its part, one list spacing, a menu line with its own room

### Added

- **`ErrorBoundary`**: keeps a crash inside what it holds — "Something went
  wrong in the {label}. Your data is safe — try again." with Try again, and
  the rest of the page keeps working. `label`, `fallbackClassName` for the
  room it fills, `frame` to draw the message inside a frame of yours. Moved
  in from Peek as it was.
- **`MenuSeparator`**: the line between a menu's groups, with its own 4px
  above and below.

### Changed

- **`ListColumn` keeps a crash inside itself**: its title stays, and the
  message sits centred in the room the list had.
- **`ListColumn` has one spacing**: rows 2px apart, groups included.
  `spacing` is gone; a list of groups heads each with a `CollapsibleSection`
  or a `SectionHeader`.
- **The section pages**: a heading over a group of rows is a `SectionHeader`
  (`hover="none"` with nothing to act on), never a row drawn by hand;
  `SectionLabel` alone is for a row of another shape.

### Removed

- `ListColumn`'s `spacing`.

## 0.24.1 — 2026-09-19 — UIG-14, with UIG-15 and UIG-16: the list column, a link in a toolbar, parts that keep their height, and every page in its final words

### Added

- **`ListColumn`**: the list column of a page — 290px, a line on its right, its
  name in a `ContainerHeader`, and a list that scrolls, 16px under the header
  and 12px in. `spacing` `rows` (2px) or `sections` (4px), `above` for a row
  that stays while the list scrolls, `collapsed` to close it with the rail.
- **`ToolbarLink`**: a link in a `Toolbar`, in the strip's look and its walk,
  with a real address. A `ToolbarButton` cannot be a link.

### Changed

- **Parts with a set height keep it in a scrolling column.** `SectionHeader`
  and `SkeletonRow` no longer shrink; `Button`, the small `Select` and
  `TextInput`, `PersonTrigger` and `Reaction` keep a minimum height equal to
  their height, so a row can still narrow them.
- **`RailItem` is a set 48px** (it was 48.35, from its content). A rail's lower
  tiles sit up to 0.35px higher per tile above them.
- **`WithTooltip` `inline`** sits at the top of its line by itself: the line
  keeps its height with no wrapper of your own.
- **`Select` given both `disabled` and `disabledReason`** shows the reason, as
  `Button` does.
- **The pages**: no app names and no credits; the frame parts' numbers; parts
  sized by where they sit say so first; what is planned for each part.

## 0.24.0 — 2026-09-19 — UIG-14, every component page says what it owns; the parts Peek and Ship needed to follow them

### Added

- **What it owns**, on every component page: what the part does by itself,
  what you never write around it, and a tick where the checker refuses that
  thing written by hand. `src/pages.test.ts` holds the page contract — an
  opening line, When, When not, How with code that compiles, What it owns — and
  reads the ticks back against `OWNED_BEHAVIOURS`.
- **`IconButton` `href`**: a link that looks like an icon button — an anchor
  in the button's exact look, the button again while it cannot be used.
- **`WithTooltip` `inline`**: the wrapper is a `<span>`, for a trigger inside
  a line of text.
- **`Select` `disabledReason`**, as `Button`'s: held shut, reachable by Tab,
  the reason as its tooltip.
- **`SectionHeader` `hover="none"`**: the row stays still under the pointer.
- **`PreviewCard` `contentClassName`**: the padding and rhythm of what it holds.
- **The Signal canvas**: in the Signal theme, the floating `AppShell` draws the
  control-room dot grid (Peek's), from the Tailwind preset.

### Changed

- **A tooltip wraps at 320px.** One line is still 30px.
- **`PreviewCard`'s padding sits inside its scrolling box**, so the scrollbar
  hugs the card's edge (its thumb 3px in, like every panel's). `className` is
  the card's width; padding goes on `contentClassName`.
- The checker's behaviour "Closes on Escape, and takes its keys, by itself" is
  "Takes its keys by itself": Tabs and Toolbar own it and do not close.
- Component pages: the When and When not lines Katerina ruled on (UIG-14).

### Fixed

- **A `Form` sends only its own submit.** A Form inside a Popover inside a Form
  sent both: Enter in a link field sent the message around it.
- **A waiting file's ✕** (`AttachmentCard` `pending`) shows when the keyboard
  reaches it, and a cut name's tooltip no longer covers it.
- Four code examples on the pages that did not compile.

## 0.23.0 — 2026-09-18 — UIG-13, the apps' catalogues and three parts from Peek; UIG-10, a made app on the relay

### Added

- **An app's catalogue.** `estiva-ui find`, run in an app, searches the
  package's parts and the app's own, built from its code each time and never
  committed (the package is public, the apps are private — Katerina). Every
  part a `.tsx` file exports is listed with its one-line purpose, where the app
  uses it, what ties it to the app, and its kind: handed on from the package,
  used in one place, used in several, a candidate to move into the package, or
  unused. `--also [name=]<folder>` adds an app beside this one.
- **`estiva-ui check` in an app** fails on a part with no one-line
  description (a `/** … */` directly above it). Put it in CI's job `gate`.
  `estiva-ui build` writes an app's `registry.json` only when asked.
- **`@estiva-app/ui/registry`**: `buildAppRegistry`, `findInRegistries`,
  `CLASSES`, and the types `AppFacts`, `EntryClass`, `FileWithoutPart`.
- **`EmptyState` `action`**: one thing to do about it, drawn 16px under the
  line as the package's Button, outlined (Katerina). A `page` only.
- **`Banner` `icon` and `action`**: a 16px icon before the line and one small
  muted Button after it, in the tone. With either, the banner is one line and
  the text truncates. `children` takes a node.
- **`ContainerHeader`**: the bar across the top of a column — a title, an
  optional chevron, the column's own buttons at the right edge. Peek's, moved
  in exactly as it looks.
- **`create-estiva-app`**: a made app is connected to the relay (UIG-10,
  reopened) — `protocol`, `platform` and `interop`, one relay client for the
  tab, `VITE_RELAY_URL` empty by default, and a home page that says whether it
  is connected; its empty state sits in the middle of the frame; and it gets
  `ui:find`, `registry`, `registry:check` in its job `gate`, and ignores
  `registry.json`.
- **Gates**: `appChecks` for UIG-10 (one relay client per tab) and UIG-13 (the
  catalogue's commands, CI, the ignore line, and every part described); the
  helper `h.catalogue(folder)`.

### Changed

- `registry.json` is schema 2: `builtFrom.kind` and `files`,
  `filesWithoutParts`, and `app` on every entry (`null` on the package's own).
  The package's entries are otherwise unchanged; there are 82 now.
- `formatFindings` takes one catalogue or several.

**Callers:** nothing an app imports today changes. To take the catalogue: add
`"ui:find": "estiva-ui find"` and `"registry:check": "estiva-ui check"`, run
`registry:check` in job `gate`, ignore `registry.json`, and describe every part.

## 0.22.0 — 2026-09-18 — UIG-12, the component catalogue

A list of everything the package exports, written by a machine that reads the
code, so it cannot drift from what it describes. It answers the question the lint
rules cannot: *what do we already have for this?*

### Added

- **`registry.json`**, at the package's root and in the tarball: one entry per
  exported name — 81, which are 74 components, 6 helpers and 1 hook. Each entry
  says what it is for in one line, **every prop it declares** (what it takes,
  whether it is required, and its own note), the behaviours it owns, its
  Storybook ids, and the line to import it with. Schema version 1.
- **`estiva-ui`**, a command. `find <words>` searches the catalogue and prints the
  import line; `build` writes `registry.json`; `check` rebuilds it and fails if
  the committed file is not what the code produces. `find` reads only the JSON,
  so it runs in an app that has no TypeScript installed.
- **`@estiva-app/ui/registry`** — `buildRegistry`, `findInRegistry`,
  `validateRegistry` and the schema's types — and **`@estiva-app/ui/registry.json`**.

### Changed inside the package

- Thirteen exports gained a one-line doc comment: the names documented on a
  sibling's page rather than their own (`MenuSub`, `ToolbarButton`, `useToast`,
  `SkeletonBar` and nine more). Nothing rendered changes.
- CI runs `npm run registry:check`.

**Callers:** none change; nothing an app imports today moves. From an app on
0.22.0: `npx estiva-ui find "floating panel"`.

## 0.21.1 — 2026-09-17 — UIG-32, an app that lives in a folder

*This entry was missing from the release and was written on 18 September, from
the release's own commit (`fa30d20`, estiva-ui PR #58).*

### Fixed

- **`estiva-gates status --app <dir>`** and `runStatus({ app })`: the status
  engine finds an app's checks file in the app's own folder, not only the repo's
  top one — the option the hook already took. Ship's app and its install are in
  `web/`, and the checks file imports the package, so it has to sit where that
  import resolves.
- The check every app runs for `gates:status` accepts the command run by path
  (`node web/node_modules/@estiva-app/ui/dist/gates/cli.js status --app web`),
  which is how a repo whose install is not beside its `package.json` runs it.

### Changed inside the package

- estiva-ui reads a sibling repo the same way, so its own `gates:status` can
  read Ship.

**Callers:** Peek and Ship moved onto the package's gate pieces in their UIG-32
pull requests (peek #245, ship #161). Nothing else changes.

## 0.21.0 — 2026-09-17 — UIG-10, a new app from the package alone

Katerina, 17 September (`docs/GATES.md` §23): every gate piece ships in the
package, once. An app imports it; nothing is pasted into two repos.

### Added

- **`@estiva-app/ui/gates`** — the pieces each repo used to carry its own copy of:
  `tokenLint()` and `tokenValues()` (the token contract), `gateLint()` and
  `gateConfig()` (the gate lint on its own), `writeGateCount()`, `runHook()`,
  `runStatus()`, and `appChecks()` (the checks every app runs). They need
  `eslint`, `typescript-eslint` and `eslint-plugin-better-tailwindcss`, now
  optional peer dependencies.
- **`estiva-gates`**, a command: `count` writes `.gates-count.json`, `hook` is the
  editor gate for a Claude Code `PreToolUse` hook, `status` is `gates:status`.
- **`create-estiva-app <name>`**, a command that makes a new Estiva app: the
  `AppShell` and `Sidebar` frame, one theme, sign-in with Estiva ID, and every gate
  on at zero — lint, token lint, count, hook, the CI job `gate`, `gates:status`.
  It reads nothing but this package.

### Changed inside the package

- The package's own token lint, gate config, count, hook and status engine are
  the ones above. Lint output, the hook's refusal and `gates:status` were compared
  before and after: identical, bar one line that now says Peek and Ship still run
  their own copy of the status engine.
- `npm run gates:compare` holds `appChecks` to the checks Peek and Ship run (81
  the same, 20 carried inside a check that does more, 19 about their own code).

**Callers:** none change. Peek and Ship keep their copies until UIG-32 moves them
onto these pieces; `gates:status` shows UIG-32 as started until both have.

## 0.20.0 — 2026-09-17 — UIG-9, a part is placed, never restyled

Katerina, 16 and 17 September. Peek and Ship adopt it in their UIG-9 pull requests.

### Changed

- **A third lint rule, `estiva/no-restyled-part`**, in `configs.recommended`,
  `strict` and, pointed inward, `package`. A class passed into a part of this
  package — through `className` or an inner box's class prop (`contentClassName`,
  `bodyClassName`, `viewportClassName`, `wrapperClassName`) — may only place it:
  space around and inside, width and height, shown or hidden, flex and grid,
  alignment, position, and `group`. A colour, type, border, corner, shadow,
  cut-off or wrapping, clipping or effect is refused, and so is anything behind
  `before:`, `after:` or `[&…]:`. The message names the part's look props, or
  says it has none yet. `EmptyState` takes no padding at all (ruling 6 of 14
  September).

  Parts are found by where they come from, never by name: an import from
  `@estiva-app/ui`, an app file that re-exports one, a wrapper that hands its
  props on (`{...rest}`), or a component that hands its own `className` on;
  relative imports and `@/` are followed. So a part added later is covered.
  Inside the package, the names `src/index.ts` exports. `PART_LOOK_PROPS` and
  `PLACEMENT` are exported from `@estiva-app/ui/eslint`.

  **Callers:** on the 16 September mains it finds **Peek 23** and **Ship 13**. Each
  app's count file gains the rule's row.

### Added

- `IconButton` `variant="current"` and `variant="resolve"`, `pressed` and
  `glow` (also on `ToolbarButton`); `Button` `variant="resolve"`; `Card`
  `clip`; `SectionLabel` `tone`; `Link` `truncate`. Each draws exactly what
  the classes the apps passed drew.

### Fixed inside the package

- Its own 34 places: `ConfirmDialog`, `DialogShell`, `IdentityMenu`,
  `Breadcrumb`, `ReactionPicker`, `Tooltip`, `PreviewCard`, `Menu`, `Popover`,
  `CommandPalette`, `Banner`, `AttachmentCard` and the `Person`, `Property`,
  `ScrollArea` and `Menu` stories. A `Divider` inside a `Menu` or `Popover`
  drops its inset itself. Six keep a written reason: `Card` with `href` drawn
  on `Link`, and `AttachmentCard`'s own states. Every story, both themes,
  photographed identical before and after (620 of 620).

## 0.19.0 — 2026-09-16 — UIG-8, behaviour rebuilt by hand

Katerina, 16 September. Peek and Ship adopt it in their UIG-8 pull requests.

### Changed

- **A second lint rule for the apps, `estiva/no-rebuilt-behaviour`**, in
  `configs.recommended` and `strict` beside `no-raw-element`. It refuses behaviour a
  part of this package already owns, written by hand, and names the part:
  - a Base UI import → the component built on that module (`@base-ui/react/dialog` →
    `DialogShell`), or, for a module no component uses, "ask Katerina";
  - `createPortal` → the floating parts, which carry their own;
  - a press, key, focus, scroll or resize listener on `window` or `document` →
    `Popover`, `Menu`, `Select`, `DialogShell`, `PreviewCard`, `Tabs`, `Toolbar`;
  - the page's scroll locked by hand → `DialogShell`;
  - arrow keys, Home, End, PageUp, PageDown or Tab compared by hand → `Menu`, `Select`,
    `ChipInput`, `CommandPalette`, `Tabs`, `Toolbar` (Enter and Escape are typing, and
    not read);
  - a hand-written `role` a part sets (`option` → `Select`, `ChipInput`,
    `CommandPalette` or `Checkbox` `row`; `alert` → `FieldLine`…), or one the
    package has no part for yet;
  - `tabIndex` 0 or more on an element that is not a control → `Button`,
    `IconButton`, `Link`;
  - `overflow-auto` / `-scroll`, behind any variant, or in a style → `ScrollArea`.

  It cannot find a box that should scroll and does not: that has no class to read.
  `OWNED_BEHAVIOURS`, exported from `@estiva-app/ui/eslint`, lists each behaviour,
  the Base UI parts that do it, the components that own it and what the rule reads.
  **Callers:** an app that takes this release is refused on more than it was. On the
  16 September mains it found **Peek 15**: `AddToOpenWorkDialog`, `FreshnessIndicator`,
  `HuddleCreator` (2), `SelectionToolbar`, `layouts/AppShell`,
  `ui/FileAttachmentCard`, `ui/SlashMenu` (2), `ui/FilesMenu` (2), `ui/MentionMenu`,
  `extensions/SuggestionPopover`, `extensions/mention`, `ui/DateDivider.stories`;
  **Ship 4**: `Composer`, `ui/DescriptionEditing`, `ui/DescriptionEditor`,
  `ui/prose.ts`. Each app's count file gains the rule's row. Lint `.ts` as well as
  `.tsx`: a listener in a hook file is behaviour too.

- **`ScrollArea`'s bar sits above sticky rows** (`z-10`). A sticky row inside a
  region — a date line, `sticky top-0 z-10` — hid the bar wherever it crossed it.
  Measured in Chrome with the pointer over a scrolled region: without it the thumb is
  cut under the heading, with it the thumb is whole. At rest nothing moves: every
  existing `ScrollArea` story is identical, both themes.
  **Callers:** Peek's topic and direct-message lists (`views/useTopicView.tsx`,
  `views/useDmConversationView.tsx`) lose the gap; nothing else changes.

### Added

- **`Checkbox` `row`**, with `leading`: a list you tick several from, where the whole
  row is the target — a picture, the words, the box at the end — and the row fills on
  hover and while checked (Katerina's pick, 16 September). The class list is Peek's
  "Add to Open work" rows, which drew it by hand as `role="option"`; on the package
  part they are identical, pixel for pixel. Needs `label` and `onChange`. Existing
  `Checkbox` stories identical, both themes.
  **Callers:** Peek `AddToOpenWorkDialog` moves onto it.

## 0.18.0 — 2026-09-16 — UIG-7, Form everywhere

Katerina, 16 September: every form in the apps is the package `Form`, the command
palette's included, with the same keys everywhere. Peek and Ship adopt it in their
UIG-7 pull requests.

### Added

- **`Form`'s keys, the same in every form.** Enter in a one-line field sends — the form
  does it, so it no longer depends on a submit button or on how many fields there are.
  Enter in a text area is a new line; Enter in a list or a people picker picks; a field
  that prevents its own Enter keeps it. Ctrl+Enter (Cmd+Enter) sends from anywhere
  inside. Shift+Enter and Alt+Enter in a one-line field send nothing: the browser would
  submit on its own, and the form stops it. A busy form ignores every send. All of
  them go through the form's submit, so Base UI's field check runs for each.
- **`Form`'s `enterSends`**, on by default: off, Enter in a one-line field does
  nothing and only Ctrl+Enter sends.

### Changed

- **`CommandPaletteForm` is the package `Form`** (`enterSends={false}`), from the
  fields to the button; the chip row stays outside, so its ✕ still goes back while the
  form works. The button is `type="submit"` and Ctrl+Enter is the Form's, so both take
  one path. The palette's own lock and focus effect is gone; the Form holds focus and
  gives it back in the same order. Keys and look unchanged: walked against the key list
  in Chrome, and the palette's stories identical, old code against new.
  **Callers:** Peek's launcher. A form level whose missing marks are set on a send and
  kept until the next one will not send again — Base UI's Form refuses to send while a
  `Field` shows an error — so work a mark out from what is typed, as Peek's launcher
  does. The palette's Form story now does too.

## 0.17.0 — 2026-09-16 — UIG-7, every raw element

### Changed

- **`estiva/no-raw-button` is now `estiva/no-raw-element`**, one rule for every raw
  interactive element, not only `<button>` (Ship UIG-7). An app that takes this release
  is refused on more than it was, and each message names the part to use:
  `<a>` → `Link` (`InlineChip`, `Card` with `href`), `<button>` → `Button` (the same
  message as before), `<input>` → `TextInput`, or by its `type` `SearchInput`,
  `Checkbox`, `FilePicker`, `Button`, `<textarea>` → `Textarea`, `<select>` → `Select`,
  `<dialog>` → `DialogShell` (`ConfirmDialog`), `<label>` → `Field` (`Checkbox` with
  `label`), `<details>` → `CollapsibleSection`, `<progress>` → `ProgressBar`, `<form>` →
  `Form`. An element the package has no part for yet (`<iframe>`, `<embed>`,
  `<object>`, `<meter>`, an `<audio>` or `<video>` with `controls`, an image map, and
  an `<input>` that is a radio, a slider, a colour or a date) is refused with a message
  that says so and asks for one. `<input type="hidden">` is not reported: it draws
  nothing. The escape marker is unchanged.
  **Callers:** the rule's id is in each app's count file — Peek `.gates-count.json`,
  Ship `web/.gates-count.json` — which `lint:rules` rewrites, and in Ship's
  `docs/GATES-DEBT.md`.

- **`TextInput`, `Textarea` and `SearchInput` strengthen their border on hover**, as
  `Select` and `ChipInput` already did (`border-border-strong`; Katerina, 16 September).
  A focused field keeps its focus border under the pointer; a disabled one does not
  react. On `SearchInput` the hover look is the same as its focus look, which was
  already the stronger border. Every text field in both apps changes on hover and
  nowhere else: measured in both themes, the border goes from 12% to 22% white on
  hover, and rest, focus, focus with hover and disabled are identical before and
  after (32 of 40 photos identical, the 8 that differ are the hovered ones).

### Added

- **`Checkbox` takes `label`**: words beside the box, on Base UI's `Field` and
  `Field.Label`, so clicking them toggles it and they name it. The class list is Peek's Read state
  panel's, which wrote it by hand. Disabled, only the box shows it; the words keep
  their colour (Katerina, 16 September) and lose the pointer. `className` stays on the
  box. Existing stories are identical pixel for pixel, both themes.
- **`Form`**, on Base UI's `Form`: Enter in a field or a submit button sends it,
  the page's own submit is prevented, and a field showing its `error` stops it from
  sending. `busy` switches off every field and button inside at once (a disabled
  Base UI `Fieldset` with no box) and holds focus on the form while it waits; when it
  ends, focus goes to the first invalid field, else back to what sent the form, else
  to the first control. The apps' five forms wrote this by hand. Storybook:
  `Inputs/Form`.
- **`Button`, `IconButton` and `Checkbox` are disabled inside a busy `Form`**, and
  wear their own disabled look. A fieldset switches a native control off but does
  not tell Base UI, so these three — whose look follows Base UI's state — looked
  usable while they could not be pressed, and a `Checkbox` could still be ticked
  (Katerina, from the Busy story). Nothing changes outside a `Form`.
- **`FilePicker`**: the browser's file picker with nothing drawn — a hidden
  `<input type="file">` your own button opens through its ref. `onPick` gets the
  chosen files as an array, only when something was chosen, and the picker clears
  itself so the same file can be chosen again. Base UI has no part for it. The apps'
  three paperclips wrote this by hand. Storybook: `Inputs/FilePicker`.
- **`stories/Choosing.mdx`**: rows for `Form`, `FilePicker` and `Checkbox`'s `label`.

## 0.16.1 — 2026-09-16 — UIG-29, what Peek's launcher needed

Found while Peek's launcher moved onto the palette: one addition, and one narrowing of
the late-row fix. No prop changes name or type.

### Added

- **`notes` on `CommandPaletteSearch`**: quiet lines under the rows, for what a person
  should know about them and cannot act on — "2 more where you cannot open them", "the
  search was refused, so this list is incomplete". Lines, never rows: the arrows do not
  stop on them. The approved design draws Peek's message-search notes this way.

### Changed

- **A row arriving above the lit one takes the first place until the person has moved the
  highlight.** 0.16.0 kept the lit row lit whenever rows arrived above it (F7). Opened from
  a conversation, that left the first app lit under the conversation's own rows, which
  arrive a moment later — where the approved design lights "Ask about this conversation".
  Once the person has moved the highlight on a level, the lit row stays theirs, as before.

## 0.16.0 — 2026-09-16 — UIG-29 and UIG-5

Two pieces of the UI Guardrails in one release: UIG-29 — the command palette Peek's
launcher will be rebuilt on — and UIG-5 — the four rules this package runs on itself,
and the two places they found. Neither changes what an app's gate lint reports.

### UIG-29 — the command palette

The window Peek's launcher will be rebuilt on (Ship UIG-29). Katerina approved its
design as a prototype and a key list on 16 September, and ruled how it is split: the
palette owns every key and the footer, and a form's frame and keys; the app owns the
words, the rows and the levels.

#### Added

- **`CommandPalette`**, on Base UI's `Dialog` with an `Autocomplete` inside, its list
  drawn inline — Base UI's own command palette, and migration decision D8 brought
  forward. With it: **`CommandPaletteSearch`** (a level of rows, with a chip for the
  level you are in), **`CommandPaletteForm`** (a level that is a form: locks while
  working, keeps focus, submits on Ctrl+Enter), and three parts for what sits above the
  rows — **`CommandPaletteWorking`**, **`CommandPaletteAnswer`** and
  **`CommandPaletteQuote`**.
- Rows are the menu row, placed on `Autocomplete.Item` the way `Select` places it on
  `Select.Item`; the lit row's fill sits 8px in, as in a menu.
- Two things Base UI does that the key list does not want, stopped and pinned by a test:
  Home and End moving the highlight, and a row arriving above the lit one taking the
  highlight.

No existing component changes. `Menu.tsx` exports its row body inside the package
(not from the index), as it already did its class list.

### UIG-5 — the rules pointed inward

#### Added

- **`configs.package`**, a second config on the same plugin, carrying four rules this
  package runs on itself. `configs.recommended` and `configs.strict` are unchanged and
  still carry only the app rules, so an app that takes this release is judged by exactly
  what it was judged by before.
  - `estiva/raw-element-outside-a-wrapper`: a raw element that is neither a component's
    own outermost element nor handed to a Base UI `render` prop.
  - `estiva/no-hand-rolled-behaviour`: `createPortal`, and a `window` or `document`
    listener for the events a floating part lives on (D6).
  - `estiva/component-has-a-page` and `estiva/component-has-a-story`: a component file
    with no `.mdx` or no `.stories.tsx` beside it.
- **`APP_RULE_IDS` and `PACKAGE_RULE_IDS`**, and `countGates(results, seed)`: a count
  lists the app rules unless the caller names another set, so an app's
  `.gates-count.json` gains no rows for rules its gate does not run.

#### Changed

- **A toast's action is the package's `Button`** (`outlined`, `small`), in the toast
  drawn in place and in the one the provider shows (Katerina, 16 September). It was a
  hand-written button with the toast's own border: 4px of side padding becomes 6px, the
  pill grows 4px, and in the ship theme every action now carries the border that only
  the neutral toast had.
- **A breadcrumb's crumb is the package's `Link`** (`plain`). Identical on screen, pixel
  for pixel, in both themes.

## 0.15.0 — 2026-09-15 — UIG-3, the first lint rule as a plugin

The UI Guardrails' tracer (Ship UIG-3): one rule, carried end to end from the
package to Peek's editor hook and CI. Peek takes it in its own PR, on this
release.

### Added

- **`@estiva-app/ui/eslint`**, an ESLint plugin (`meta`, `rules`, `configs.recommended`
  and `configs.strict`), built on its own for Node into `dist/eslint/`, so nothing of
  it reaches the components' bundle. Register it under `estiva`, as both configs do.
  `recommended` puts every rule at the level it was ruled at; `strict` makes every
  rule an error. With one rule, an error, they are the same today.
- **`estiva/no-raw-button`**: a JSX `<button>` is an error, "Use `Button` from
  @estiva-app/ui instead of a raw <button>." `<Button>`, `<Foo.button>` and
  `createElement('button')` are not its business.
- **The escape marker** (GATES.md §16, S4), read by `isEscaped`, which every rule
  calls before it reports: `// @estiva-escape: <reason>` on the line directly above,
  or `{/* @estiva-escape: <reason> */}` for a JSX child, with at least ten characters
  of reason. A shorter reason is an error and hides nothing. A marker inside an
  `eslint-disable` directive for one of these rules is an error too. The token lint's
  own notes (`eslint-disable-next-line <rule> -- @estiva-escape: <reason>`, ruling A2)
  are not read: they escape rules that are not this plugin's, and they stay as they
  are (Katerina, 15 September).
- **`countGates(results)`**: per rule, the errors, warnings and escapes a lint found,
  and every report an `eslint-disable` silenced. Escapes are counted when the lint
  runs with `settings: { estiva: { reportEscapes: true } }`.
- **`InputChip` takes `removeLabel` and `truncate`.** `removeLabel` names the ✕ when
  it does something other than remove the chip; `Remove <label>` stays the default.
  `truncate` cuts a long label once `className` caps the chip, and keeps the ✕ at its
  size. It is off unless asked: cutting clips up to 4px of a letter's soft edge at 1x
  even when the label fits (the same chip, in place, with and without it; identical at
  2x). For Peek's launcher, whose chips become `InputChip` in UIG-3 (Katerina, 15
  September) and whose ✕ say "Leave Ask", "Leave Ship", "Clear context". No caller
  changes: the default path draws the same classes as before.

## 0.14.0 — 2026-09-15 — migration stage 6 and UIG-28

Two pieces of work in one release, by Katerina's word (migration D69, amended
2026-09-15): the migration's stage 6 — the last primitives onto Base UI, a
small `TextInput`, three toasts at once, the avatar's initials centred, a
quieter section empty state — and the UI Guardrails' UIG-28 — the token lint
stops hand-written sizes, corners, shadows and inline colours, and the package
gains `text-small`. What each app changes to take it: migration docs
`ADOPTION.md` P34 (Peek) and S35 (Ship).

### Migration stage 6 — the rest of the primitive tier

**The last primitives move onto Base UI.**

#### Added

- **`TextInput` takes `size="small"`: 24px tall, 12px text** — the small
  `Select`'s trigger, class for class (D67, ADOPTION B35). Peek's reference
  widget hand-built a 24.41px field beside two small selects because this was
  37.59px; it swaps once it takes this release. `size` replaces the native
  attribute of that name, which counts characters: no `TextInput` or
  `ToolbarInput` in Peek or Ship passes one (both `main`s, 2026-09-14).
  `ToolbarInput` passes `size` on to its field. Measured beside two small
  selects in both themes: all three 24px, same radius, padding, fill and
  hairline, and the words' ink on the same pixel rows. The default size is
  unchanged: 45 stories holding a text field identical in both themes. A first
  test file; making small 28px fails it.

#### Changed

- **A section's empty state is the quiet line: 12px caption in the muted
  colour** (Katerina, 2026-09-15, D71), where it was 14px body text in the
  secondary colour. Beside rows it read as one more row. It is now the look a
  `Field`'s helper line has. `page` is unchanged. Contrast: 3.94:1 on the page
  background in signal, below AA for small text; 6.08:1 in ship — parked with
  the rest of contrast (PLAN stage 0.10), and the two section stories carry the
  exception. No caller writes anything; the line is 5.2px shorter, so a panel or
  dialog holding one is shorter by that and what sits under it moves up. Callers:
  Peek 12 (`TopicActivity`, `TopicProjectPanel` ×2, `ActivityTimeline`,
  `ProjectTickets`, `StarredSection`, `FileThreadView` ×2, `FileTreeView`,
  `FolderContentsView` ×3), Ship 5 (`Activity`, `ConversationThread`,
  `History`, `NewIssueDialog`, `ProjectView`). Proof: of the package's stories,
  only *Section* and *Inside the rows box* change, on the line alone; of the
  apps' stories that draw one (65 Peek, 53 Ship), 17 and 4 change, each on the
  line and what sits below it.
- **`Divider` is Base UI's `Separator`** (D6, D66). It wrote the `separator`
  role and `aria-orientation` by hand; Base UI writes both and adds
  `data-orientation`. Props, classes and the labelled line are unchanged.
  Proof: all 59 stories that draw a divider (its own, and every menu, toolbar,
  popover, select, preview card and reaction picker) identical in both themes.
  No caller changes.
- **`Property` is a name and its value in HTML's own markup** (PLAN stage 6):
  a `<dl>` holding the label as `<dt>` and the value as `<dd>`, where it was two
  `<div>`s and a `<span>`. Base UI has no part for it. The `<dd>` draws no box
  (`display: contents`), so a caller's value still lays out as a child of the
  row — Peek's reference widget passes a form with `flex-1` that must keep
  filling it. Proof: 16 stories identical in both themes (Property, Select, the
  tokens page); Chrome's accessibility tree reads `term("Status") · definition`
  for every row; a first test file (5 tests) fails on the old component. No
  caller changes.
- **`Reaction` is Base UI's `Toggle`** (D6, Finding 19). It gains
  `data-pressed` beside `aria-pressed`, a test file and a Keys table, which it
  arrived without. `pressed` stays the caller's: a press calls `onClick` and
  the pill keeps what `pressed` says. Two native props leave its type, because
  `Toggle` ignores them: `type` (always `"button"`) and `value`. No caller in
  Peek or Ship renders a `Reaction` (checked on both `main`s, 2026-09-14), so
  nobody passes either. Its count doc said a `0` "is not drawn"; the component
  always drew it, and the doc now says not to render a reaction with no count.
  Proof: its 9 stories and `ReactionPicker`'s identical in both themes; 5 tests,
  one failing on the old component and two when `pressed` becomes uncontrolled.
- **`ToastProvider` is Base UI's `Toast`, and three toasts stand at once**
  (D6, D7). Before, a new toast replaced the standing one and nothing was
  announced. Now:
  - up to **three** show, bottom-left, the newest nearest the corner; a fourth
    hides the oldest until one of the three closes, so a warning kept up with
    `durationMs: 0` comes back rather than being lost;
  - the stack is a region named "Notifications", announced politely; an
    `error` toast is announced at once;
  - the timers pause while the pointer or focus is on the toasts, and while
    the window is in the background;
  - F6 moves focus to the toasts, Escape closes the focused one, and a toast
    can be swiped away left or down;
  - the portal, the timer and the one-toast state are gone from this file.

  **API.** `showToast` returns the toast's id (it returned nothing).
  `dismissToast(id?)` takes it: with an id it closes that toast, with none it
  closes every toast. **The action closes its own toast** and runs `onAction`
  only if given, so `actionLabel` alone is a Dismiss. `Toast`, the pill drawn
  in place, is unchanged.

  **Callers.** Peek passes `onAction: dismissToast` in two places —
  `lib/reportDelete.ts:38` and `pages/TopicsPage.tsx:162`. Pressed with other
  toasts on screen, that now closes all of them; drop the `onAction` and keep
  `actionLabel: 'Dismiss'` (ADOPTION P34). Ship calls `showToast` once
  (`App.tsx`) and its code needs no change, but **each toast is now a
  `dialog`** to assistive tech (not modal), and `web/src/App.test.tsx:170` waits
  for "no dialog" after creating a project — the toast answers it. Name the
  dialog: `queryByRole('dialog', { name: 'New project' })` (ADOPTION S35,
  measured 25/25).

  Proof: a live toast from the provider photographed and style-diffed (every
  element's box, colour, border, shadow, padding, type) before and after,
  plain and with an action, both themes: identical. In Chrome: three stacked
  8px apart, the fourth hid the kept-up warning, which came back once the
  others expired; hovered for 6s nothing closed; F6, Tab, Escape; drag left
  or down closes, right or up does not. 10 tests (it had none), 9 failing on
  the old provider; breaking the one-toast close, the hidden class or the
  error priority each fails one. Stories: every Toast and Banner story
  identical but *From the provider*, which gained a *Keep one up* button.
- **`Avatar` is Base UI's `Avatar`** (D6). Base UI watches the picture load
  and draws the initials or the silhouette as its fallback; the hand-kept
  `broken` state is gone, and a new `src` after a failed one is tried again
  (the old tile stayed on the initials). The picture keeps today's three
  moments, by Base UI's `keepMounted`: while it loads the tile is empty, when it
  arrives it fills the tile, if it fails the initials show. Base UI's default
  would have shown the initials while loading and swapped them out, and would
  not put the `<img>` in the page until it had loaded — which Peek's
  `TopBar.avatar.test.tsx` looks for. Measured live in Chrome with a picture
  held back 3s and one answered 401. Props, classes and the tile's `div` are
  unchanged. Every story, 287, identical in both themes.
- **`Avatar`'s initials are centred on their capitals** (D27, ADOPTION B11) —
  cap height to baseline, through CSS `text-box`, instead of the line box. This
  moves pixels. Measured as ink against tile in Chrome, every size at eight
  sub-pixel positions, both themes:

  | size | before: average lean | after | worst, before → after |
  |---|---|---|---|
  | 22px | 0.27px low | 0.02px | 0.71 → 0.46px |
  | 24px | 0.66px high | 0.03px | 1.10 → 0.47px |
  | 28px | 0.44px high | 0.06px | 0.88 → 0.50px |
  | 32px | 0.19px high | 0.06px | 0.63 → 0.50px |
  | 16, 20, 36px | within 0.06px | within 0.07px | 0.50 either way |

  Any one face can still be up to half a pixel off: the screen rounds text to
  its pixel grid wherever the tile lands, and no CSS decides that. So a given
  avatar can move down, up, or not at all. In the package's stories 11 of 287
  change in each theme, each by the letters of one 24px face (Person, TopBar,
  AppShell, IdentityMenu, Avatar sizes); in the top bar the letters went up a
  pixel, where that position happened to round the other way. A browser without
  `text-box` draws the old line box; support was checked in Chrome 152 only.
  Both apps change wherever a face shows initials.

### UIG-28 — the two holes in the token lint

**The lint now stops a size, a corner, a shadow or a colour written by hand.**
`text-sm` was blocked and `text-[14px]` was not; `bg-[#fff]` was blocked and
`style={{ color }}` was not (UI Guardrails UIG-28; Katerina's rulings B11, B12
and C3 of 13 September, R1–R5 of 15 September; `docs/GATES.md` §0).

#### Added

- **`text-small`: 10px, a size and nothing else.** A theme's smaller label:
  under `signal:` or `ship:` it shrinks the token beside it and keeps that
  token's line height and weight (`text-caption signal:text-small`). Letter
  spacing, where a label wants some, is Tailwind's own step. Katerina compared
  three tokens, one and none side by side, and picked one. In `cn`'s ramp, and
  on the Design Tokens page.
- **Lint, errors:** type written by hand (`text-[…]`, `leading-[…]`,
  `tracking-[…]`, under any variant, arbitrary ones included), corners
  (`rounded-[…]`), shadows (`shadow-[…]`, `drop-shadow-[…]`), and an inline
  `style` that sets a colour, a font size, a border or a shadow. A hand-written
  size names its token: "`text-[14px]` … Use text-body-2 or …".
- **Lint, warnings:** heights and spacing (`h-[240px]`), border and ring widths.
  Reported, never blocking: the preset has no spacing token.
- The new rules sit under their own names, `token-values` and `token-spacing`,
  so the four older rules are unchanged (byte for byte) and an escape for a size
  cannot silence a raw colour. Test files are not checked. Seven probes in
  `gates:status`, each seen to fail with its rule removed.

#### Changed

- **Every hand-written type size, corner and shadow in the package is a token:
  93 of 93, none escaped.** 31 were a token already, written out (photos, every
  story in both themes: identical). The rest, by Katerina's pick after photos:
  - Chip, Kbd, Reaction, the Enter hint's target and SectionLabel take
    `text-small` in signal (and ship, for Kbd) with Tailwind's spacing:
    SectionLabel's capitals are a little tighter (0.14em → 0.1em), Chip 0.3px
    wider (0.02em → 0.025em). Kbd and Reaction do not move.
  - `AttachmentCard`: the name is `text-caption`; the "PDF · 2.3 MB" line is
    `text-small tracking-wide leading-tight` and sits about a pixel higher; the
    file tile's type label is `text-menu`. Its class maps are named
    `…_CLASSES`, so the lint reads them.
  - `Property`'s label: `tracking-widest` (0.08em → 0.1em), as are the Design
    Tokens page's headings.
  - The small `Select` and small `TextInput`: `text-caption`; the reaction and
    picker emoji: `text-body-1` / `text-h3` with `leading-none`. No pixel moves.
  - Stories: Popover's paragraph and PreviewCard's lines use the ramp's line
    height, so they sit closer.
- Three inline styles keep what they draw, with the reason in an escape:
  `Avatar`'s per-person palette, `AvatarGroup`'s ring width from `ring`, and the
  Design Tokens page's swatches.

Photos, every story, signal and ship, each step against the one before: the
exact tokens 0 of 576 changed; `text-small` changed 26 in signal (SectionLabel
and what holds one, Chip) and 0 in ship; the rest changed 17 in each theme
(AttachmentCard 13, Popover, PreviewCard, Property 2). Every difference was
looked at.

## 0.13.1 — 2026-09-15 — UIG-27

**`Card` holds its hover look while its own menu is open, and the selected
card keeps its pointer.** Found adopting 0.13.0 in an app: a card in a feed
stays lit while its ⋯ menu or emoji picker is open. The menu opens outside the
card, so the pointer on it has left the card, and a card lit only by the
pointer went dark under its own menu (measured: the card lit, `:hover` false).
Katerina, 15 September: fix it in the package, as 0.13.1.

### Added

- **`Card` `hovered`** — draws the hover look now, whatever the pointer does:
  `hover="fill"` lights up and shows its hairline; a link's hairline goes one
  step stronger. Ignored while `selected` or `active`, as the pointer is. The
  app sets it from its own state: on when the pointer enters, off when it
  leaves and nothing of the card's is open. New story, *Held while its menu is
  open*.

### Fixed

- **A selected `Card` with an `onClick` keeps `cursor-pointer`.** It can still
  be clicked: it opens again. The one being changed (`active`) still has none.
  0.13.0 took the pointer from both.

## 0.13.0 — 2026-09-14 — UIG-27

**Five components the apps had to build themselves: `Link`, `InlineChip`,
`ProgressBar`, `Card` and `AttachmentCard`.** Both apps hand-wrote every link
they have (18 raw `<a>` on 13 September, plus 2 through Peek's router), Peek had
the only inline chip and the only attachment cards, in its own code, each app
drew its own progress bar, and 18 cards were drawn by hand across the two.
Nothing a caller writes has to change; the apps take these in UIG-27's own app
PRs.

### Added

- **`AttachmentCard`** — a document or an image attached to something, posted
  or waiting to be sent: Peek's `FileAttachmentCard` and
  `PendingAttachmentChip`, class for class, drawn on `Card`'s frame (Katerina,
  14 September: both apps draw one; Ship's files become this card). The file
  decides the shape — an image with a picture is a 180px thumbnail, anything
  else a 240px row — and `pending` is the composer's 200px row with a remove
  control. It fetches nothing: the app passes `src`, `href` and `state`, and
  takes the clicks back through `onOpen`, `onDownload` and `onRemove`. Measured
  element by element against Peek's stories (every element's box, colour, type,
  hairline and padding): identical for a document, an image, a tall image, no
  address, a long name, several together, and pending ready, ready document,
  uploading, failed and warning. Two changes, by ruling: a file that could not
  be read has a dashed hairline; and a name shows in full on hover only when it
  is cut off, on every card, posted as well as waiting — a name that fits and a
  size show nothing (Katerina, 14 September; Peek's posted cards had no way to
  read a cut-off name, and its waiting card showed the name and the size on
  every hover). A note's `noteHint` is still always on hover. The remove control
  and the picture are buttons on Base UI's `Button`, as InputChip's ✕ is (her
  ruling: not `IconButton`, whose 24px square is a different control).
  Screenshots of every story are identical pixel for pixel before and after, but
  for the warning's note: Peek's clipped 3 pixels off its last letter, and this
  draws it whole. (Peek's *Every type* story draws `.heic` as a broken image,
  where its own comment says it lands on the file glyph; this story draws the
  glyph.)

- **`Card`** — a box that stands for one thing, drawn as its frame: 8px
  corners, a fill, a hairline; no padding or layout of its own. Katerina's
  rulings, 14 September, from photographs of the 18 cards in both apps:

  | | |
  |---|---|
  | `fill` | by what the card sits on: `surface` (the page), `elevated` (something already filled), `inset` (inside something filled), `none` |
  | the hairline | follows the fill — default on `surface` and `elevated`, subtle on `inset` and `none` |
  | `href` | the whole card is a `Link`; its hairline goes one step stronger on hover |
  | `hover="fill"` | a card in a feed lights up; `quietUntilHover` hides its hairline until then |
  | `selected` · `active` · `attention` | the one you are on · the one being changed · a hairline for something new (`accent`) or urgent (`warning`) |
  | `unreadable` | a dashed hairline, in both apps |

  Measured against the cards it replaces, corners, hairline and fill at rest and
  on hover: identical to Ship's project card (link), Ship's object card and its
  can't-read state, Peek's file card, Peek's project box, and Peek's
  conversation card at rest, on hover, selected, unread, urgent and editing.
  Ship's board card moves from 6px to 8px corners, as ruled. A card that never
  changes carries no transition; the apps' still cards disagreed (some had one),
  and nothing animates on a card that does not change.

- **`Link`** — a real anchor in one of four looks, with navigation left to the
  app's router through `onClick`, the way `NavItem` does it. Katerina's
  rulings reduced the apps' five looks to these:

  | look | what it is | where the apps had it |
  |---|---|---|
  | `text` | the info colour, always underlined, dims on hover | a link inside a message body |
  | `quiet` | its text's colour and size, underlines on hover | a title, a reply's timestamp, a title in a table |
  | `underlined` | its text's colour, always underlined, brightens on hover | "Open in app ↗" (was dotted) and "Open it there" |
  | `plain` | no look; what it wraps draws itself | a card or a row that is a link |

  `external` opens a new tab with `noopener noreferrer`. `text` measures
  identical to Peek's body link, 24 computed properties at rest and on hover;
  `quiet`'s underline is identical to Peek's timestamp.

- **`InlineChip`** — Peek's inline chip (D67), a word in a sentence one line
  high, in four tones: `neutral`, `person` (Peek's `mention`), `urgent`,
  `quiet`. `href` makes it a link. `inlineChipClassName(tone)` and the two class
  maps are exported for an editor that renders chips from strings. Measured
  against Peek's chips: 24–26 computed properties identical for neutral,
  person, urgent and a chip with an icon.

- **`ProgressBar`** — on Base UI's `Progress`, which owns the `progressbar`
  role and its numbers; `label` is required. Ship's props, unchanged
  (`value`, `max`, `label`), and both apps' looks, kept because they do
  different jobs: `default` is Ship's, 6px with the success colour, a bar
  someone reads; `quiet` is Peek's, now 4px (Katerina, 14 September; Peek's is 3px) with the muted success colour, a glance
  beside a count. Measured: `default` identical to Ship's bar at 10 of 14,
  empty and complete, track and fill, width and share included; `quiet`
  identical to Peek's but for the height. A screen reader now hears the share as a percentage.

### Documented

- **Where a section's empty state goes** (Katerina, 14 September): inside the
  box its rows live in, with no padding of its own. The box is written once and
  holds the rows or the empty state, so its padding places both. `EmptyState`
  gets no padding prop. A new story, *Inside the rows' box*, draws the same box
  with rows and empty; measured, the line starts where the first row does, 17px
  from the box's corner both ways. A test pins that a section carries no padding
  or margin. The four stories that were there draw byte-identical HTML.

- **Storybook has a Components group, right below Inputs** (Katerina, 14
  September): `AttachmentCard`, `InlineChip`, `Person`, `PersonTrigger`,
  `Reaction` and `ReactionPicker`. Until now it held only `Reaction`, sorted
  after every named group. A saved link to the pages of `Person`,
  `PersonTrigger` or `ReactionPicker` changes address.

### Fixed, against Peek's copy

- **The quiet chip is 19.6px tall, like every other chip.** In Peek it is
  16.8px — `1.4em` of its caption size — with its letters 1.81px above the
  sentence's baseline. Here its height is written out, and they sit 0.41px
  off. Peek's copy keeps the 16.8px box until it takes this one.

## 0.12.10 — 2026-09-13

**Every toolbar in a Popover is its old size again, and the Capped story
draws its panel.** Katerina, in Peek: *"the toolbar has changed size. Why
did this happen."* — and in this Storybook: *"the capped story doesnt show
anything."*

### Fixed

- **A caller's padding replaces the 8px again, instead of adding to it**
  (PLAN Finding 60). `0.12.6` moved `Popover`'s and `Menu`'s padding onto
  the scrolling content so the scrollbar would hug the panel (D63), and
  gave callers no way to set it there. A toolbar that asked for `p-1` on
  `className` had replaced the panel's 8px; from `0.12.6` it sat on the
  panel *and* the content kept its 8px. Measured, toolbar to panel edge:

  | | `0.12.5` | `0.12.6`–`0.12.9` | now |
  |---|---|---|---|
  | `Popover/A toolbar` | 5px, 299 × 38 | 13px, 315 × 54 | 5px, 299 × 38 |
  | `ReactionPicker/From a trigger` | 5px, 158 × 38 | 13px, 174 × 54 | 5px, 158 × 38 |
  | `Toolbar/On an existing surface` | 5px, 90 × 34 | 13px, 106 × 50 | 5px, 90 × 34 |

  The open panels are byte-identical to `0.12.5`'s. The scrollbar still
  hugs the panel.

  `0.12.6`'s entry said *"238 byte-identical"*. It could not see this:
  those stories draw the popover closed, behind its trigger.

- **The `Popover/Capped` story anchors on its marker element** (PLAN
  Finding 61). Arriving at it from another story read the marker's rect
  before the canvas was laid out — 0 × 0 at the corner — and drew a 0px
  panel. Measured now, first load and arriving from another story alike:
  240 × 162, under the marker. **`0.12.6`'s entry below says this was
  fixed. It was not: the story still read a rect.** That sentence was
  written without the change being committed.

### Added

- **`contentClassName` on `Popover` and `Menu`** — the padding around the
  children, default `p-2`. A toolbar asks for `contentClassName="p-1"`.
  `className` is the panel's width, not its padding.

### Callers — each moves its padding off `className`

- **Peek** `components/ui/SelectionToolbar.tsx`, `components/ConversationQuickMenu.tsx`
  (`p-1` → `contentClassName="p-1"`); `components/ReadStatePanel.tsx`
  (`p-2` on the panel added to the content's 8px — remove it);
  `components/ScreenerLaterMenu.tsx` (`Menu`, `p-1` → `contentClassName="p-1"`).
- **Ship** `web/src/components/ConversationThread.tsx` (`p-1` →
  `contentClassName="p-1"`).

## 0.12.9 — 2026-09-13

**ChipInput's field keeps its name once a chip is in it** (PLAN Finding 6,
which stage 5 was meant to clear and did not). Nothing a caller writes has
to change, and nothing a person sees moves: all five `ChipInput` stories
are byte-identical in both themes, with the list open too.

### Fixed

- **The first chip no longer takes the field's name away.** Chrome names an
  empty chip field by its placeholder, and the placeholder is not drawn
  once a chip is in. Measured in Chrome's accessibility tree:

  | | before | now |
  |---|---|---|
  | on its own, no chip | "Search people…" | "Search people…" |
  | on its own, a chip | **""** | "Search people…" |
  | inside a `Field`, chip or not | the label | the label |
  | a caller's `aria-label` | **dropped, ""** | the caller's |

  Inside a `Field` it was always named: Base UI points the input's
  `aria-labelledby` at the `Field`'s label. The defect was only outside
  one — Peek's huddle To: field is such a place.

### Added

- **`ChipInput` takes `aria-label` and `aria-labelledby`**, the same pair as
  `Tabs`. With neither, the placeholder is the name. Only a name that exists
  is passed to the input: Base UI copies a caller's prop over its own even
  when it is `undefined`, so an empty `aria-labelledby` would wipe a
  `Field`'s. A test pins that.

### Changed

- **`InputChip`'s ✕ is Base UI's `Button`** (D6), as every other button in
  the package is. Base UI has no chip of its own — `Combobox.Chip` throws
  outside a combobox — so the ✕ is the one part of a chip standing alone
  that it has a counterpart for. Inside a `ChipInput` the ✕ was already
  Base UI's `ChipRemove`. Measured against `0.12.8`: every computed style
  the same at rest, hovered and keyboard-focused; the button gains
  `tabindex="0"`, which Base UI gives every button.

## 0.12.8 — 2026-09-13

**Select's list is the package's one list.** Katerina: *"i thought we were
getting the menu items and scrollbar position from estiva-ui. pls fix
them in select AND Chip input."*

### Changed

- **`Select`'s panel is `MenuPanel` and its rows wear `MenuItem`'s look**,
  the same list `Menu`, `Popover` and `ChipInput` draw. Before, Select
  spelled out its own box and its own row. Measured against Katerina's
  reference — Peek's `[` menu — with one probe:

  | | rows in from the edge | thumb from the edge | thumb clear of the rows |
  |---|---|---|---|
  | the reference | 9px | 3px | yes |
  | Select before | 5px | 7px | no |
  | **Select now** | **9px** | **3px** | **yes** |
  | ChipInput (0.12.7) | 9px | 3px | yes |

  **The label does not move** — it sits 17px from the panel's edge before
  and after, at 14px, because the panel's padding went 4px → 8px while the
  row's own went 12px → 8px. What you see change is the highlight, which
  now stops 8px short of the edge with the scrollbar in the gap, and the
  highlight no longer fades (as in every menu, Katerina 2026-09-05).
  Select keeps what is its own: the ✓ and the chosen row in medium weight.

- **Select's padding is on its scrolling content, not its panel** (D63) —
  the half of the fix that moves the thumb. The cap loses its `- 0.5rem`
  for the same reason Menu's lost its `- 1rem`: the padding is inside the
  box that scrolls now, so 288px stays 288px.

## 0.12.7 — 2026-09-13

Stage 5 of the migration, the package half. **Nothing a caller writes
changes**, and nothing a person sees moves — every `ChipInput` story is
byte-identical. What changes is what the field *is*.

### Changed

- **`ChipInput` is a combobox over a listbox**, on Base UI's `Combobox`
  with `multiple`. Focus stays in the text while the arrow keys move
  through the suggestions, and the highlighted row is named through
  `aria-activedescendant`. Before, the rows were plain buttons in a
  `<div>` and a screen reader was told nothing.

  The component still decides what is its business and not the part's:
  which options are on offer (never the chosen, never the excluded), that
  a match is on the label *or* the description, that the list opens only
  once you type, and that Backspace on an empty query takes the last chip.
  Escape clears a query and keeps the key; with nothing typed it lets the
  key through to the dialog around the field.

  **The list hangs from the field, not from its input** (PLAN Finding 57).
  Base UI places a combobox's list against the input by default, and in a
  chip field the input sits inside 12px of padding and a border — the
  list came out 358px under a 384px field. It is anchored on the field.

  Peek's `PersonChipInput` needs no change: checked on a copy of Peek with
  this build, typecheck clean and all 1286 tests.

### Removed

- **`fit.ts`** and its test. `ChipInput` was `fitMenu`'s last caller (PLAN
  Finding 22); Base UI's positioner does the flipping and the clamping,
  against the element itself rather than a rect read a frame earlier.
  `fit.ts` was never exported, so no caller can have depended on it.

### Added

- **`ChipInput` has tests** — nine, where it had none, pinning every
  promise its page makes.

## 0.12.6 — 2026-09-13

**The scrollbar hugs the panel, in every menu and every popover.**

### Fixed

- **A `Menu`'s and a `Popover`'s scrollbar sat 9px inside the panel**
  where every other scrolling surface in the suite draws it at 1px.
  Katerina, reading the `Popover/Capped` story: *"there is this gap on
  the right side of the scrollbar and it's not like that in other
  places so it's wrong."* Measured: `Popover` and `Menu` **9px**,
  `DialogShell` **1px**.

  The cause, and `DialogShell` already had it right and said so in its
  own comment: the padding was on the **panel**, so the scrolling box
  sat inside it and the bar was drawn beside the padding instead of
  over it. The padding is on the scrolling box's **content** now, at
  the same 8px, in both components.

  **Nothing else moves.** The rows keep their 8px inset — the padding
  that was the panel's is the content's — and the height cap loses its
  `- 1rem` for the same reason: the padding is inside the scrolling box
  now, so the panel is exactly as tall as Floating UI allowed. Checked
  across this package's 243 stories: **238 byte-identical**, and the
  five are `Popover/Capped` (the bar, and its own anchor fix) plus four
  whose skeletons pulse.

  **A caller's `className` still lands on the panel.** A caller that
  wants different padding around a scrolling menu sets it through
  `MenuPanel` directly, which is what that component is for.

- **The `Popover/Capped` story anchored on a rect of its marker rather
  than on the marker**, so in a Storybook canvas the panel hung off a
  position read before the page had settled — the story looked like a
  line of text with no panel at all. `anchor` takes an element, and an
  element is re-measured. A rect is for a caller that genuinely has no
  element, as Peek's type-ahead popups have only the caret's.

## 0.12.5 — 2026-09-12

One prop, found by Peek's type-ahead menus moving onto `Popover` (D47).

### Added

- **`Popover` takes `maxHeight`** — a cap on the scrolling box, as a class:
  `maxHeight="max-h-[360px]"`. Without one a panel grows to the room the
  positioner has, which is right for a panel as tall as its content and
  wrong for a long list.

  **Why it cannot go on `className`.** That lands on the panel, and the
  panel's children sit inside a `ScrollArea` whose viewport carries its
  own cap — so a `max-h` on the panel is overrun and the content draws
  straight through the panel's border. Measured with Peek's `/` menu on
  2026-09-12: a 400px panel with 559px of rows hanging out of the bottom
  of it. The cap belongs on the viewport, which is how `DialogShell` has
  taken `bodyMaxHeight` since `0.12.2` (B19). This is the same gap in the
  other component — ADOPTION **B31**.

  **What a cap is for, beyond tidiness.** A panel taller than the room
  above *and* below its anchor is not flipped by the positioner: it is
  moved to the **side**. Measured on the same menu — 724px tall, and it
  arrived to the right of the caret, full-window height, where a
  type-ahead belongs above the caret it is completing. A cap keeps the
  choice between above and below.

  It replaces the available-height cap rather than adding to it, so a
  caller that sets one owns it. `Popover/Capped` is the story.

## 0.12.4 — 2026-09-12

One fix, and it is half of 0.12.3's second change taken back out.

**Taking this puts a `Button` back where its caller puts it.** Nothing
else moves. Peek is not affected at all — 0 of its 327 stories — and in
Ship it is the four actions in `ProjectRail`, which go back to the left
edge they sat on before 0.12.3.

### Fixed

- **A `Button` no longer says `self-center`.** `IconButton` keeps it;
  this never needed it. The difference is the `h-8` / `h-6` a Button sets
  for itself: `align-items: stretch` only stretches a child whose cross
  size is `auto`, so a Button could never be stretched, with the class or
  without it. Measured in Chrome on 2026-09-12, in the same 260px row
  Finding 49 came from: **Button 32px with `self-center` and 32px
  without; IconButton 24px with and 226px without.** Only one of the two
  was ever at risk.

  What the class did do was decide the **other** axis. `align-self` beats
  the parent's `align-items`, so in a column a Button ignored the
  `items-start` its caller had asked for and centred itself. Found taking
  Ship to `0.12.3` (ADOPTION S31): its `ProjectRail` actions — "Copy
  Folder link", "Pair with another Folder…", "Archive project", "Delete
  project" — moved from x=1006 to x=1078/1053/1083/1006, with nobody
  asking. **Five of this package's own story frames had the same done to
  them**: `Menu/FromATrigger`, `MenuItem/SubmenuLive`, `Popover/AToolbar`,
  `Popover/FlippedForRoom` and `Popover/FromATrigger` each say
  `items-start … pt-6`, and each was getting a centred trigger instead.
  They draw what they ask for again.

  A control does not get to decide where its caller puts it. The tests
  hold both halves — the height it states, and the alignment it does not
  — and `Button/InATallRow` and `Button/InAColumnThatAsksForTheLeft` are
  the two pictures.

## 0.12.3 — 2026-09-11

Two fixes Katerina found reading Storybook, both about a control's own
size. Neither adds a prop; both change what something measures, so read
the note on each before taking this.

**Taking this moves every menu in both apps by 4.41px a row.** Nothing
else moves unless a button was being stretched, which nothing in either
app was doing outside a story.

### Changed

- **A default menu row is never shorter than 36px** (`min-h-9`). It had no
  floor at all: height came from 14px text and 6px of padding, which lands
  at 31.59px. Peek's Later menu had been forcing `h-9` — exactly 36px —
  since it was written, and was the only menu in either app out of step
  with the other six. Katerina ruled the package was what should change
  (2026-09-11): *"menu item height in the estiva-ui should be 36px and
  peek should stop forcing it there, it should naturally get the
  package's one"*. `tall` keeps its own 40px floor, and a row with a
  description still grows past both. Measured after: every menu row in
  every story in this Storybook is 36.00px, none excepted.

  **This moves every menu in both apps** — six in Peek, and Ship's — by
  4.41px a row. That is the point of it, but it is not a silent change.

- **A button cannot be stretched by the box it is dropped into**
  (`self-center` on `Button` and `IconButton`). `shrink-0` stopped a flex
  parent squashing a button; nothing stopped one stretching it, and a flex
  parent with no `items-*` stretches every child to its own height — so
  the ⋯ trigger in Peek's `TopicMoreMenu` story measured **24 wide and 228
  tall**. The apps never showed it because every real row says
  `items-center`; only the stories, which stand a control in a bare frame
  on purpose.

  **Half of this was taken back out in `0.12.4`**: `Button` never needed
  it, and the class was overriding what a caller asked for on the other
  axis. `IconButton` keeps it — it is the one that could be stretched.

## 0.12.2 — 2026-09-10

The six gaps Peek's adoption found, in one release, so Peek can finish
(D53, and Katerina 2026-09-10: *"let's fix the field issue in estiva-ui
properly and use base UI if needed"*). Nothing here is breaking; every
component without the new prop draws exactly what it drew.

### Added

- **`FieldLine` — the line a `Field` draws, on its own** (ADOPTION B24).
  Three surfaces in Peek put that small line under a *group* of controls
  — a value with Save and Cancel beside it, a Folder's action controls,
  another app's action controls — and each already has a section heading
  above it, so `Field` (which brings a label of its own) could not be
  used. All three spelled `text-xs text-error-default` by hand, and none
  of them was announced. This is the same two classes from one map in
  `Field.tsx`, plus **`warning`**, the tone `Field` has not got and
  deliberately: `Field`'s `error` also marks its control invalid, and a
  warning is not invalid. An `error` is `role="alert"`, the rest are
  `role="status"` — `Banner`'s rule, so the two agree.
- **`SectionHeader` and `CollapsibleSection` take a `trailing` slot**
  (B23): a count beside the title, held on screen while the actions come
  and go, and outside the title button so it is neither part of the
  toggle's name nor part of its hit target. Peek's Screener header
  carries its number as a `Chip` there and was the app's last hand-drawn
  folding header for want of the slot.
- **`ScrollArea` hands back the box that scrolls** — `viewportRef` and
  `onScroll` (B20). A conversation arrives at its newest message, keeps
  its place when older ones load above it, and jumps to the bottom on a
  reply; none of that is the region's to do, and none of it is possible
  without the box. Peek's two streams and its thread panel kept native
  bars for exactly this.
- **`DialogShell` takes `bodyMaxHeight`** (B19): the cap, and with it the
  body becomes a `ScrollArea`, so a long roster or a tall form scrolls in
  the package's bar rather than the browser's. The cap lands on the
  viewport and the padding on the content, so the bar is drawn over the
  padding rather than beside it. Peek's five dialogs passed
  `overflow-y-auto` on the body — and two of the five passed it with no
  cap, which never scrolled anything.
- **`Popover` takes `align="center"`** (B21), mapped to Base UI's own
  `center`. Peek's selection toolbar is centred over the text you
  selected (Katerina, PEE-19); only the two edges were mapped, so it kept
  the placement arithmetic that moving onto `Popover` was meant to
  delete.
- **`Toast` takes `warning` and `error` tones, and its leading icon now
  says which type it is** — a check for `success`, `brand` and `neutral`, a
  `!` for `warning`, an `×` for `error` (Katerina, 2026-09-10: *"the icons
  should be representative, x for error, ! for warning"*). It was a
  circle-check on every pill, so a warning would have arrived with a tick
  beside it, which is why a caller with bad news turned the icon off
  instead. Amber and red in the light themes; under Signal the same dark
  pill with the icon carrying the colour. `glow-warning` is a drop shadow
  as well as a box shadow now, so all three glows are both; `error` has no
  glow, because no theme defines one and a colour with no token is not
  approximated (D16).

## 0.12.1 — 2026-09-09

### Fixed

- **The frame owns the page's scrollbar.** `AppShell`'s content column
  (solid manner) is a `ScrollArea`; it had been a native `overflow-y-auto`
  box since the morning, so Ship's Issues and Projects pages — the two
  that scroll in the frame rather than inside themselves — still drew a
  native bar (Katerina, 2026-09-09: *"it won't take the scrollbar from
  estiva-ui"*). D40 said everywhere; the one place every page passes
  through had been left out. Measured on all four Ship pages: the tall
  Issues page scrolls in the package's bar with the native one hidden; the
  empty page fills and centres; the two detail pages take exactly the
  frame's height and scroll in their own columns. **The page contract**
  is on the AppShell page: a page is a flex child of `main` — `flex-1` to
  fill and scroll here, `flex-1 min-h-0 [contain:size]` to scroll inside
  itself — never `h-full`. Ship's four pages change accordingly (ADOPTION
  S30); Peek's floating manner is untouched. PLAN Finding 42.

## 0.12.0 — 2026-09-09

Katerina's Ship improvements (2026-09-09): three of her five turned out to
be the package's, and a sixth arrived mid-way. Nothing here is breaking;
the version is a minor because it adds.

### Fixed

- **`ScrollArea` stopped the page under every table and board.**
  `overscroll-contain` sat on a viewport Base UI makes `overflow: scroll`
  on *both* axes: a sideways region is also a vertical scroll box with
  nothing to scroll, and a wheel down over it was an overscroll that
  `contain` refused to chain. Measured in Chrome: 0px of page scroll with
  the pointer over Ship's project table, 446px without the line. The wheel
  is now kept per axis and only while that axis really overflows — Base
  UI's `data-has-overflow-x` / `-y` — so a wheel down over a sideways
  region moves the page (measured on the `SidewaysInsideAPage` story:
  page 300px, region 0) and a sideways swipe moves the region (region
  300px, page 0). A list with more to show still keeps the wheel from the
  page behind it. Both apps had it since `0.11.0` (PLAN Finding 40;
  ADOPTION B17).

### Added

- **`EmptyState` has a `scope`**: `page` (the default, today's look — the
  icon over a centred line) for a whole page with nothing on it;
  `section` for one empty section of a page that has other things on it —
  the line alone, left-aligned, no icon (Katerina's rule, 2026-09-09: the
  page decides, not the size of the box). **A `page` sits in the middle of
  its box both ways** (her second look: it sat near the top) — inside a
  flex column it takes the room left and centres in it; drawn straight
  into a page it takes `className="h-full"`. Stories `Page` and
  `Section`, in a box with a hairline so the placement can be seen;
  `Default` is now `Page`. Nothing moves until a caller says `section` or
  gives a `page` room; the callers to sort are ADOPTION B18.
- **`CollapsibleSection`** — a section that opens and closes: a
  `SectionHeader` whose title is the toggle, the rows under it, and the
  slide between (150ms; none under `prefers-reduced-motion`). On Base
  UI's `Collapsible` (D6): the state, `aria-expanded` and `aria-controls`,
  Enter and Space, the panel's height for the slide — `auto` again once it
  ends, so rows that arrive later are not clipped — and `hiddenUntilFound`,
  so the browser's find-in-page opens a closed section that holds the
  match. `storageKey` remembers open or closed in this browser; `open` +
  `onOpenChange` for an app that owns it. A closed section stays closed
  whatever is selected inside it (Katerina, 2026-09-09). Ship's sidebar
  takes it for Projects and Folders (ADOPTION S24); Peek's three
  hand-drawn accordion headers are P15.

### Changed

- **A `NavItem`'s count sits in a 16px centred box** — an icon's width —
  so a number under a `SectionHeader`'s action shares its centre: with
  right edges alone a digit sat 4px off a 16px icon (Katerina,
  2026-09-09; measured 4px, then 0). A one- or two-digit count moves at
  most 4.4px left; a three-digit one grows the box leftwards. The slot is
  the same width an icon would take, for a row that carries one instead.
- **A `Chip` given a `max-w-*` truncates its label** with an ellipsis
  instead of growing past the cap — `overflow-x-clip` + `text-ellipsis`
  on the label, `min-w-0` on the pill. Not `truncate`: that is
  `overflow: hidden` on both axes, and the label's line box (11px under
  Signal) is tighter than its glyphs, so the screenshot diff caught every
  descender cut off; `clip` is the one overflow that leaves the other
  axis visible (PLAN Finding 41). A chip with no cap draws exactly as
  before. For Ship's project chip on an issue row (ADOPTION S26), where a
  project's name can be long.
- **`SectionHeader`'s title is a button when it toggles**, and the
  keyboard can toggle it — the row was a `div` with an `onClick`, so it
  could not. The button fills the row up to the actions, which sit beside
  it now rather than inside it (a button inside a button is invalid
  HTML), so an action's click no longer has to be stopped from toggling.
  The hover fill and the actions' reveal are CSS, not React state — the
  actions are in the row at `opacity-0` until hovered *or focused*, so a
  keyboard user reaches them. A `render` prop swaps the title's element
  in Base UI's manner; it is how `CollapsibleSection` makes it a
  `Collapsible.Trigger`. Props otherwise unchanged; Peek's `TopicsPage`
  (the one caller) needs nothing. Measured at rest: the row is 32px and
  the label sits where it did. **Its own stories show the row and no
  chevron** — one component folds, and that is `CollapsibleSection`
  (Katerina's question, 2026-09-09); the `Collapsible` and `ActionsOnly`
  stories are gone. **A fixed heading no longer lights up on hover**: the
  fill says "this does something", so only a row with a toggle or with
  actions takes it — the Sidebar's fixed group (its Composed canvas shows
  both kinds) reads as a heading, not a control.
- **A `Breadcrumb` crumb takes an `icon`**, 16px before its label, for
  what kind of place it is — so a container's name is not mistaken for an
  item's (Katerina, 2026-09-09). Drawn beside the crumb, not inside it, so
  the crumb stays the one element that truncates; `aria-hidden`, in the
  crumb's own tone. Measured: 16px, centred on the 19.6px line, 6px either
  side — the trail's own gap; a trail without icons is what it was.

## 0.11.0 — 2026-09-08

Three things from Katerina's first look at Ship on `0.10.0`, the same night.

### Added

- **`ScrollArea`** — a region that scrolls without taking width for its
  scrollbar, on Base UI's `ScrollArea`. A native bar is part of the layout:
  the moment content overflows, the text column narrows and the right-hand
  padding looks wider than the left, in every scrolling surface of both apps
  (Katerina, 2026-09-08). The bar is drawn over the content instead — 6px,
  `border-strong`, showing while the pointer is over the region or the
  content moves, faded otherwise — so nothing shifts when it appears.
  Measured in Chrome: with forty rows overflowing a 280px box, the viewport
  keeps its full width; with four rows, no bar is drawn and the box is
  pixel-identical to a plain one.

  **Every scrolling surface in the package sits on it**: the `Menu` and
  `Popover` panels, the `Select` list, the `PreviewCard` card, the
  `Sidebar` column and the `AppShell` content column. The padding each drew
  on its box moved onto the scrolling viewport, so a surface that fits draws
  exactly as before and the bar sits at the panel's edge when it does not.
  In a `Select` of twenty options the arrow keys keep the highlight in view
  and the list stays the trigger's width.
- **`Divider` takes a `label`**: words in the middle of the line — a date
  between two days of messages, or where "new since you last read this"
  begins. `tone="warning"` for the second: the label in the warning colour,
  the lines in its wash. Both apps drew that rule by hand in the accent,
  which measures 3.3:1 on Ship's background and could not be read; the
  warning colour measures 9.6:1 there (Katerina, 2026-09-08). The line is
  named by its label for assistive tech.

### Changed

- **A pressed `Reaction`'s count reads in the text colour under the ship
  theme.** The accent on its own wash measures 2.70:1 there (Finding 4) and
  the number was the thing that vanished. The accent keeps the edge and the
  fill; signal keeps Peek's blue-on-wash, which reads.

### Callers

- Nothing to change to keep working. What is offered: a `ScrollArea` for
  each scrolling surface an app draws itself (Ship: the two detail columns,
  the two rails, the table and the board — ADOPTION S20), and
  `<Divider label tone="warning">` for the unread rule (S21).
- An app that styles native scrollbars in its `index.css` keeps that for the
  page's own bar; the package's surfaces no longer show a native one.

## 0.10.1 — 2026-09-08

Three defects, all found the same night by Ship's adoption of
`0.10.0` — which is what D19's early adoption points are for.

### Fixed

- **A field's control no longer loses focus when its error line appears or
  clears.** The control was wrapped in the 6px stack only when there was a
  line under it, so React re-created it the moment `error` or `helper` came
  or went — a person typing into a field whose error clears on input lost
  focus after the first keystroke, and Ship's dialog test found its input
  handle stale. The control now sits in the same place whatever is under it:
  a one-child flex column, which draws exactly as the bare control did.
  Pinned in `Field.test.tsx` (same element, still focused, across an error
  appearing and clearing).
- **The required asterisk stays out of the accessible name.** It was read as
  part of the label, so a required "Project" select was named "Project*".
  The asterisk is `aria-hidden`; `aria-required` on the control is the word
  for it (B13). Pinned.
- **A disabled button stays disabled as a `Menu` or `Popover` trigger.**
  Base UI's trigger parts keep a disabled state of their own and write it
  over the rendered button's, so a `ToolbarButton` with a `disabledReason`
  came out `aria-disabled="false"` and opened its panel (Finding 39, from
  Ship's message tools). Both parts are now told what the button already
  knows; the button stays reachable, says its reason, and does not open.
  Pinned in `Toolbar.test.tsx` for both parts.

### Callers

- Nothing to change. A test that matched a required control's name with the
  asterisk would change; none does in either app (Ship's matched "Project"
  and was the one that failed).

## 0.10.0 — 2026-09-08

**The second of the three releases D19 asks for.** Stages 3 and 4 of the
Base UI migration, the end-to-end review of stages 0 to 3, and two components
Katerina asked for on the way — `Toolbar` and `ReactionPicker`. `PLAN.md` had
them as two releases, `0.10.0` and `0.11.0`; nothing was published between
them, so they are one (D33).

**What renders differently, all of it ruled:** a tooltip waits 300ms, then
fades in while travelling 4px (D23, D26); a toolbar draws the package's
elevated box, so Peek's two hand-drawn strips become one box (D29); the
compact `PersonTrigger` has a visible focus ring again. Everything else
matches the previous baseline to the pixel in both themes; the only recurring
difference is `Skeleton`'s pulse, which is the shot tooling's own noise floor.

**What a caller must do** is `migration docs/ADOPTION.md`, rows B4 to B16,
S7, S14, S15, P16, P22, P26 and P27. The one change that breaks a build is
`Menu`: it owns its trigger now, and eight call sites across the two apps
delete their open state, anchor arithmetic and `onClose` and pass `trigger`
instead (B9). Sixteen test assertions change from `button` to `combobox` for
a `Select`'s trigger (B8). Each app mounts one `TooltipProvider` at its root
(B6). The rest arrives with the version bump and nothing is written to get
it.

### Two small fixes for links (2026-09-08)

Both found while fixing Ship's SHI-20, where every sidebar click reloaded
the whole app, and held back until stage 4 landed (ADOPTION S14, S15).

#### Added

- **`Breadcrumb`'s `Crumb` takes `onClick`.** A crumb is a plain anchor, so
  in a router app a click on it reloaded the page — and Ship's breadcrumbs
  were the last links doing so, after SHI-20 moved every other link onto
  `linkTo`. The prop is spread onto the anchor and nothing else; the `href`
  stays a real address so the link can still be copied or opened in a new
  tab. Called only on a crumb with an `href`, since a crumb without one is
  not a link. Pinned in `Breadcrumb.test.tsx`, which is new — the page had
  four claims and no test.

#### Changed

- **`Sidebar`'s page repeats `NavItem`'s navigation rule.** `NavItem.mdx`
  said it — a router app keeps a thin wrapper that intercepts the click —
  but `Sidebar.mdx` is the page someone reads while assembling a sidebar,
  and it said nothing, with an example still on hash links. Peek followed
  the rule; Ship did not, and shipped a sidebar whose every click rebooted
  the app. The examples on the three pages now use real paths, and the
  paragraph is there.

#### Callers

- Ship `views/IssueView.tsx` and `views/ProjectView.tsx` pass `linkTo(href)`'s
  `onClick` per crumb, and the breadcrumb reload goes (**S15**). Peek's trail
  is elsewhere and is not affected.
- Nothing else changes: `onClick` is optional, and a crumb without it
  behaves exactly as before.


### Toolbar and ReactionPicker (2026-09-08)

Two components Katerina asked for on 2026-09-08, pulled forward from stage 6,
and two answers to what she found reading stage 4's stories.

#### Added

- **`Toolbar`** — a strip of controls that behaves as **one** control: Tab in,
  arrow keys along, Tab out — **on the elevated box a floating strip needs**.
  Base UI's `Toolbar`, with this package's `IconButton` as **`ToolbarButton`**,
  plus **`ToolbarSeparator`** and **`ToolbarInput`** (a field that keeps the
  arrow keys for its caret while it has focus).

  **The box is the same `MenuPanel` a `Menu` draws**, because a floating strip
  and a floating list are the same box. Peek had built it twice and the two had
  already drifted — its quick menu `rounded-sm` with `shadow-sm` and a subtle
  border, its reaction picker `rounded-lg` with `shadow-lg` and a default one.
  `surface={false}` for a strip inside something that draws it already.

  The panel **wraps** the strip rather than being composed onto it: `MenuPanel`
  is a flex column, right for a menu's rows and wrong for a row of controls,
  and Tailwind emits `flex-col` after `flex-row` — so a merged class list would
  stand the toolbar on its end whatever order the classes arrived in.

  **It exists because every strip in the suite is as many Tab stops as it has
  buttons.** Ship's reaction row, Peek's composer strip and the editor's
  formatting strip are each a hand-rolled `<div class="flex">` of
  `IconButton`s. Measured in Chrome, four buttons: **one Tab stop in a
  `Toolbar`, four in the row beside it** — and the story puts the two side by
  side so the difference can be counted rather than described.

  A disabled control **keeps its place in the walk**, because a strip whose
  controls come and go from the arrow keys as their state changes is a strip
  you cannot learn — and a `disabledReason` you cannot reach is a reason
  nobody reads. A `ToolbarButton` **must be inside a `Toolbar`**: Base UI
  throws otherwise, since a part with no strip has no walk to join.

  **The gap, stated: Home and End do nothing.** Base UI's composite implements
  them behind `enableHomeAndEndKeys` and `Toolbar.Root` does not pass it, so
  the page does not claim them and a test pins the gap. The arrows wrap, which
  reaches either end in one press of a strip this size.

- **`ReactionPicker`** — the reactions on offer, to choose one from. **A
  `Reaction` is the answer; this is the question.** Peek's `ReactionPicker`
  (2026-09-03), moved in, with three things changed on the way:

  - **it is a `Toolbar`**, so the row is one Tab stop rather than one per
    emoji — Peek's five were five things to Tab past to reach anything after
    the card;
  - **its box is `Toolbar`'s**, so it is the one elevated surface rather than
    a second hand-typed copy of it. Inside a `Popover`, which draws that box
    already, it takes `surface={false}`;
  - **it opens above the control that was pressed**, not below — the thing
    being reacted to is underneath it (Katerina, 2026-09-08);
  - **it says nothing about which reactions are yours.** That is `Reaction`'s
    state, in the row of pills on the card. A picker that also reported it
    would be two components wearing one name, so `selected` is gone;
  - **the vocabulary stays with the app.** Which emoji, and what each one
    means, is product knowledge: it arrives as `options`, and every option
    owes a `label`, because the emoji is `aria-hidden` here for the same
    reason it is on `Reaction`.

#### Changed

- **`Popover` takes `side`, and every panel holding a `Toolbar` asks for
  `top`** (Katerina, D30). A strip of controls acts on what is under it, so it
  stands over that rather than on top of it — and over a text selection, a
  panel below covers the line that tells you what you have just selected.
  Measured on all five: `data-side=top`, 4px above the trigger.

  **It is a preference, not a promise.** `side` says which side to try;
  Floating UI measures the room and flips when there is none, which is the
  reason the placement is the library's job and not arithmetic of ours. A
  story shows exactly that — `FlippedForRoom` asks for the top with no room
  above and comes out below. The default stays `bottom`: a rename field is
  *about* its trigger and hangs from it.
- **Every `Popover` story that draws a strip now draws a real `Toolbar`**,
  which is what the hand-rolled rows were standing in for.
- `Reaction` and `Chip` point at `ReactionPicker` and `Toolbar` where they used
  to point at "a toolbar of IconButtons", and `Choosing.mdx` gains a row for
  each.
- The `chip` and `input-label` type tokens are merged with `cn()` like every
  other class. Three files carried a note saying they must **never** be merged;
  that stopped being true when `cn()` was taught the ramp, and `cn.test.ts`
  pins it.

#### Removed

- **`DialogShell`'s `Confirmation` and `Alert` stories — both of them.** Each
  hand-built what `ConfirmDialog` *is*: the same "Delete this?", the same
  Cancel and destructive Delete. `Confirmation` built it wrongly on top of
  that — a plain dialog, so a press on the backdrop dismissed the question,
  which is exactly what D20 stopped. A story showing the thing the page's own
  "When not" tells you not to build is worse than no story (Katerina,
  2026-09-08).

  **`alert` therefore has no story here, on purpose**, and the page says so:
  `ConfirmDialog` is the only thing in the package or either app that uses the
  prop — checked, not assumed — so its canvases and its nine tests are that
  prop's coverage.

  Two stories replace them, and each covers a prop that had none:
  **`WithHeaderContent`** (a back button and a count in place of the title) and
  **`WithoutAFooter`** (the body keeps the card's bottom edge).

- **`Toolbar`'s `AgainstALooseRow` story.** It set a toolbar beside a plain row
  to make the Tab-stop difference countable, which is an argument rather than a
  variant — and stories introduce the component, they do not argue for it
  (Katerina, D32). The measurement it made lives in `Toolbar.test.tsx`, where a
  claim belongs.
- **`ReactionPicker`'s `Fewer` story.** Two options rather than five is not a
  variant: the row is whatever `options` holds, and nothing here caps or wraps
  it. The page says so in a line instead.
- **`ReactionPicker`'s `FromAQuickMenu` story is `FromATrigger`.** "Quick menu"
  is Peek's `ConversationQuickMenu` — furniture this package does not have, and
  a story may not name what does not exist here (Katerina: *"what is the quick
  menu? Do we have it?"*). What it draws is a card with a `Toolbar` of actions,
  one of which opens the picker above itself.

#### Callers

- **Nothing breaks.** Both components are new and `Popover`'s `side` defaults
  to what it did before.
- **Peek's `ReactionPicker` becomes a three-line wrapper** holding
  `REACTION_EMOJIS` and `REACTION_NAMES` — the vocabulary — and its hand-drawn
  panel goes to the `Popover` it already needs (**B16**).
- **Every hand-rolled strip of `IconButton`s becomes a `Toolbar`**: Ship's
  reaction row, Peek's composer strip and the editor's formatting strip
  (**B15**).

### The review of stages 0 to 3 (2026-09-08)

Everything the earlier stages built, read again and driven in a browser. The
code was right; what was wrong was almost all in what the components *say* —
to a screen reader, and on their own pages.

#### Fixed

- **A face said the wrong thing, everywhere one appears.** The initials are a
  drawing of a name, and they were being read as text. Measured with the same
  algorithm an app's own tests use:

  | | Announced as | Now |
  |---|---|---|
  | a button holding a `Person` | "AD Ana Duarte" | "Ana Duarte" |
  | the same, with a picture | "Ana Duarte Ana Duarte" | "Ana Duarte" |
  | a `MenuItem` led by a face | "ADAna Duarte" | "Ana Duarte" |
  | `PersonTrigger`, the row | "AD Ana Duarte" | "Ana Duarte" |
  | `PersonTrigger`, `compact` | **"AD"** | "Ana Duarte" |
  | `AvatarGroup` | "AD BC CD" | "Ana Duarte", "Ben Carter", … |

  **`Avatar` is silent by default now** — almost every face in the suite sits
  beside the name it belongs to, and a picture that spoke there said the name
  twice — and takes **`label`** to name a face that stands on its own.
  `PersonTrigger`'s compact shape takes its own name from the person, so the
  icon-only control that owed a name no longer owes one; a caller can still
  name what it *opens* instead, as `IdentityMenu` does.

- **The compact `PersonTrigger` had no visible focus at all.** It carried
  `focus:outline-none` with nothing put in its place — measured `outline:
  solid 2px rgba(0,0,0,0)`, no shadow — on the account trigger in Peek's top
  bar. It wears the ring `Button`, `IconButton` and a `Tab` already wear.

- **`Field`'s `required` drew the asterisk and told nobody.** The control
  carried neither `required` nor `aria-required`, so the one thing the mark
  means never reached a reader who could not see it. The Field marks the
  control itself (`aria-required`, not the native attribute, which would also
  switch on a validation bubble no app here uses). It reaches **every control
  the package offers**: `Select`, `ChipInput` and `Checkbox` take fixed prop
  lists and dropped it silently until each was told.

- **A `Tabs` row could not be named.** Its `tablist` had no name and no way to
  give one, so two rows on a page were announced as two identical "tab
  lists". `aria-label` / `aria-labelledby` now reach the list.

- **`EditableText` dropped a native `title` and an `aria-label` that was never
  read.** The `title="Click to edit"` was the last browser tooltip in the
  package — its own timing, its own look, no theme — beside an `aria-label`
  that already said it. The read-only branch's `aria-label` sat on a bare
  `<div>`, which ARIA does not let an author name.

#### Added

- **`Rail` has a page and stories**, which it never had while being a public
  export: four canvases, and the two things a caller needs to know — it is a
  `<nav>` landmark and owes a name where an app has two, and it deliberately
  does not scroll.
- **Tests for the two stage-3 components that had none.** `ConfirmDialog` (9):
  the alert role, D20's backdrop that must not close it, Escape and the ✕ that
  must, a refused action that keeps it open, and the buttons that wait.
  `EditableText` (13): every sentence on its page, since Base UI supplies the
  field and *nothing else* — Enter commits trimmed, Escape restores, blur
  commits, an unchanged value is not committed, a refusal and a throw both
  keep the text, and Shift+Enter is a new line only when multiline.
- `Avatar.name.test.tsx` (10) — the table above, pinned.
- The keyboard tests `Menu` never had, and `Field`'s `required` across all six
  controls.

#### Changed

- `Field`'s label is merged with `cn()` like every other class list. It was a
  template literal, under a comment saying the type token must never be merged
  — which stopped being true when `cn()` was taught the ramp.
- `PersonTrigger.mdx` no longer tells callers to swallow `mousedown`: `Menu`
  owns its trigger since stage 4, and the trap that advice worked around is
  gone with it.

#### Callers

- **Nothing to change, and two app tests get easier.** A query for a person's
  name — Ship's `getByRole('button', { name: /Ana Duarte/ })` — matched the
  old "AD Ana Duarte" only because it is a regular expression. An exact name
  now works. Nothing in either app queries by `title` or by the initials
  (**B12**).
- A `Field` with `required` now marks its control, so an app test may assert
  `aria-required` where it could not before. Nothing needs to.

### Stage 4 — everything that floats (2026-09-07, reviewed 2026-09-08)

Tooltip first, because it was in the way of everything else.

#### Changed

- **`Tooltip` and `WithTooltip` are Base UI's `Tooltip`.** The gap this
  library had written down about itself is closed: **a tooltip shows on
  keyboard focus**, not on hover alone. `Tooltip.mdx` said "it shows on hover
  only — there is no focus or touch trigger" until today, which meant the
  reason a disabled control gives — the whole point of `disabledReason` —
  could not be read without a mouse. Gone with it: the `createPortal`, the
  `getBoundingClientRect` arithmetic and the two clamps this file kept
  against the viewport's edges. Floating UI places, flips and clamps it now,
  and the measured geometry is unchanged — 6px from the trigger, centred on
  it, 8px clear of every screen edge, flipped to the other side when that
  edge is close.

- **A tooltip waits 300ms, and a toolbar only pauses once** (Katerina, D23,
  2026-09-07). It used to appear the instant the pointer arrived, which
  flashed a pill per button when sweeping a row. Mount one
  **`TooltipProvider`** (new export) at the top of an app and every tooltip
  below it shares that delay: the first waits, the neighbours open as the
  pointer reaches them while the group stays warm. Measured in Chrome: 325ms,
  then 22ms, then 19ms across three buttons. Without the provider each
  tooltip still waits its own 300ms — nothing breaks, the row simply pauses
  on every button.

- **It fades and moves** (Katerina, D26, 2026-09-07): 120ms in, 80ms out,
  travelling 4px away from the trigger — from below when it stands above a
  control, from above when it hangs beneath one. It had no animation at all,
  and could not have had one: Base UI is what keeps the pill in the DOM until
  the transition finishes. Moving between triggers inside a warm group skips
  it, so a toolbar sweep does not flicker. `prefers-reduced-motion` removes
  it.

- **`Select` is Base UI's `Select`.** Deleted with the port: `createPortal`,
  the whole `onKeyDown` switch, the outside-click, resize and page-scroll
  listeners, the `aria-activedescendant` bookkeeping, the `scrollIntoView`
  that kept the highlight visible, and the index this component counted to
  know which option was active. **Not one pixel moved**: 187 of 190 stories
  identical in signal and 188 of 190 in ship, the rest being Skeleton's
  shimmer. The open list was measured by hand, since a closed trigger is all
  a screenshot sees — 4px under the trigger, as wide as it, capped at 288px
  and scrolling inside that; in a bottom-right corner it flips above the
  trigger and slides left, still at its full height and fully on screen.

  **It keeps opening below the trigger** (Katerina, D24). Base UI would
  rather lay the list *over* it so the chosen option covers the trigger's
  own text, the way macOS does; that is off, because all fourteen call
  sites open below one today.

  **Gained, and nothing here implements any of it: typeahead** — type the
  first letters of an option and the list jumps to it — a highlight that is
  one `data-highlighted` attribute for pointer and keyboard alike rather
  than an index, and a value that can belong to a form.

- **The `Menu` family is Base UI's `Menu`** — `Menu`, `MenuSub`, `MenuItem`,
  `MenuSection`, and `IdentityMenu` with them. **The arrow keys walk the
  rows**, which is the first thing a keyboard user notices and the thing the
  page said did nothing: ↑ ↓ move and wrap, Home and End jump, typing a
  row's first letters goes to it, → opens a submenu and ← closes it, and
  focus moves into the menu on open and back to the trigger on close.

  Deleted with the port: the `createPortal`, the `mousedown` listener on
  `document`, the Escape listener beside it, the resize and scroll
  listeners, the provisional hidden render the shell did in order to measure
  itself, and `MenuSub`'s whole hand-rolled edge-flip. Measured against a
  trigger: 4px below it, left edges flush.

- **`IdentityMenu`'s arrow keys walk the actions only** (Katerina, D22),
  measured: ↓ goes Edit your profile → Copy public key → Sign out → wraps,
  stepping over the identity block, the workspace line and the notes. The
  identity and workspace sections are `Menu.Group`s labelled by their
  headings, so they are announced as named groups rather than as menu items
  that are not items.

- **BREAKING: `Menu` owns its trigger, and its three anchorings are gone.**
  It takes `trigger` — the control itself, as an element — and is always
  mounted; Base UI decides when it shows. `anchor`, `position`, `onClose`
  and `closeOnLeave` are deleted with the code that needed them.

  This is the standard rather than a preference (Katerina, 2026-09-08: *"if
  your fixes are part of base ui, I would definitely be for using the
  standards"*). **Five defects shared one root cause** — Base UI not knowing
  which element opened the menu — and four of them had needed a hand-written
  answer, each of which is now deleted:

  - a press on the trigger stopped closing the menu. Base UI dismisses on a
    **captured `pointerdown`**, which the old `onMouseDown` +
    `stopPropagation` guard could not reach in the bubble phase — measured:
    the identity menu could no longer be closed by clicking its own face;
  - hovering a submenu row unmounted the whole menu (the `sibling-open`
    special case);
  - a hover menu shut itself coming back from a submenu (the
    `data-estiva-menu` tagging, written and then deleted inside this stage);
  - opening from the keyboard highlighted nothing;
  - a hover menu could only be opened by a click.

  **What a caller writes now is nothing**: no open state, no anchor, no
  `onClose`, no `onMouseDown` guard. `Menu` takes `trigger`, and optionally
  `openOnHover`, `open` / `onOpenChange` and `actionsRef`. Every call site is
  a net deletion; the eight of them are listed under Callers.

- **`IdentityMenu` anchors its panel to the trigger, not to the wrapper**, and
  that was a live defect rather than a tidy-up. The wrapper's box is the app's
  to lay out: in a flex row with the default `align-items: stretch` it takes
  the row's full height and the panel hung from the bottom of *that* —
  measured at **360px below the face** in a 420px row, with a scrollbar it
  should not have had. Anchored to the button both go: 4px below, right edges
  flush, standing at its full 380px. Peek already works around a cousin of
  this with `className="flex"`.

- **A hover menu no longer shuts itself when you come back from a submenu
  row** — the defect Katerina reported in Peek, and older than this stage.
  Moving between a row and its panel leaves the parent popup as far as the
  DOM is concerned, so the shell's own 150ms leave timer started. It was
  first patched here by tagging every box of one menu; that patch is deleted
  and the answer is Base UI's, which owns the whole hover choreography
  including the diagonal from a row out to its panel. Measured: `Move to…` →
  the row below it keeps the parent open.

- **`openOnHover` and `MenuSub` cannot be used together, and saying so is now
  the component's job.** Measured 2026-09-08: enter a submenu's panel, then
  leave in any direction that does not cross back over the parent, and
  neither the submenu nor the menu ever closes again — at 200ms, 500ms, 1s
  and 2s. Both triggers hard-code Floating UI's `safePolygon({
  blockPointerEvents: true })`, which blocks pointer events while the path
  from row to panel is live, and leaving that way never resolves the polygon.
  There is no prop for it. So a `MenuSub` inside a hover-opened menu logs a
  development-only error naming the fix — open the menu on a press — because
  the failure is a menu that will not go away and its cause is two files
  from where it shows. The two Peek menus this affects are in Callers.

- **The menu popup takes `outline-none`.** Opened from the keyboard, Chrome
  drew a ring around the **whole panel** (`outline: auto 1px`, measured),
  which reads as “the menu is one thing” rather than “these rows are the
  things”. The rows keep their own highlight. Exactly the fix `DialogShell`'s
  card needed at stage 3, in a second place.
- **A row outside a `Menu` no longer claims `role="menuitem"`.** ARIA requires
  a `menuitem` to sit inside a `menu` or a `menubar`, and `MenuPanel` is a
  `<div>` with no role — so the four Peek files that draw rows on a bare panel
  were each telling a screen reader they held menu items of nothing. They are
  plain buttons now, which is what they behave like. Those pickers are really
  a listbox pattern; saying so properly belongs with `ChipInput` at stage 5,
  and claiming the wrong role in the meantime is worse than claiming none.
  Nothing queries the role outside a real menu — checked in both apps.
- **`MenuItem` and `MenuSection` still work with no `Menu` around them.**
  Peek's `@`, `/` and `[` pickers and its compose menu draw a bare
  `MenuPanel`, because a popup inside a text editor cannot have a menu's
  keyboard — the editor's suggestion plugin already owns it. A Base UI
  `Menu.Item` outside a `Menu.Root` has no context to read, so those rows
  stay the plain buttons they have always been and only rows inside a real
  menu become the part. Four Peek files depend on this; it is pinned by
  tests.

- **A `MenuItem` is still a `<button>`.** Base UI's part draws a `<div>`;
  `render` plus `nativeButton` keeps the element the design was drawn with.
- **A Select's list follows its trigger when the page scrolls.** It used to
  close, and had to: the list was `fixed` to where the trigger *had been*,
  so closing was the only way it could avoid being left behind. It now
  tracks, and disappears if the trigger scrolls out of sight rather than
  floating over whatever has scrolled into its place. The list's own scroll
  never dismissed it and still does not.
- **`Button` and `IconButton` no longer wrap themselves to carry a tooltip.**
  The button *is* the trigger, so the component's root is the `<button>`.
  This was the loose end stage 3 finished on: an `IconButton` with a
  `tooltip` returned `WithTooltip`'s wrapper `<div>` as its root, so a
  `Dialog.Close` or a `Menu.Trigger` composed onto the wrapper and not the
  button. **Measured consequence, and it is a fix rather than a cost:** with
  the wrapper gone an IconButton that carries a tooltip sits at exactly the
  same height as one that does not. It used to sit **1px higher** — the
  wrapper was `inline-flex`, which takes its baseline from its first flex
  item rather than from its own last line box. Inside a flex row, which is
  where both apps put them, the wrapper never made a difference and nothing
  moves. The two IconButton stories are the whole of this stage's screenshot
  diff.

- **A disabled control with a `disabledReason` keeps its pointer events.** It
  had `pointer-events-none`, which was harmless while the wrapper caught the
  hover and fatal once the button became the trigger — a trigger the pointer
  cannot land on never opens a tooltip. Base UI already swallows the click
  (`focusableWhenDisabled` gives `aria-disabled` and a prevented `onClick`),
  so nothing else needed it. A plainly disabled control, with no reason to
  give, keeps `pointer-events-none` as before.

- **`DialogShell`'s ✕ is a `Dialog.Close`**, which is what the wrapper was
  blocking. The dialog now closes through its own state machine whichever way
  it is closed — the ✕, Escape, a press outside — instead of one of the three
  going around it, and Base UI reports which.

#### Added

- **`TooltipProvider`** — one shared delay for every tooltip below it. See
  above; an app mounts one at its root.
- `Tooltip` takes the props of the `<div>` it renders, so it can be what
  `Tooltip.Popup` renders and stay the single definition of the pill.
- `Tooltip.test.tsx`, which the component never had: 14 tests pinning what
  the page claims, including the two exits it now has (Escape, and a click on
  the trigger) and the focus behaviour that replaced the stated gap.
- A **toolbar** story, where the shared delay is visible.
- **`Popover`** — a floating panel from a trigger: the same elevated surface
  a `Menu` draws, with none of a menu's semantics. **It exists because
  `Menu` was being used for this.** Peek's selection toolbar puts a text
  field inside one and its debug panel fills one with toggle rows; since the
  menus moved onto Base UI a `Menu` gives its contents roving focus and
  typeahead, which is wrong for both and would fight the field outright.
  Beyond those two it is what Peek's thirteen hand-written overlays become
  (`COMPONENTS-PEEK.md` F5).

  **The API is `Menu`'s, deliberately**: it takes the `trigger` and owns
  everything after — the toggle, the placement, the dismissal and the focus
  return. What differs is inside: it announces itself as a dialog, Tab walks
  its contents in order, and **focus lands on the first thing in the panel**,
  which is the whole point. Measured in Chrome: 4px under its trigger, the
  field focused on open, Tab going field → Cancel → Save, Escape closing it
  and giving focus back to the trigger, a second press of the trigger closing
  it rather than closing and reopening it, and **zero** elements with a menu
  role anywhere in the panel.

  Plus the one mode a `Menu` has no use for: **a panel with no trigger element
  at all**, hung from a rect the caller measured — a toolbar over a text
  selection, which is not a control and cannot be one. That mode is
  controlled, because there is nothing for Base UI to watch, and **it does not
  take focus**: the person is still in the text, and a toolbar that moved the
  caret out of it would end the edit it exists to serve. Measured with focus
  moved in, before that was decided: the first control's tooltip opened on
  `:focus-visible` and ate the Escape that should have closed the panel, and
  the caller's re-read of the selection fought the panel's own dismissal —
  both intermittently. Neither happens with focus left alone. **The cost is
  stated on the page**: an anchored panel cannot be reached by keyboard, so
  what is in one must be reachable another way.

- **`PreviewCard`** — more of a thing, on hover. **It exists because Peek's
  Screener preview is this, hand-written**: its own `createPortal`, its own
  "prefer the right, flip left if it would run off screen" arithmetic
  against `window.innerWidth`, and its own clamp against the bottom edge.
  Measured against the same numbers: it opens 12px to the right of the row,
  360px wide, and flips when that side has no room.

  It opens 350ms after the pointer rests and closes 200ms after it leaves —
  long enough not to flash a card at every row while crossing a list, and
  long enough to cross the gap into the card. **`content` renders only while
  the card is open**, so a preview that fetches does not fetch once per row
  on screen. Not a tooltip: a tooltip is a word for a control and cannot be
  pointed at; this holds content and can.

- Both draw `MenuPanel`, so the elevated box still has one definition — and
  both have a page, stories and tests of their own (`Popover.test.tsx`, 9;
  `PreviewCard.test.tsx`, 4).
- `Menu.test.tsx`, which the shell never had: 19 tests, including the whole
  Keys table — the arrow keys and their wrap, Home and End, the typeahead,
  and → opening a submenu onto its first row — the rows working on a bare
  `MenuPanel`, and the trigger press that must not reopen the menu.
- Menu stories: **`FromATrigger`** (the live menu, its submenu and the whole
  keyboard), **`InFlow`** (the anchoring two app callers use and no story
  covered), and `IdentityMenu`'s **`FromItsTrigger`**.
- `Select.test.tsx`, which the component never had: 11 tests for what the
  page claims, including the typeahead it just gained and the two
  assertions Ship makes on it, repeated here so a break shows up in this
  repository rather than in Ship's adoption PR.

#### Removed

- **`clampBox` and `fitSubmenu`, and all three geometry helpers stop being
  exported.** Floating UI places every floating surface now, so nothing
  calls the first two. **`fitMenu` survives, for one caller: `ChipInput`**,
  whose suggestion list is still hand-placed — so `fit.ts` is *not* deleted
  at this stage, and `PLAN.md` §6 was wrong to say it could be. It had four
  callers, not three. It goes at stage 5 with `ChipInput`.
  `Menu.fit.test.ts` becomes `fit.test.ts`, keeping the `fitMenu` cases as
  `ChipInput` uses them and dropping the rest.
- **`Select.fit.test.ts`** — eight assertions about the pure geometry this
  component grew and then shared with the Menu shell. The geometry is
  Floating UI's now, so there is nothing of ours left to assert. What it
  covered is measured in a browser instead, because jsdom lays nothing out:
  a jsdom test claiming to check placement checks nothing. (`fit.ts` itself
  goes when the Menu shell follows.)
- **`Menu`'s `anchor`, `position`, `onClose` and `closeOnLeave` props.** See
  the breaking entry above. Every one of them existed because the caller
  owned the open state; the trigger does now.

#### Callers

**This release breaks every `Menu` call site**, and each one shrinks. The
eight are read from the two apps, not estimated:

| File | Today | After |
|---|---|---|
| Peek `ConversationMoreMenu` | in-flow, `onClose` | `trigger` |
| Peek `HuddleCard` | `anchor`, `align`, `closeOnLeave`, `onClose` | `trigger`, `align` |
| Peek `ThreadReplyCard` | `anchor`, `align`, `closeOnLeave`, `onClose` | `trigger`, `align` |
| Peek `ScreenerLaterMenu` | `position` from a measured rect, `onClose` | `trigger` |
| Peek `TopicMoreMenu` (`ConversationHeader`, `PersonRow`) | `position`, `onClose` | `trigger` |
| Peek `SelectionToolbar` | `position`, `onClose` | **`Popover`**, anchored to the selection (P26) |
| Peek `DebugMenu` | `position` from `window.innerWidth`, `onClose` | **`Popover`** with a `trigger` (P26) |
| Ship `ConversationThread` | in-flow, `onClose` | `trigger` |

Each also deletes its `open` state, its `getBoundingClientRect()` call and
the `onMouseDown` + `stopPropagation` guard beside its trigger — those
guards are dead code now, and were already failing against Base UI's
captured `pointerdown`. **`ADOPTION.md` B9** is the row.

- **`openOnHover` must come off any menu that has a `MenuSub`** until Base UI
  offers a way through `safePolygon`. Both Peek menus that use it have one:
  `ConversationMoreMenu` and `ThreadReplyCard`. They open on a press instead;
  the component logs a development error if they do not (**B10**).
- Mount a `TooltipProvider` at each app's root, or tooltips pause one per
  button instead of once per row (**B6**).
- **A Select's trigger is a `combobox`, not a `button`** — the correct ARIA
  pattern for the control, and Base UI's doing. No product code changes;
  **sixteen test assertions do**, read from the two apps rather than
  guessed: Ship's `App.test.tsx` (5), `components/ui/ui.test.tsx` (3),
  `components/dialogs.test.tsx` (2) and `components/rails.test.tsx` (1),
  and Peek's `components/ui/ForeignObjectWidget.test.tsx` (5). Each is a
  `getByRole('button', { name: … })` on a Select trigger and becomes
  `getByRole('combobox', …)`. Peek already has one
  `queryByRole('combobox')` assertion, and it still holds (**B8**).
- Nothing is written to get the 300ms wait, the fade or the focus
  behaviour — they arrive with the release (**B7**).
- `peek/src/components/ui/WithTooltip.tsx` re-exports the package's and needs
  no edit.

### Stage 3 — forms and dialogs (2026-09-07)

Six components onto Base UI, and the one gap this library had written down
about itself is closed: **dialogs trap focus and give it back**.

#### Changed

- **`DialogShell` is Base UI's `Dialog`.** Focus is trapped inside the card
  and returns to whatever opened it when it closes; the rest of the page is
  marked `inert` while it is open. `DialogShell.mdx` said "focus is not
  trapped or moved" until today — that sentence was true, and it is why this
  stage exists. The portal, the backdrop, the outside press and Escape are
  Base UI's now, so the `keydown` listener this component kept on `document`
  is gone. **The DOM shape is unchanged on purpose** — backdrop, then a
  full-screen flex layer centring the card — because Base UI positions
  nothing for a dialog and keeping the layer is what keeps the pixels.

  New prop **`alert`**: a press on the backdrop stops closing it, and the
  card announces itself as `role="alertdialog"`. Escape and the ✕ still
  close it.

- **`ConfirmDialog` is Base UI's `AlertDialog`**, through that prop.
  **A press on the backdrop no longer cancels it** (Katerina, D20,
  2026-09-07): a destructive question is answered rather than clicked away.
  This is the one behaviour stage 3 changes deliberately, and the only one a
  person can notice without a keyboard. No caller changes.

- **`Field` is Base UI's `Field`.** The label names the control by
  construction, for its own `Input` and `Checkbox`, for our `TextInput`,
  `Textarea` and `SearchInput`, and for anything rendered through
  `Field.Control`. Two behaviours reversed and both are improvements:
  **an `id` set on the control is now kept** and the label follows it
  (the Field used to override it), and **a control rendered outside a Field
  now carries a generated id of its own** (it used to carry none). The id is
  inert — nothing points at it — and neither app asserts on its absence.

- **`TextInput` and `SearchInput` render Base UI's `Input`;
  `Textarea` and `EditableText`'s multiline state render `Field.Control`
  as a `<textarea>`.** Class lists verbatim. `EditableText`'s read state,
  its draft, and every rule about when a commit happens stay ours — Base UI
  has no opinion about what an edit means.

- **`Banner` takes an optional `onDismiss`** (Katerina, D21): an ✕ at the
  right-hand end, with `dismissLabel` naming it. Without it the strip is
  byte-for-byte what it was. With it the row is 40px rather than 36px,
  because the button is taller than the line of text.

#### Added

- **`Button` and `IconButton` accept a `ref`.** They typed their props as
  `ButtonHTMLAttributes`, which has no `ref`, so a caller could not take one
  — and a Base UI part composes through `render`, which needs one. React 19
  already handed `ref` to a function component as an ordinary prop, so it was
  riding in on the spread and reaching the element all along; **the type was
  the only thing stopping anyone**. `PersonTrigger` already had it.

  This is stage 4’s prerequisite, done early at Katerina’s asking: a
  `Menu.Trigger` or a `Dialog.Close` **is** one of these buttons rather than
  wrapping one. Both compositions are pinned in `Button.compose.test.tsx`.

  **One thing it does not yet unlock**, and it was measured rather than
  assumed: `DialogShell`’s ✕ still calls `onClose` by hand rather than being
  a `Dialog.Close`. An `IconButton` with a `tooltip` returns `WithTooltip`’s
  wrapper `<div>` as its root, so the part would compose onto the wrapper and
  not the button. **It needs `WithTooltip` on Base UI’s `Tooltip` first**,
  which is stage 4.

- **`Field` gains `helper` and `error`.** The line under the control, which
  Ship built by hand in two dialogs (`COMPONENTS-SHIP.md` F14) and Peek in
  four (`COMPONENTS-PEEK.md` F14) — always the same two class lists, and
  never announced. An error **replaces** the helper rather than joining it,
  which is what those callers did, and setting it marks the control invalid,
  so a caller no longer passes `aria-invalid` beside it.

- **`glow-accent` and `glow-success` are box shadows as well as drop
  shadows** (`shadow-glow-accent`, `shadow-glow-success`). They arrived as
  `dropShadow` only, for D16's icon glows; a glow on a *surface* is a box
  shadow, and Peek's composer had been writing its send button's as an
  arbitrary value for want of the utility (`ADOPTION.md` P22). `cn()` knows
  both, and `cn.test.ts` pins the pair to the preset.

#### Removed

- **`Field`'s `htmlFor` prop is gone.** It existed to name the generated id
  from outside, and there is no generated id to name any more: an `id` set on
  the control is kept, and the label follows it, which is the same job done
  from the side that can actually see the control. **Callers affected: none**
  — the only use was this package's own test.

- **`useFieldControlId` is gone.** It was the opt-in every control had to
  call to be named by a surrounding `Field`, and Base UI does that job now.
  **Callers affected: none** — read from both apps on 2026-09-07, nothing
  outside this package ever imported it. It was exported, so this is a
  breaking change on paper; a consumer with a control of its own should
  render it through `Field.Control` instead.

#### Callers

- **Ship**: `NewProjectDialog` and `PairFolderDialog` can drop their
  hand-built helper and error lines — the `flex flex-col gap-1.5` wrapper,
  the `text-caption` span and the `aria-invalid` they pass — for `helper`
  and `error` (`ADOPTION.md` S7). Nothing forces it; the old markup still
  renders.
- **Peek**: the same in `MembersDialog`, `TopicDetailsDialog` and
  `TopicProjectPanel` (`ADOPTION.md` P16), and `ComposeBox`'s send button
  can trade `signal:shadow-[shadow:var(--glow-accent)]` for
  `signal:shadow-glow-accent` (P22).
- **Both**: any `ConfirmDialog` stops closing on a backdrop press. Nothing
  to change; worth knowing before someone reports it.

## 0.9.0 — 2026-09-07

### Added

- **Two hue washes: `accent-wash` and `success-wash`.** The same colours as
  `accent-outline` and `success-outline`, at a fill's strength rather than an
  edge's: the outlines are the theme's hue at 30%, these are the same hue at
  11%. Every theme gets them by the rule the outlines already follow, so the
  signal values are `rgba(86, 200, 255, 0.11)` and `rgba(63, 222, 140, 0.11)`,
  and ship's are its own accent and success at the same 11%.

  They come from Peek, which had defined its own `--accent-wash` and
  `--success-wash` under `.signal` and tinted rows with them through arbitrary
  values. Two of Peek's four did not move: `--accent-wash-2`, a border at 22%,
  becomes the existing `accent-outline` at 30% (Katerina, 2026-09-07), and
  `--warning-wash` was used by nothing but a swatch in Peek's own theme story,
  so it is deleted rather than adopted.

  The token count the contract test pins goes from 44 to 46.

## 0.8.0 — 2026-09-07

**The first of the three releases D19 asks for**: the apps take the Base UI
migration in three steps rather than one at the end, and this is step one.
Stages 0 to 2 — the rig and the rules, D16's transparent-colour tokens, the
Design Tokens page, then `Tabs`, `Checkbox`, `Button`, `IconButton` and
`PersonTrigger` onto their Base UI parts, with the new `disabledReason`.

`0.7.0` was published by Jan from `main` while this branch was open, and is
merged into it, so everything in `0.7.0` is here too.

**Nothing renders differently**, with two ruled exceptions, both visible in
the stage sections below: D16's scrim rounding, and the unchecked checkbox,
whose tick now sits in the box at rest so the control stops moving a pixel
when it is clicked.

**What a caller must do**, in full, is `migration docs/ADOPTION.md`. In
short: bump the version, and set `isolation: isolate` on the app's root
element, which is Base UI's one layout requirement. No prop changed at any
of the three stages — Ship's 305 tests and Peek's 988 pass against this
build with no caller change — so nothing else is forced. What the release
*offers* is `disabledReason`, which replaces six hand-written wrappers in
Ship, and eleven tokens for transparent colours that an opacity modifier
could never express.

### Stage 2 — the button family (2026-09-07)

The button family moves onto Base UI's Button: `Button`, `IconButton`,
`PersonTrigger`. Nothing renders differently: every story of the three
matches the stage-1 state to the pixel in both themes, and every Peek and
Ship story on the linked package matches 0.6.0 bar the two differences D16
and D17 already explain. Ship's 305 tests and Peek's 988 pass against the
packed tarball.

#### Added

- **`disabledReason` on `Button` and `IconButton`.** "Only offer actions
  that can succeed", done once: the button is disabled, stays reachable by
  Tab, and shows the reason as a tooltip on hover (in place of an
  IconButton's own tooltip). Ship wrote that wrapper by hand six times; each
  can now be `<Button disabledReason={reason}>`. The reason shows on hover
  only until Tooltip moves onto Base UI at stage 4; the pages say so. A
  button with a reason sits inside the tooltip's `inline-flex` wrapper, as
  Ship's hand-written ones already did.

#### Changed

- **`Button`, `IconButton` and `PersonTrigger` are built on Base UI's
  Button.** Same props, same classes, `type="button"` still the default,
  every native prop and a ref still pass through. Button's two sizes are
  spelled with the `btn-default` and `btn-small` type tokens and
  PersonTrigger's row with `body-2`, the same values as the pixel sizes
  they replace. Callers: 53 Button sites and 40 IconButton sites across
  Peek and Ship, and `IdentityMenu` for PersonTrigger; nothing to change.

#### For whoever changes the package

- PersonTrigger's row is named "AD Ana Duarte" by assistive technology,
  because the face's initials are text. Seen, not changed; the Avatar port
  (stage 6) settles it.

### Stage 1 — the pilot: Tabs and Checkbox (2026-09-07)

Two components move onto Base UI parts. Nothing renders differently, with
one ruled exception: every Tabs and Checkbox story matches the stage-0
baseline to the pixel in both themes, except the unchecked Checkbox on a
line of text, which now sits where the checked one does (below); and every
Peek and Ship story rendered against the linked package matches its own
0.6.0 baseline, except where D16 already explains the difference (below).

#### Changed

- **`Tabs` is built on Base UI Tabs.** Same props, same classes. New: the
  keyboard. The selected tab is the row's one Tab stop; ← and → select the
  previous and next tab and wrap at the ends; Home and End select the first
  and last. `onChange` fires only for a person's choice. `className` now
  lands on an outer box around the row (Base UI's Root); no caller passes
  one today. The two sizes are spelled with the type tokens (`text-body-2`,
  `text-caption`) instead of pixel values. Callers: Peek `TopicTabs`; Ship
  `IssuesView`, `ProjectsView`, `ProjectView`.
- **`Checkbox` is built on Base UI Checkbox.** With `onChange` it is the
  control as Base UI renders it, a `<span role="checkbox">` with a hidden
  input beside it; Space toggles, Enter no longer does (it is the form's
  key, as on a native checkbox); its click never reaches the row. **Without
  `onChange` it is now a picture, not a control**: hidden from assistive
  technology, no focus, no role. A row that owns the toggle must say the
  state itself (`aria-pressed`, or `aria-selected` on an option). Caller:
  Peek `AddToOpenWorkDialog`, whose rows are options with `aria-selected`
  already; its `aria-label` on the inert square is now ignored.
- **The Checkbox no longer moves when it toggles.** An empty box and a box
  with the tick hung on a line of text one pixel apart, on 0.6.0 as well, so
  every click moved the square (Katerina, 2026-09-07: "it should be
  fixed"). The tick is now always in the box and hidden when unchecked. The
  unchecked square sits where the checked one always did, one pixel lower
  than before on a line of text; in a flex row, where every caller puts it,
  nothing moved.

#### For whoever changes the package

- The `nested-interactive` exception on the Checkbox "Inside a row" story
  is gone; axe passes it in both themes.
- Two things the link into the apps taught, both in `CLAUDE.md`: stop an
  app's Storybook and Vite servers before `npm ci` there, or the restore
  fails half-way on a locked file; and an app's Vitest cannot run against a
  symlinked package once the package reaches React through a dependency
  (two copies of React), so a caller test runs against `npm pack`'s tarball
  instead. Ship's Tabs test passes that way.
- Seen through the link, not caused by this stage: Ship's dialog backdrops
  differ by one colour level (D16's scrim, the rounding already explained),
  and Peek's "urgent" chips draw Peek's own `--glow-warning` (8px, 0.8)
  instead of the package's (5px, 0.4), because Peek's `index.css` defines
  three `--glow-*` variables with the names D16 chose. `PLAN.md` Finding
  12, for Katerina.

### Stage 0 — the rules and the rig (2026-09-06)

Nothing renders differently. Every package story, both themes, matches the
0.6.0 baseline to the pixel (the three skeleton stories differ by their
pulse, as they always have).

#### Added

- **`@base-ui/react` is a dependency.** Nothing is built on it yet; every
  component with a Base UI counterpart moves onto it in the stages that
  follow (D6). External to the bundle, like `clsx` and `tailwind-merge`, so
  a consumer installs one copy through npm.
- **Eleven tokens for transparent colours (D16).** `bg-wash`, the five
  `*-outline` borders, `glow-warning`, `glow-success`, `glow-accent`,
  `highlight-inset` and `scrim`, in every theme. Kbd, Chip, Toast, AppShell
  and DialogShell spell their wash, outlines, glows, highlight and backdrop
  with them instead of hand-written `rgba(...)` values and `bg-black/50`.
  The signal values are what those components drew before, and the
  screenshots agree. `cn()` now knows the preset's shadow keys as well, so
  two shadow tokens in one merged list conflict the way two sizes do.
- **The guide pages ship.** `stories/` is in `files`, so Introduction,
  Getting started, Choosing a component and Design Tokens reach
  `node_modules/@estiva-app/ui/stories/`. The 37 component pages under
  `src/` already did.

#### For whoever changes the package

- `npm run test:a11y` renders every story in Chromium, once per theme, and
  runs axe on it; a violation fails. Its first run found the IconButton
  stories without an accessible name (fixed), ChipInput's unnamed input and
  the Checkbox row anatomy (cleared by their ports), and token contrast
  below AA in both themes (a ruling, `PLAN.md` stage 0.10). Each open one is
  a single rule switched off on a single story, with the measurement beside
  it.
- `npm run lint` is the token contract: no class Tailwind does not
  generate, no Tailwind ramp or palette, no raw colour in an arbitrary
  value. Class maps are named `*Styles` / `*_STYLES` so the lint reads them;
  Banner's and Toast's were renamed. Nine Signal-only translucent values
  ported verbatim from Peek, and the scrim, are named as exceptions.
- **The Design Tokens page is rebuilt.** One row per colour and shadow
  token: swatch, name, class, live value, and which components use it, read
  from their source when the page builds. Type specimens render in their own
  token and measure themselves; they carry no "used by", because most
  components still spell their sizes in pixels and the column would be half
  true. It sits inside Storybook's `Unstyled` block: the docs
  container used to set 16px on every specimen, so the whole ramp looked
  like one size.
- `isolation: isolate` on the Storybook roots, Base UI's one layout
  requirement. The apps set theirs at adoption.

## 0.7.0 — 2026-09-07

Published by Jan from `main`, before the migration branch above merges.

### Added

- **`Reaction`.** An emoji, how many people chose it, and whether you are
  one of them: Chip's pill at Button `small`'s height, `pressed` as the
  accent's muted tint and edge, `aria-pressed` for assistive technology,
  `aria-label` required because the emoji is decorative. Both apps had
  built their own; this is the one they will adopt. It is a plain
  `<button>` for now; it moves onto Base UI's `Toggle` with the rest of the
  tier (`PLAN.md` §16, stage 6).

## 0.6.0 — 2026-09-05

### Added

- **`Kbd` — the keyboard hint, extracted.** It already existed, drawn inline
  inside `MenuItem` for its `shortcut` prop. `Tooltip` needed the same chip —
  an icon button whose only other affordance is a key has nowhere else to say
  so — and a hint rendered two ways in two files is a hint that drifts. One
  definition now, three users: `MenuItem`, `Tooltip` and `SearchInput`.
  Exported, because a shortcuts sheet is a fourth.

- **`Tooltip` and `WithTooltip` take a `shortcut`.** Drawn as the `Kbd` chip
  after the label, with the gap the pair needs. Absent, nothing changes — every
  tooltip written to date renders exactly as before.

  It renders and does not format: a modifier is called Cmd on Apple platforms
  and Ctrl everywhere else — a word either way, never a glyph — and only the
  caller knows which platform it is looking at, so the finished label is
  passed in.

- **`IconButton` takes a `tooltipShortcut`.** Forwarded to `WithTooltip`, for
  the icon-only control whose only other affordance is a key. It does nothing
  without a `tooltip`, since there is no surface to draw it on.

- **`MenuPanel` — the menu's surface without its behaviour.** `Menu` owns
  Escape, outside-click and placement, which is right for a menu opened from
  a trigger and impossible for a type-ahead popup inside a text editor: the
  editor's suggestion plugin already owns the keyboard and positions the
  popup, so a second Escape handler fights it. Peek's `@`, `/` and `[` menus
  each drew the box by hand for that reason, and the three had drifted.
  `Menu` and `MenuSub` render `MenuPanel` too, so the surface still has
  exactly one definition.

- **`MenuItem` takes a `hint`** — what the row shows at its right edge *only*
  while it is the row you are pointing at or have arrowed onto. Pass it
  unconditionally; it replaces `trailing={active ? <EnterHint/> : undefined}`.

  That pattern could not be made to work, and this is why. The row's fill was
  CSS (`transition-colors`, 150ms); a React mount is instant. Measured, the
  hint was fully drawn at 6ms on a row whose fill had not started, and on the
  way out it vanished while the row stayed lit for another 150ms — so sweeping
  a pointer down a menu left two rows lit and chips popping between them.

  `hint` is always in the DOM and switched by the *same* `:hover` / `selected`
  that drives the fill. Measured across an interrupted 50ms-per-row sweep,
  the two are now identical on every frame. It shares a grid cell with
  `trailing`/`shortcut`/`submenu`, sized to the wider of the two, so the row
  also stops reflowing when the hint appears — labels used to lose 62–105px
  and re-truncate mid-hover.

### Changed

- **`EnterHint` is the `Kbd` chip.** It drew its own thing — a bare `↩` and a
  9px word — so a picker row and a menu row named the same key two ways in
  the same menu. Its `label` prop is now `target`, and it means what it
  always described: what pressing the key gives you (`↩ Enter #topic`), drawn
  after the chip rather than replacing its word. Callers passing `label` must
  rename; there is one in Peek and none in Ship.

- **`SearchInput`'s shortcut hint is the shared `Kbd`.** It used to draw its
  own chip; the chip it drew is the one `Kbd` was modelled on, so nothing
  moves in Signal. Under any other theme the hint now picks up the same
  treatment as every other key hint instead of its own.

- **A `ship` variant in the preset, beside `signal`.** Peek's theme is a class
  and Ship's is an attribute (`[data-theme='ship']`), so a rule written for
  `.signal &` reached only one of the two apps — the keycap treatment stopped
  at Peek's border. `ship:` now exists for the same job, and `Kbd` carries
  both.

- **Every `⌘` is gone from the stories and the docs**, replaced by the word.
  The glyph was wrong on Windows, and it is not in Geist Mono — it fell back
  to a system face and sat oddly beside the letter next to it.

- **A menu row's hover fill is instant.** It faded over 150ms, which meant
  anything appearing with it had to fade too — and a chip fading in and out
  under a moving pointer reads as flicker (Katerina, 2026-09-05, watching a
  fast sweep). Both the fill and the `hint` switch in one frame now. They
  still change on exactly the same `:hover`, so they cannot come apart.

### Fixed

- **A menu that overflows no longer squashes what is inside it.** `MenuItem`
  and the horizontal `Divider` are flex children of a column that scrolls at
  its max height, and a flex child shrinks before its container does — so
  past the fold every row collapsed to its `min-h` and every hairline to
  nothing. Both take `shrink-0` now, the same fix `NavItem` took in 0.4.0.

  Measured in Peek: rows given an explicit `h-12` were rendering 40px, and
  the `/` menu's two dividers had been 0px tall since it was built — designed
  in, never once visible. Nothing changes for a menu that fits.

## 0.5.0 — 2026-09-03

### Added

- **The Menu shell owns its placement.** The two ways a menu goes wrong are
  both placement — it opens inside a stacking context or scroll container
  and something covers or clips it, or it opens near an edge and runs off
  screen — and both shipped in one day (the identity menu under a `z-20`
  panel header; a highlight submenu cut by the right edge). `Menu` now takes
  an `anchor` element (plus `align`): it portals to the body and places
  itself with the same measured geometry `Select` has used since its own
  cut-off — under the trigger, flipped above when the room below is worse,
  clamped inside the viewport, closed by resize or page scroll. It stands at
  its full height whenever the room is there; only a menu taller than the
  screen scrolls (the 288px cap is Select's own, for option lists). `position` (caller-computed coordinates) is
  still honoured but now clamped on screen (`clampBox`). The in-flow mode
  remains for stories and static surfaces only.

- **`MenuSub` — the submenu, in the shell.** Two Peek menus hand-rolled the
  same hover-timed submenu; the copy dropped the ref its edge-flip measured,
  so it measured nothing and always opened rightward, off the screen. The
  shell's version portals, measures real rects (`fitSubmenu`), flips left at
  the right edge, and slides up at the bottom one. Hover timing kept: opens
  at once, closes 150ms after the pointer leaves row and panel both.

- **`AvatarGroup` takes a `size`.** It was fixed at 24px, so a denser row —
  a reply line's authors — hand-drew its own stack instead, and drifted while
  it did (four faces where the shared rule is three, and its own ring). The
  overlap and the ring scale with the size, which reproduces both hand-drawn
  stacks exactly: 8px overlap and a 2px ring at 24, 6px and 1.5px at 18.

- **`fit.ts`** — `fitMenu` (moved from `Select`, unchanged), `clampBox`,
  `fitSubmenu`: the pure viewport geometry, one module, unit-tested, and
  exported — a surface too bespoke for the Menu chrome (a hover preview
  card, say) places itself with the same functions instead of hand-rolling
  the flip.

- **`closeOnLeave` on `Menu`** — the hover-flow menus (a card's quick-menu
  ⋯) dismiss when the pointer leaves. The 150ms grace period is shared with
  any open `MenuSub` panel through context, so crossing into a portalled
  submenu never counts as leaving — the one hover region the old inline
  submenus had for free, kept.

### Changed

- **Initials sit on the tile's centre, not above it.** Centring a flex child
  centres its *line box*, and a line box reserves room under the baseline for
  descenders — which capitals never use — so every set of initials floated
  high. It also inherited whatever line-height surrounded it, so one face sat
  differently in a members pill than in a message row. Measured over six
  letter pairs at 18/24/36px: 0.64px high on average before, 0.06px after.
  (Per-letter variation remains — a "Y" carries its mass up top — but that is
  the letterform, not the box.)

- **A stacked face is the size it says it is.** `AvatarGroup` drew its
  separating ring as a `border`, which box-sizing takes out of the inside: a
  24px avatar showed 20px of face, an 18px one only 14px. The ring is a
  shadow now, drawn outside, costing the face nothing.

- **The last two unclamped axes are clamped.** `WithTooltip` flipped and
  clamped horizontally but not vertically — a `top` tooltip near the
  viewport's top edge left the screen; it now flips and clamps both ways.
  `ChipInput`'s suggestion list hung blindly below its input; it goes
  through `fitMenu` (rows are a fixed 48px, so no second render pass) and
  flips upward when the input sits low.

- **`IdentityMenu` hangs its panel from the trigger through the portal.**
  In-flow, the panel inherited the floating top bar's `z-10` stacking
  context and anything at `z-20` painted over it. Same place on screen,
  nothing can cover it. `IdentityPanel` grew an optional `anchor` for this;
  without it the stories' in-flow rendering is unchanged.

### Fixed

- **The solid `AppShell` seals the document the way the floating one always
  has.** An absolutely positioned descendant with no positioned ancestor —
  Tailwind's `sr-only` is the everyday case — belongs to the *viewport*, so
  no scroll container on the page clips it, and the document gains its
  static position as scroll range: the whole page scrolls, navigation and
  top bar included. The floating frame's root already carried
  `relative overflow-hidden`; the solid frame's root now does too.
  `relative` claims such strays for the shell, `overflow-hidden` clips them
  at its edge — either alone seals nothing.

  Surfaced in Ship: a screen-reader-only table header sitting below the
  first screen of a long project description made the entire project page
  scrollable by exactly that distance.

## 0.4.0 — 2026-09-02

### Fixed

- **`Field`'s label now names its control** (SHA-17). It rendered a `<label>`
  with no `htmlFor` and the control as its *sibling*, so there was neither an
  explicit nor an implicit association: a screen reader announced an unlabelled
  edit box, and clicking the label focused nothing.

  It surfaced in a consumer's test — `getByLabelText(/title/i)` failing with
  *"Found a label with the text of: /title/i, however no form control was found
  associated to that label"* — and that consumer queried by role instead. The
  guard belongs here.

  `Field` generates an id with `useId` and provides it through context;
  `TextInput` and `Textarea` adopt it. `Select` was already reachable, because
  it takes an `ariaLabel` its callers pass.

### Added

- **`Field` takes `htmlFor`**, for when something outside has to name the
  control — a form library, or an `aria-describedby` elsewhere.

- **`useFieldControlId` is exported**, so a new primitive that renders a
  labelable element can join in with one line.

### Changed

- **Inside a `Field`, the Field's id wins over an `id` on the control.** Only
  one of the two places can set both halves of the association; letting the
  control win leaves the label pointing at the generated id and reproduces the
  defect above. Pass `htmlFor` to the `Field` instead. Outside a Field nothing
  changes — the control keeps its own id.

### Notes for consumers

The automatic alternative — nesting the control inside the `<label>` — labels
anything by construction and needs no cooperation from the control. It is not
used here: a control that is both nested in a label and named by its `htmlFor`
can take two activations from one click, which is a real hazard for a checkbox
and this library has one.

These are the package's first DOM tests. `environment: 'jsdom'` is set per-file
rather than globally, because setting it globally broke `tokens.test.ts`, which
reads `tokens.css` through `import.meta.url`.

## 0.3.0 — 2026-09-02

### Added

- **`EditableText` gains `displayNode`** — what to *draw* when not editing,
  for a value that is structured rather than a line of prose. A node rather
  than a string, because a heading and a bullet are elements.

  `display` stays the string and stays what decides emptiness, so a blank
  field still shows its placeholder instead of an empty element, and `value`
  is still what the editor opens with and what a commit compares against —
  **what is edited is unchanged.**

  `whitespace-pre-wrap` is dropped when it is set: structured content carries
  its own line breaks, and preserving the source's as well doubles every one.

  Added for Estiva Ship's issue description, which is rich text under SPEC
  §13. Nothing here knows that — the app renders its own body and hands the
  result in, which is the same seam `display` already had.

## 0.2.0 — 2026-09-02

The library grows from 13 primitives to the whole interface kit: 37
components, every one documented, and the application frame itself.

### Added — components

- **Inputs**: Checkbox · ChipInput + InputChip (generic multi-select with
  typeahead) · EditableText (text you click to edit) · SearchInput.
- **Overlays**: Menu + MenuItem + MenuSection + MenuRow + EnterHint (THE
  menu shell — Escape and outside-click owned by the shell) ·
  ConfirmDialog.
- **Navigation**: Tabs (counts as baseline-aligned mono numbers; a zero is
  drawn) · Breadcrumb (truncating crumbs grow tooltips; mono refs never
  shrink) · SectionHeader · IdentityMenu + IdentityPanel (the account menu,
  ready-made — sections hide when the app cannot fill them).
- **People**: Person · PersonTrigger (row and compact shapes) · AvatarGroup.
- **Feedback**: Toast + ToastProvider/useToast · Banner (four tones; only
  `error` is `role="alert"`).
- **The frame**: TopBar (`solid` in flow / `floating` over the content;
  `menu` + `logo` + `search` + `right` slots) · AppShell (two paired
  manners — solid bar + Sidebar, floating bar + Rail + the rounded content
  card; the banner draws in the content area) · Sidebar + NavItem ·
  Rail + RailItem.
- **Primitives**: Property (row and stacked layouts) · SectionLabel.

### Added — everything else

- **Docs**: every component has a hand-written page — live example first,
  when to use it, when not (with the alternative named), how, a keyboard
  table where one applies, props. Plus Getting started (wire a new app in
  six steps), Choosing a component (decision tables), and a redesigned
  Design Tokens page with live values. All product-agnostic.
- `cn()` knows the preset type ramp — token size classes survive merging
  beside a colour (the tailwind-merge trap, retired for `cn` users).
- `base.css` export: the shared scrollbar chrome.
- `--text-interactive` joins the tokens, in every theme.
- Select keeps its menu on screen (clamped, height-capped, flips upward,
  120px floor) and its own scroll no longer dismisses it.

### Changed

- Rows defend their height: NavItem, RailItem and menu rows carry
  `shrink-0`, so an overflowing column scrolls instead of compressing.
- Avatar initials come from the first two words that begin with a letter —
  a name led by symbols yields one letter, never punctuation.

### Notes for consumers

- Everything is additive; no 0.1.0 API changed shape.
- Documented themes are `signal` and `ship`. The `light`/`dark` blocks
  remain in tokens.css but are no longer part of the documented surface.

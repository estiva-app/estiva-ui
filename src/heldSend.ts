/**
 * A send that was not answered when its tab left to sign in, sent again once the tab is back (PEEKS-18).
 *
 * Pressing Send can be the moment an app finds its key locked on this browser: the signing waits, and the app takes
 * the whole tab to the sign-in card. The page unloads with the send unanswered, so it never went out. Each box that is
 * given a `sendKey` keeps each unanswered send here, in this tab's `sessionStorage`, and lets it go on its answer. The
 * app calls {@link leavingToSignIn} just before it takes the tab away. Back in the same tab, the box with that key sends
 * the words once, by itself (Miky, 22 Dec 2026). Any other way back (another tab, a closed one) finds nothing here:
 * the words wait in the box's draft.
 *
 * Only a send made before the tab left, and at most {@link HELD_FOR_MS} ago, is sent again. A send cut short by a
 * reload, which might have reached the relay, is never sent a second time, and a sign-out forgets them all
 * ({@link forgetHeldSends}). The key names the person who sent it, so another person signing in on that tab never
 * sends it.
 */
import type { JSONContent } from '@tiptap/react'

const HELD = 'estiva.ui.heldSend:'
const LEFT = 'estiva.ui.leftToSignIn'
/** A trip to the sign-in card and back takes a minute; words older than this are not sent by themselves. */
const HELD_FOR_MS = 10 * 60_000

interface Held {
  body: JSONContent
  at: number
}

function store(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.sessionStorage
  } catch {
    // Storage refused (a browser keeping no site data): nothing is kept, and nothing is sent again.
    return undefined
  }
}

/** Every name kept here that starts with `prefix`. */
function namesFrom(s: Storage, prefix: string): string[] {
  const names: string[] = []
  for (let i = 0; i < s.length; i++) {
    const name = s.key(i)
    if (name?.startsWith(prefix)) names.push(name)
  }
  return names
}

/**
 * The page is going and the app did not say it was taking the tab to sign in (a reload, a link), or it is only
 * hidden in the browser's back-forward cache: every unanswered send made since is let go, because it may already be
 * on the relay. Its words wait in the draft. A page kept in that cache keeps its sends.
 */
function letGoUnlessSigningIn(event: PageTransitionEvent): void {
  if (event.persisted) {
    window.addEventListener('pagehide', letGoUnlessSigningIn, { once: true })
    return
  }
  const s = store()
  if (!s) return
  try {
    const left = Number(s.getItem(LEFT) ?? 0)
    for (const name of namesFrom(s, HELD)) {
      const held = JSON.parse(s.getItem(name) ?? 'null') as Held | null
      if (!held || held.at > left) s.removeItem(name)
    }
  } catch {
    // Nothing kept is sent again only after a trip to sign in, and this was none.
  }
}

/** Keep `body` as one of `key`'s unanswered sends; the answer lets it go with {@link releaseSend} and the id returned. */
export function holdSend(key: string, body: JSONContent, now = Date.now()): string | undefined {
  const id = `${HELD}${key}\u0000${now}:${Math.random().toString(36).slice(2, 8)}`
  try {
    const s = store()
    if (!s) return undefined
    s.setItem(id, JSON.stringify({ body, at: now } satisfies Held))
    window.removeEventListener('pagehide', letGoUnlessSigningIn)
    window.addEventListener('pagehide', letGoUnlessSigningIn, { once: true })
    return id
  } catch {
    // Full or refused: the words still wait in the draft.
    return undefined
  }
}

/** The send was answered, either way: nothing to send again. */
export function releaseSend(id: string | undefined): void {
  if (!id) return
  try {
    store()?.removeItem(id)
  } catch {
    // Nothing kept.
  }
}

/** Call just before the app takes this tab to sign in: what was sent and not yet answered is sent again on return. */
export function leavingToSignIn(now = Date.now()): void {
  try {
    store()?.setItem(LEFT, String(now))
  } catch {
    // Nothing kept: the words wait in the draft.
  }
}

/** Call at sign-out: nothing sent before it is ever sent again, by anyone, and no words are left in the tab. */
export function forgetHeldSends(): void {
  const s = store()
  if (!s) return
  try {
    for (const name of namesFrom(s, HELD)) s.removeItem(name)
    s.removeItem(LEFT)
  } catch {
    // Nothing kept.
  }
}

/** What is kept for `key` by name: `due` to be sent again, oldest first, and `stale`, too old to be. */
function heldFor(s: Storage, key: string, now: number): { due: { name: string; held: Held }[]; stale: string[] } {
  const left = Number(s.getItem(LEFT) ?? 0)
  const due: { name: string; held: Held }[] = []
  const stale: string[] = []
  for (const name of namesFrom(s, `${HELD}${key}\u0000`)) {
    const held = JSON.parse(s.getItem(name) ?? 'null') as Held | null
    if (!held || now - held.at > HELD_FOR_MS) stale.push(name)
    else if (left >= held.at) due.push({ name, held })
  }
  return { due: due.sort((a, b) => a.held.at - b.held.at), stale }
}

/**
 * The words {@link takeHeldSends} would take now, all left where they are: for a box while it is drawn, because React
 * may throw that draw away (another part of the page still loading) and draw the box again.
 */
export function readHeldSends(key: string, now = Date.now()): JSONContent[] {
  const s = store()
  if (!s) return []
  try {
    return heldFor(s, key, now).due.map((d) => d.held.body)
  } catch {
    return []
  }
}

/**
 * The words to send again for `key`, once, oldest first: kept before the tab left to sign in, at most
 * {@link HELD_FOR_MS} ago. Only those are taken out, so a box mounted again while a send waits for its answer keeps it.
 * Call it only when they are sent at once: what is taken is kept nowhere else but the draft.
 */
export function takeHeldSends(key: string, now = Date.now()): JSONContent[] {
  const s = store()
  if (!s) return []
  try {
    const { due, stale } = heldFor(s, key, now)
    for (const name of [...stale, ...due.map((d) => d.name)]) s.removeItem(name)
    return due.map((d) => d.held.body)
  } catch {
    return []
  }
}

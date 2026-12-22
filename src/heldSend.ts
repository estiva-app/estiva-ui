/**
 * A send that was not answered when its tab left to sign in, sent again once the tab is back (PEEKS-18).
 *
 * Pressing Send can be the moment an app finds its key locked on this browser: the signing waits, and the app takes
 * the whole tab to the sign-in card. The page unloads with the send unanswered, so it never went out. Each box that is
 * given a `sendKey` keeps its unanswered send here, in this tab's `sessionStorage`, and lets it go on the answer. The
 * app calls {@link leavingToSignIn} just before it takes the tab away. Back in the same tab, the box with that key sends
 * the words once, by itself (Miky, 22 Dec 2026). Any other way back (another tab, a closed one) finds nothing here:
 * the words wait in the box's draft.
 *
 * Only a send made before the tab left is sent again. A send cut short by a reload, which might have reached the relay,
 * is never sent a second time.
 */
import type { JSONContent } from '@tiptap/react'

const HELD = 'estiva.ui.heldSend:'
const LEFT = 'estiva.ui.leftToSignIn'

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

/**
 * The page is going (a reload, a closed tab, a link) and the app did not say it was taking the tab to sign in: every
 * unanswered send made since is let go, because it may already be on the relay. Its words wait in the draft.
 */
function letGoUnlessSigningIn(): void {
  const s = store()
  if (!s) return
  try {
    const left = Number(s.getItem(LEFT) ?? 0)
    for (let i = s.length - 1; i >= 0; i--) {
      const name = s.key(i)
      if (!name?.startsWith(HELD)) continue
      const held = JSON.parse(s.getItem(name) ?? 'null') as Held | null
      if (!held || held.at > left) s.removeItem(name)
    }
  } catch {
    // Nothing kept is sent again only after a trip to sign in, and this was none.
  }
}

/** Keep `body` as `key`'s unanswered send. */
export function holdSend(key: string, body: JSONContent, now = Date.now()): void {
  try {
    store()?.setItem(HELD + key, JSON.stringify({ body, at: now } satisfies Held))
    window.addEventListener('pagehide', letGoUnlessSigningIn, { once: true })
  } catch {
    // Full or refused: the words still wait in the draft.
  }
}

/** The send was answered, either way: nothing to send again. */
export function releaseSend(key: string): void {
  try {
    store()?.removeItem(HELD + key)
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

/**
 * The words to send again for `key`, once: kept before the tab left to sign in. Taken out either way, so a second
 * mount, a reload or another box never sends them again.
 */
export function takeHeldSend(key: string): JSONContent | undefined {
  const s = store()
  if (!s) return undefined
  try {
    const raw = s.getItem(HELD + key)
    if (!raw) return undefined
    s.removeItem(HELD + key)
    const held = JSON.parse(raw) as Held
    const left = Number(s.getItem(LEFT) ?? 0)
    return left >= held.at ? held.body : undefined
  } catch {
    return undefined
  }
}

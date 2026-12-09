import { Avatar as BaseAvatar } from '@base-ui/react/avatar'
import { IconSparkles, IconUserFilled } from '@tabler/icons-react'
import { WithTooltip } from './Tooltip'
import { usePictureFor } from './AppProvider'
import { cn } from './cn'

/**
 * A person's face: their picture, or their initials on a colour that is
 * theirs, or — when there is no name to take initials from — a silhouette.
 * An agent's is a robot on lime (`bot`), unless it has a picture.
 *
 * Peek's Avatar (2026-08-28), made self-contained: Peek's version found the
 * picture itself, by name, from Peek's data (an upload in Convex, else the
 * demo portrait), and switched the initials on only under its Signal theme.
 * Neither belongs in a shared component, so this one takes the picture URL
 * from its caller and draws the initials in every theme. Peek keeps a
 * three-line wrapper that resolves the picture; Ship passes the relay's
 * `kind:0` picture straight in.
 *
 * On Base UI's `Avatar` since stage 6 of the migration (2026-09-14): Base UI
 * loads the picture and says when it has arrived or failed, and the initials
 * or the silhouette are its fallback. The hand-kept "broken" state is gone.
 *
 * Initials come from a *name*, never from a key: a component that accepted a
 * pubkey would eventually show one (Ship's ruling, 2026-08-24). An unnamed
 * person is the silhouette — `?` on a bright gradient read as an error badge
 * rather than a person (Peek, FEE-1).
 *
 * The hue is a fallback palette, not a token: it is per person, chosen
 * from the name so the same person is the same colour everywhere, and a
 * theme has no say in it. Peek's eight, verbatim.
 */
const HUES = ['#56c8ff', '#ff8f6b', '#4ade8c', '#b18cff', '#ffc94d', '#ff7eb0', '#7ea8ff', '#5fdfd6']

/** The colour a person's initials sit on, chosen from a key: the same key
 *  always gives the same hue, so a face reads as theirs in every app. The
 *  eight are a fallback palette, not tokens — see the note above `HUES`. */
export const hueFor = (key: string) => {
  let h = 0
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0
  return HUES[Math.abs(h) % HUES.length]
}

/** The tile's ground from its hue: lighter at the top left, darker at the foot. An agent's lime takes it too. */
const groundFor = (hue: string) => `linear-gradient(160deg, color-mix(in srgb, ${hue} 92%, #fff) 0%, color-mix(in srgb, ${hue} 70%, #0b0d11) 100%)`

/**
 * Peek's rule, sharpened: the first letter of the first two words — counting
 * only words that begin with a letter or digit, so "Claude (steered by
 * Katerina Kelepouri)" shows "C", never "C(" (Katerina, 2026-09-01: a name
 * carrying such symbols gets a single letter rather than one of them).
 */
export const initialsFor = (name: string) => {
  const words = name.split(/\s+/).slice(0, 2).filter((w) => /^[\p{L}\p{N}]/u.test(w))
  const initials = words.map((w) => w[0]).join('') || name.trim().charAt(0)
  return initials.toUpperCase()
}

export interface AvatarProps {
  /** The picture URL, resolved by the caller — or, when none is given, by the app's `AppProvider`. Until it arrives, and if it fails, the initials show. */
  src?: string
  /** The person's name — where the initials and the colour come from. */
  name?: string
  /** Alt text for the picture; the name when absent. Also the initials' source when there is no name. */
  alt?: string
  /** Pixels. The scale: 16 · 24 · 32 · 36 (default). */
  size?: number
  /**
   * **Say the person's name out loud**, for a face that stands on its own —
   * `PersonTrigger`'s compact shape, a stack of members.
   *
   * A face is silent by default, because almost every face in the suite sits
   * beside the name it belongs to: `Person`, a `MenuItem`'s `leading`, a row.
   * A picture that spoke there would double the name — measured 2026-09-08,
   * before this existed: a `Person` in a button announced **"AD Ana Duarte"**,
   * and with a picture **"Ana Duarte Ana Duarte"**. The initials are a drawing
   * of a name, not text, and a screen reader was reading them as text.
   */
  label?: string
  /**
   * **An agent's face**: a robot in place of the initials, for a profile that says it is an agent (NIP-24's `bot`).
   * Its picture still wins when it has one. Never worked out from the name: "steered by" is a name, not a marker.
   */
  bot?: boolean
  /**
   * **The person's agent did it** (concept/agent-as-its-person, 9 Dec): the face stays the person's — their picture,
   * their initials — and a small mark on its corner says their agent wrote or changed this. Pointing at the face names
   * the agent. `name` and `src` are the person's, never the agent's.
   */
  agent?: AgentOf
  /** Which mark the prototype draws: the sparkles (default, chosen 9 Dec), the robot, or a ring round the face. Concept only. */
  agentLook?: AgentLook
  /** What the face sits on, so the mark's ring reads as a gap. Default `surface`. */
  on?: 'surface' | 'inset' | 'elevated'
  className?: string
}

/** The agent behind a face or a name drawn as its person: its own name, and the why of the change when it has one. */
export interface AgentOf {
  /** The agent's own name, "Claude (steered by Miky)". */
  name: string
  /** Why it made the change, where the change carries one (a history line). */
  why?: string
}

export type AgentLook = 'robot' | 'sparkle' | 'ring'

/**
 * The agent mark on a face's corner: a lime disc — the colour every agent already has — with the robot on it, ringed in
 * what the face sits on so it reads as cut out of the corner. Below a 12px disc the robot cannot be read, so the disc
 * is drawn plain. The disc is half the face, never under 8px.
 */
function AgentBadge({ size, look, on }: { size: number; look: AgentLook; on: 'surface' | 'inset' | 'elevated' }) {
  const disc = Math.max(8, Math.round(size * 0.5))
  const ring = size <= 20 ? 1 : 1.5
  const offset = -Math.round(disc * 0.25)
  const glyph = Math.round(disc * 0.78)
  return (
    <span
      aria-hidden
      className="absolute flex items-center justify-center rounded-full"
      style={{
        /* eslint-disable no-restricted-syntax -- @estiva-escape: concept — a size that follows the face, the agents'
           lime (a palette, as AGENT_HUE), and a ring the colour of what the face sits on. */
        width: disc,
        height: disc,
        right: offset,
        bottom: offset,
        background: groundFor(AGENT_HUE),
        color: '#08121c',
        boxShadow: `0 0 0 ${ring}px var(--bg-${on})`,
        /* eslint-enable no-restricted-syntax */
      }}
    >
      {disc >= 10 &&
        (look === 'sparkle' ? (
          <IconSparkles size={glyph} stroke={2} />
        ) : (
          <svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="currentColor">
            <path d={ROBOT_PATH} />
          </svg>
        ))}
    </span>
  )
}

/**
 * An agent's robot: Remix Icon's `robot-2-fill`, copied as its one path rather than a second icon package, because
 * Tabler has no solid robot (Katerina, 1 November, from six drawings in four open sets).
 * Remix Icon License v1.0, Copyright (c) 2017–2026 Remix Design: use in a product is allowed; not as a logo, and
 * not resold as icons.
 */
const ROBOT_PATH =
  'M13.5 2C13.5 2.44425 13.3069 2.84339 13 3.11805V5H18C19.6569 5 21 6.34315 21 8V18C21 19.6569 19.6569 21 18 21H6C4.34315 21 3 19.6569 3 18V8C3 6.34315 4.34315 5 6 5H11V3.11805C10.6931 2.84339 10.5 2.44425 10.5 2C10.5 1.17157 11.1716 0.5 12 0.5C12.8284 0.5 13.5 1.17157 13.5 2ZM0 10H2V16H0V10ZM24 10H22V16H24V10ZM9 14.5C9.82843 14.5 10.5 13.8284 10.5 13C10.5 12.1716 9.82843 11.5 9 11.5C8.17157 11.5 7.5 12.1716 7.5 13C7.5 13.8284 8.17157 14.5 9 14.5ZM16.5 13C16.5 12.1716 15.8284 11.5 15 11.5C14.1716 11.5 13.5 12.1716 13.5 13C13.5 13.8284 14.1716 14.5 15 14.5C15.8284 14.5 16.5 13.8284 16.5 13Z'

/**
 * An agent's colour: lime, the same in every theme and on the initials' light and shade (Katerina, 1 November). No
 * person's hue is near it, so an agent never reads as a person, nor as the yellow urgent mark.
 */
const AGENT_HUE = '#d4ee4a'

/** An agent's face: the robot, larger than the silhouette (5/8 of the tile), so it still reads at 16px. */
function AgentFace({ size }: { size: number }) {
  const glyph = Math.round(size * 0.625)
  return (
    <BaseAvatar.Fallback
      render={<div />}
      className="w-full h-full flex items-center justify-center"
      style={{
        /* eslint-disable no-restricted-syntax -- @estiva-escape: one colour in every theme, on the initials' light
           and shade, and their ink: a palette, as HUES, so none of it can be a token. */
        background: groundFor(AGENT_HUE),
        color: '#08121c',
        /* eslint-enable no-restricted-syntax */
      }}
    >
      <svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d={ROBOT_PATH} />
      </svg>
    </BaseAvatar.Fallback>
  )
}

export function Avatar({ agent, agentLook = 'sparkle', on = 'surface', ...props }: AvatarProps) {
  if (!agent) return <Face {...props} />
  const size = props.size ?? 36
  // The ring look: no disc, the whole face ringed in the agents' lime, with a gap of what it sits on.
  const ringed = agentLook === 'ring'
  const gap = size <= 20 ? 1 : 1.5
  return (
    <WithTooltip inline label={agent.name} wrapperClassName="relative">
      <span
        className="relative inline-flex shrink-0 rounded-sm"
        /* eslint-disable-next-line no-restricted-syntax -- @estiva-escape: concept — the ring look's width follows the face; lime is the agents' palette */
        style={ringed ? { boxShadow: `0 0 0 ${gap}px var(--bg-${on}), 0 0 0 ${gap * 2.5}px ${AGENT_HUE}` } : undefined}
      >
        <Face {...props} label={props.label ? `${props.label}, by ${agent.name}` : undefined} />
        {!ringed && <AgentBadge size={size} look={agentLook} on={on} />}
      </span>
    </WithTooltip>
  )
}

function Face({ src, name, alt = '', size = 36, label: spoken, bot = false, className }: Omit<AvatarProps, 'agent' | 'agentLook' | 'on'>) {
  const label = name || alt
  // No picture handed in: the app's own, when it has said where pictures live (`AppProvider`).
  const pictureFor = usePictureFor()
  const picture = src ?? (label && pictureFor ? (pictureFor(label) ?? undefined) : undefined)
  return (
    <BaseAvatar.Root
      // A div, as it was drawn: Base UI's default is a span.
      render={<div />}
      /* Named or silent, never half of either: with a `label` the tile is one
         image with one name, and everything inside it is that image's pixels;
         without one it is not in the accessibility tree at all. */
      {...(spoken ? { role: 'img', 'aria-label': spoken } : { 'aria-hidden': true })}
      className={cn('rounded-sm overflow-hidden shrink-0 bg-bg-inset', className)}
      style={{ width: size, height: size }}
    >
      {picture && (
        <BaseAvatar.Image
          src={picture}
          alt=""
          /*
            `keepMounted`: the <img> is in the tile from the first render, as it
            always was, so a picture still loading leaves the tile empty rather
            than flashing initials and swapping them out, and an app's test that
            finds the <img> still finds it. The fallback is rendered after it,
            below the tile's hidden overflow, until the picture arrives (then it
            unmounts) or fails (then the picture is hidden and it moves up).
          */
          keepMounted
          className="w-full h-full object-cover data-[error]:hidden"
        />
      )}
      {bot ? (
        <AgentFace size={size} />
      ) : label ? (
        <BaseAvatar.Fallback
          render={<div />}
          /*
            `leading-none` is load-bearing (2026-09-03). Centring a flex child
            centres its LINE BOX, and a line box reserves room under the
            baseline for descenders — which capitals never use — so initials
            floated above the middle of every tile. It also inherited whatever
            line-height surrounded it, so the same face sat differently in a
            members pill and in a replies row. Measured over six letter pairs
            at 18/24/36px: mean 0.64px high before, 0.06px after.

            Per-letter variation stays (a "Y" carries its mass up top, a "ZB"
            more than an "AJ") — that is the letterform, not the box, and it
            is not something a rule here can flatten.
          */
          className="w-full h-full flex items-center justify-center font-semibold leading-none"
          style={{
            /* eslint-disable no-restricted-syntax -- @estiva-escape: the per-person palette (the note at
               the top): eight hues picked from the name, the one ink that reads on all
               of them, and a size that follows `size`. None of it can be a token. */
            // The one ink colour that reads on all eight hues, which are a
            // palette rather than tokens (see the note at the top) — so its
            // ink cannot be a token either.
            color: '#08121c',
            fontSize: Math.round(size * 0.36),
            background: groundFor(hueFor(label)),
            /* eslint-enable no-restricted-syntax */
          }}
        >
          {/*
            D27 (ruled 2026-09-08, built 2026-09-14): what is centred is the
            capitals' own box, cap height to baseline, not the line box. The
            line box's ascent and descent are rounded to whole pixels before
            it is centred, which put the baseline up to 0.73px from where
            centred capitals put it (at 24px: 14.5 against 15.23); trimmed, it
            lands within 0.06px. On screen, averaged over eight sub-pixel
            positions, the ink leaned 0.66px high at 24px, 0.44px at 28px and
            0.27px low at 22px; now every size averages within 0.07px of the
            middle. Any one face can still sit up to half a pixel off, because
            the screen rounds text to its pixel grid wherever the tile falls.
            A browser without `text-box` draws the old line box, as before.
          */}
          <span className="[text-box:trim-both_cap_alphabetic]">{initialsFor(label)}</span>
        </BaseAvatar.Fallback>
      ) : (
        <BaseAvatar.Fallback render={<div />} className="w-full h-full bg-accent-muted flex items-center justify-center text-text-muted">
          <IconUserFilled size={Math.round(size * 0.5)} />
        </BaseAvatar.Fallback>
      )}
    </BaseAvatar.Root>
  )
}

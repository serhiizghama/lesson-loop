/**
 * The whole data model, shared by the browser and — from the next change onward —
 * by the Cloudflare Durable Object. Nothing in `src/shared` may import React or
 * touch the DOM; `src/shared/purity.test.ts` enforces that.
 */

// ── Lesson content ───────────────────────────────────────────────────────────

import type { SceneId } from './scenes'

export type Audience = 'kids' | 'teens' | 'adults'

/** A face is one way of showing an item: its picture, its word, its gloss, a tag. */
export type Face = 'emoji' | 'en' | 'l1' | 'example' | `tag:${string}`

export type Item = {
  id: string
  en: string
  emoji: string
  /** First-language gloss, e.g. the Japanese word plus its romanisation. */
  l1?: { word: string; romaji?: string }
  example?: string
  /**
   * Grammar is declared, not guessed (design D5): "an hour" and "a unicorn" defeat
   * the vowel-letter rule, and English plurals are not a suffix test.
   */
  plural?: boolean
  article?: 'a' | 'an' | 'none'
  tags?: Record<string, string>
}

/**
 * How a block chooses the items it works with.
 *
 * `new` is the words the sitting is teaching, which differ between one part of a topic
 * and another — so one authored block serves every size the topic offers. It exists only
 * in a lesson file: `narrow` resolves it to the items it names, and a lesson that has
 * been built for a size carries none (design D1, D2).
 */
export type ItemRef =
  | { select: 'all' }
  | { select: 'ids'; ids: string[] }
  | { select: 'tag'; tag: string }
  | { select: 'new' }

export type SentenceLevel = {
  /** What the button says, e.g. "It is a…". */
  label: string
  /** Placeholders: {en} {article} {it} {be} {this}. */
  template: string
}

export type Bucket = { key: string; label: string; emoji: string }

/**
 * Where one item belongs on a scene: `[x, y, width, height]` as fractions of the drawing,
 * so a place survives every viewport and every screen size (design D126).
 */
export type Spot = [x: number, y: number, width: number, height: number]

/**
 * One of the two things a description asks about an item: the question as the learner
 * reads it, and the face its answer is drawn from.
 */
export type DescribeQuestion = {
  /** What is asked, e.g. "What colour is it?". */
  label: string
  /** The face the answer is read from; its distinct values across the block are the choices. */
  face: Face
}

/**
 * `only` names the parts a block belongs to; a block that declares none belongs to every
 * sitting. It is what keeps a revision exercise out of the first part and lets each part
 * keep its own model phrases (design D3, D4). Like `parts`, a narrowed lesson never
 * carries it.
 */
type BlockBase = { id: string; title: string; hint?: string; only?: string[] }

/**
 * `speak` is what a block says aloud about one item, as a template: "A {en} says
 * {tag:sound}!". Without it a block speaks the plain English word, which is right for
 * vocabulary and wrong for a themed exercise whose whole point is the tag.
 */
export type Block =
  | (BlockBase & { type: 'cards'; items: ItemRef; front: Face; back: Face[]; speak?: string })
  | (BlockBase & {
      type: 'match'
      items: ItemRef
      left: Face
      right: Face
      count?: number
      /** Spoken when a pair is completed — the teaching moment, not on every tap. */
      speak?: string
    })
  | (BlockBase & { type: 'sentence'; items: ItemRef; levels: SentenceLevel[] })
  | (BlockBase & { type: 'sort'; items: ItemRef; by: string; buckets: Bucket[] })
  | (BlockBase & { type: 'listen'; items: ItemRef; choices?: number })
  | (BlockBase & { type: 'tpr'; items: ItemRef; prompt: string })
  /**
   * The model phrases a learner hears and repeats. The one place literal text enters a
   * lesson (design D119): "Is it a square? — Yes, it is." is a fact about English, not a
   * fact about a square, so there is no item to render it from.
   */
  | (BlockBase & { type: 'phrases'; lines: string[] })
  /**
   * Something is shown and the learner taps the item it names. `ask` and `show` are what
   * make one type cover both of the teacher's guessing exercises (design D116): asking by
   * a tag and offering pictures is a riddle, asking by the picture and offering words is
   * naming what you see.
   */
  | (BlockBase & {
      type: 'quiz'
      items: ItemRef
      /** The face the prompt is drawn from. */
      ask: Face
      /** The face the choices are shown by; never the same as `ask`. */
      show: Face
      /**
       * Shows the item's picture above the prompt, for a sentence several words could
       * complete (design D173). Never with the picture as `ask` or `show`.
       */
      picture?: boolean
      count?: number
      /** Spoken when a prompt is answered; the plain English word without it. */
      speak?: string
    })
  /**
   * Two questions about one item, answered together. Exactly two, because `pick` carries
   * exactly two sides and because the exercise exists to put two facts in one breath
   * (design D115).
   */
  | (BlockBase & {
      type: 'describe'
      items: ItemRef
      questions: [DescribeQuestion, DescribeQuestion]
      /** The sentence both answers add up to, shown when the item is finished. */
      sentence: string
    })
  /**
   * A drawing the app carries, labelled by the lesson. `scene` names the artwork and
   * `spots` places each selected item on it as `[x, y, width, height]` in fractions of the
   * drawing — so the drawing decides nothing about what is asked, and two lessons can
   * label one figure with different words (design D126).
   */
  | (BlockBase & {
      type: 'hotspot'
      items: ItemRef
      scene: SceneId
      spots: Record<string, Spot>
      /** Spoken when a word is placed correctly; the plain English word without it. */
      speak?: string
    })
  /**
   * Pairs face down. The two faces are declared exactly as `match` declares them, because
   * it is the same pairing with the answer hidden — and, for the same reason as `match`,
   * `speak` belongs to the closing of a pair rather than to a card.
   */
  | (BlockBase & {
      type: 'memory'
      items: ItemRef
      left: Face
      right: Face
      count?: number
      speak?: string
    })
  /**
   * One sentence per item, offered as its own words shuffled. Declared as a template like
   * every other sentence in the format: the block says `{this} {be} my {en}.` once and the
   * engine renders it for each word of the lesson (design D131).
   */
  | (BlockBase & { type: 'scramble'; items: ItemRef; template: string })
  /**
   * Each item's own English word, offered as its letters shuffled. It declares only which
   * items it spells: the word is already written once, on the item (design D165).
   */
  | (BlockBase & { type: 'spell'; items: ItemRef })
  /**
   * A picture with a question about it, answered Yes or No, each answer with a reply of its
   * own. Without `check` the question is an opinion and both answers count; with it the
   * question names the item shown or another one, and only the true answer counts — the
   * reply is always about the item shown (design D145, D146).
   */
  | (BlockBase & {
      type: 'yesno'
      items: ItemRef
      /** Rendered for the item the question names. */
      question: string
      /** Rendered for the item shown. */
      yes: string
      /** Rendered for the item shown. */
      no: string
      check?: boolean
    })
  /**
   * One item hidden, every item offered as a tile; a wrong tile says `guess` and is crossed
   * out, the secret says `found`. Plays `rounds` rounds, a different secret each (design D147).
   */
  | (BlockBase & {
      type: 'secret'
      items: ItemRef
      rounds: number
      /** Rendered for the item guessed wrongly. */
      guess: string
      /** Rendered for the secret. */
      found: string
    })
  /**
   * One picture at a time, blurred; peek makes it clearer, reveal shows it and says
   * `speak`. Nothing is wrong: the guess is said aloud and judged by the teacher (design D151).
   */
  | (BlockBase & { type: 'reveal'; items: ItemRef; speak: string })
  /**
   * A role-play: two named roles and, per item, an ordered dialogue of templates, each
   * line said by one role. Swapping roles relabels who plays which, nothing more (design D152).
   */
  | (BlockBase & {
      type: 'dialogue'
      items: ItemRef
      roles: [string, string]
      lines: DialogueLine[]
    })
  /**
   * Talk questions in levels from easiest to hardest, as literal text — like model
   * phrases, they are about the learner, not about an item (design D153).
   */
  | (BlockBase & { type: 'talk'; levels: TalkLevel[] })
  /**
   * Two items a round; the learner picks one and the sentence is rendered for it, with
   * `{other}` naming the one not chosen (design D154).
   */
  | (BlockBase & { type: 'prefer'; items: ItemRef; sentence: string; rounds: number })
  /**
   * Rows of choices — the selected items as one of them — joined by a template naming each
   * option row as `{row:<id>}`. Its sentences are spoken by the device's voice, not
   * recorded (design D155).
   */
  | (BlockBase & { type: 'combine'; items: ItemRef; rows: CombineRow[]; template: string })
  | (BlockBase & { type: 'finish'; message: string })

/** One line of a role-play: which of the two roles says it, and what, as a template. */
export type DialogueLine = { role: 0 | 1; text: string }
export type TalkLevel = { label: string; lines: string[] }
export type CombineMood = 'good' | 'bad'
export type CombineOption = {
  text: string
  /** Two chosen options with different moods make a sentence worth questioning. */
  mood?: CombineMood
  /** The items this option belongs to; absent means every item. */
  for?: string[]
}
/** A row of options, or the one row whose choices are the block's items. */
export type CombineRow =
  | { id: string; label: string; options: CombineOption[] }
  | { items: true; label: string }

export type BlockType = Block['type']
export type BlockOf<T extends BlockType> = Extract<Block, { type: T }>

/**
 * One sitting's worth of a topic: the words it introduces, under a title and a mark of
 * its own. A part is cumulative in vocabulary and exclusive in exercises — choosing it
 * carries the words of the parts before it, and teaches only its own (design D3).
 */
export type Part = { id: string; title: string; emoji: string; items: string[] }

/**
 * A topic as it is written, and a lesson as it is played — the same type, because a
 * narrowed lesson is an ordinary one.
 *
 * `parts` is what a topic declares and the teacher chooses from. A lesson that came out
 * of `narrow` never carries it, nor a block's `only`, nor `select: 'new'`: narrowing
 * happens before anything is played, so the player, the reducer, the room and the wire
 * know nothing of parts (design D1, D2).
 */
export type Lesson = {
  id: string
  title: string
  emoji: string
  audience: Audience
  /** Language of the gloss shown beside the English, or null for none. */
  l1: 'ja' | null
  items: Item[]
  blocks: Block[]
  parts?: Part[]
}

// ── Runtime state ────────────────────────────────────────────────────────────

export type Side = 'a' | 'b'

export type CardsState = { order: string[]; flipped: string[] }
export type MatchState = {
  orderA: string[]
  orderB: string[]
  selected: { side: Side; id: string } | null
  paired: string[]
  /** Last refused pair, cleared by the next action. Both screens see the mistake. */
  wrong: { a: string; b: string } | null
}
export type SentenceState = {
  item: string | null
  level: number
  /** Highest level ever reached, so stepping back down never un-earns progress. */
  maxLevel: number
}
export type SortState = {
  order: string[]
  selected: string | null
  placed: Record<string, string>
  wrong: { item: string; bucket: string } | null
}
export type ListenState = {
  order: string[]
  /** Index into `order` of the word currently being asked. */
  index: number
  answered: string[]
  wrong: string | null
}
export type TprState = { order: string[]; index: number; started: boolean }
export type PhrasesState = {
  /** Indices, as strings, of the phrases already heard. Declared order, never shuffled. */
  played: string[]
}
export type QuizState = {
  order: string[]
  /** Index into `order` of the item being asked about. */
  index: number
  answered: string[]
  wrong: string | null
}
export type DescribeState = {
  order: string[]
  index: number
  /** Which of the two questions about the current item have been answered. */
  given: { a: boolean; b: boolean }
  /** The question last answered wrongly, cleared by the next action. */
  wrong: Side | null
}
/**
 * `order` is the bank of words still to place, shuffled; `placed` the items already on the
 * drawing. Deliberately the shape `sort` uses, because it is the same interaction with a
 * picture in place of buckets (design D127).
 */
export type HotspotState = {
  order: string[]
  selected: string | null
  placed: string[]
  /** Last refused placement, cleared by the next action. Both screens see the mistake. */
  wrong: { item: string; spot: string } | null
}
/**
 * `order` is the board, each item appearing twice as `<itemId>#a` and `<itemId>#b`, so a
 * card has a stable id and its item is recoverable by splitting. `up` holds at most two.
 */
export type MemoryState = {
  order: string[]
  up: string[]
  matched: string[]
  /** Attempts made, counted for the learner's interest and never scored (design D129). */
  tries: number
}
export type ScrambleState = {
  order: string[]
  /** Index into `order` of the item whose sentence is being built. */
  index: number
  /**
   * How many words of that sentence are down. A count rather than a list because the
   * sentence is only ever built in order, so the words placed are always its first `n`.
   */
  placed: number
  /** The word last refused, cleared by the next action. Both screens see the mistake. */
  wrong: string | null
}
export type SpellState = {
  order: string[]
  /** Index into `order` of the item whose word is being spelled. */
  index: number
  /**
   * How many letters of that word are down. A count rather than a list because a word is
   * only ever spelled in order, so the letters placed are always its first `n`.
   */
  placed: number
  /** The letter last refused, cleared by the next action. Both screens see the mistake. */
  wrong: string | null
}
/**
 * `asked[i]` is the item the question at position `i` names — `order[i]` itself in an
 * opinion, either it or another item in a check. Decided in `init`, because `reduce` has
 * no seed and both screens must ask the same question (design D145).
 */
export type YesNoState = {
  order: string[]
  asked: string[]
  index: number
  /** The answer given to the item on screen, or null while it waits for one. */
  answer: 'yes' | 'no' | null
  /** The answer last refused, cleared by the next action. Both screens see the mistake. */
  wrong: 'yes' | 'no' | null
}
/**
 * Round `r` hides `order[r]`. The tiles are never laid out in this order — that would put
 * the first secret first on the student's screen (design D147).
 */
export type SecretState = {
  order: string[]
  round: number
  /** Items guessed wrongly this round. */
  tried: string[]
  /** Whether this round's secret has been revealed. */
  found: boolean
}
export type RevealState = {
  order: string[]
  index: number
  /** 0 blurred, 1 peeked, 2 revealed. */
  stage: 0 | 1 | 2
}
export type DialogueState = {
  order: string[]
  index: number
  /** How many of the current item's lines are shown. */
  shown: number
  /** Whether the student plays the first role rather than the teacher. */
  swapped: boolean
}
/**
 * Each level's questions in an order fixed at `init`, and how far each has been asked;
 * `reduce` has no seed to shuffle with (design D153).
 */
export type TalkState = {
  orders: number[][]
  cursors: number[]
  level: number
  /** The question on screen as `<level>:<index>`, or null before the first. */
  current: string | null
  /** Whether a question of the last level has been asked. */
  top: boolean
}
export type PreferState = {
  pairs: Array<[string, string]>
  index: number
  chosen: string | null
}
export type CombineState = {
  item: string | null
  /** Option index chosen in each option row, by row id. */
  picks: Record<string, number>
  /** Items a whole sentence has been heard for. */
  heard: string[]
}
export type FinishState = { seen: boolean }

export type BlockStateMap = {
  cards: CardsState
  match: MatchState
  sentence: SentenceState
  sort: SortState
  listen: ListenState
  tpr: TprState
  phrases: PhrasesState
  quiz: QuizState
  describe: DescribeState
  hotspot: HotspotState
  memory: MemoryState
  scramble: ScrambleState
  spell: SpellState
  yesno: YesNoState
  secret: SecretState
  reveal: RevealState
  dialogue: DialogueState
  talk: TalkState
  prefer: PreferState
  combine: CombineState
  finish: FinishState
}

export type BlockState = BlockStateMap[BlockType]

export type LessonState = {
  /** Increments on every applied action; unchanged when an action is refused. */
  v: number
  lessonId: string
  slide: number
  /** Drawn once at creation — the only impure moment in the model (design D3). */
  seed: number
  /** Only blocks the learner has actually reached (design D2). */
  blocks: Record<string, BlockState>
  /** Per-block reset generation, feeding the shuffle so a reset re-orders. */
  resets: Record<string, number>
}

// ── Actions ──────────────────────────────────────────────────────────────────

export type Action =
  | { t: 'nav'; slide: number }
  | { t: 'reset'; block: string }
  /**
   * cards: flip · listen: answer · tpr: advance past `target` · sentence: choose item ·
   * phrases: play the phrase at index `target` · quiz: answer with item `target` ·
   * memory: turn up card `target` · scramble, spell: advance past the item `target`
   */
  | { t: 'tap'; block: string; target: string }
  /**
   * match: side a/b of the pair · sort: 'a' an item, 'b' a bucket key ·
   * describe: 'a' the first question, 'b' the second, `target` the value chosen ·
   * hotspot: 'a' a word from the bank, 'b' a place on the drawing ·
   * scramble: 'a' the word `target`, which must be the next one in the sentence ·
   * spell: 'a' the letter `target`, which must be the next one in the word
   */
  | { t: 'pick'; block: string; side: Side; target: string }
  | { t: 'level'; block: string; level: number }

// ── Participants ─────────────────────────────────────────────────────────────

/**
 * Which half of the lesson a participant is holding. The room decides this, never the
 * client (design D12).
 *
 * It lives here rather than in `protocol.ts` because a stroke carries the role that made
 * it, and the data model may not import the wire format. `protocol.ts` re-exports it, so
 * every existing import of `Role` from there still resolves.
 */
export type Role = 'teacher' | 'student'

// ── Ink ──────────────────────────────────────────────────────────────────────

/**
 * The board's coordinate grid: a point is a pair of integers in `[0, INK_GRID)`, being a
 * fraction of the exercise stage quantised to 12 bits (design D105).
 *
 * Integers rather than fractions because the stage is at most about a thousand pixels
 * across, so a twelfth of a pixel is already finer than anything an eye or a mouse can
 * resolve — and because integers delta-encode to one or two digits where floats do not.
 * The stage is laid out to a fixed reference width and scaled (design D103), so the same
 * pair names the same content on both screens.
 */
export const INK_GRID = 4096

export type Point = { x: number; y: number }

/**
 * One continuous mark, from the pen going down to it coming up. The smallest thing the
 * board holds: strokes are added, removed and undone whole, never split or trimmed
 * (spec `shared-drawing`).
 */
export type Stroke = {
  id: string
  /** Who drew it. Decides its colour, and what undo and a student's clear may touch. */
  by: Role
  colour: string
  width: number
  points: Point[]
  /**
   * False while the stroke is still being drawn and arriving in parts (design D106). An
   * unfinished stroke is shown and relayed but never persisted, and is dropped if the
   * participant drawing it disconnects.
   */
  done: boolean
}

/**
 * The marks of a lesson, keyed by block id — so a mark belongs to the exercise it was
 * made on, a reset does not disturb it, and changing the room's lesson discards it with
 * the rest of that lesson (design D109).
 *
 * Deliberately not part of `LessonState`: ink never passes through the reducer and never
 * enlarges the state snapshot broadcast on every tap (design D101).
 */
export type Board = Record<string, Stroke[]>

/** What can be done to a board. Each names the block it applies to; nothing is global. */
export type InkOp =
  /**
   * Adds `stroke`, or appends its points to the stroke already carrying that id — which
   * is how a long stroke arrives in ordered parts (design D106).
   */
  | { t: 'ink'; block: string; stroke: Stroke }
  | { t: 'ink-erase'; block: string; ids: string[] }
  | { t: 'ink-undo'; block: string }
  | { t: 'ink-clear'; block: string }

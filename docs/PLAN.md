# LessonLoop — MVP Plan

Status: **v2** · 2026-09-04 · revised after the lesson engine shipped and the room was
designed

The product context below still holds; the technical sketches written before any code
existed do not, and are superseded rather than kept in parallel. The authorities now are:
`README.md` for how a lesson is written, and `openspec/specs/` for the contracts the
shipped code satisfies — including `synced-rooms` and `teacher-view`, which the archived
`add-synced-rooms` change produced. The reasoning behind a decision lives in that change's
`design.md`, under `openspec/changes/archive/`.

---

## 1. What this is

A web app for **one-on-one online English lessons** where the teacher and the student
look at **one synchronised page** of interactive exercises. The teacher opens a lesson,
invites the student from inside it, and sends the link she is given — from then on both
tap the same screen and each sees what the other does. Opening a lesson does not create a
room; asking for one does (D-13).

**Client:** an English teacher based in the Philippines. Her students are, judging by the
source material, **Japanese children** (her cards carry `jp` + `romaji`), but the tool
must work for adults too.

**What it replaces:** a PDF worksheet plus a shared Zoom screen, where the student is a
passive viewer who cannot touch anything.

### The core bet

The teacher's link and the student's link are **different**, so the two screens are not
required to be identical. The teacher gets answer keys, target phrases, notes and lesson
controls on the same screen; the student sees only the exercise. Neither screen sharing
nor a PDF can do this — and it is the reason to build our own instead of using Wordwall
or Baamboozle.

---

## 2. MVP principles

1. **No sign-up.** No accounts, no email, no passwords. Open it and work.
2. **No database.** No schema, no accounts, nothing identifying a person at rest. Room
   state lives in the room's own Durable Object storage and is discarded by an alarm — see
   D-15, which revised this once it turned out that holding it purely in memory costs a
   whole lesson the moment the teacher reloads her tab.
3. **Lessons are data, not code.** A new lesson is a JSON file in the repo.
4. **Solo mode is mandatory.** If the socket never opens or drops, the app keeps working
   — just unsynced. The teacher must never hit a blank screen mid-lesson, and no exercise
   ever stops working for want of a connection. Qualified by D-21: because the teacher
   paces a shared lesson, an unsynced student holds the exercise they are on rather than
   walking through the rest alone. A lesson opened from the home screen is unqualified —
   it plays start to finish with no network at all.
5. **Tap, not drag.** Works with mouse, finger and stylus alike; syncs as "id X is
   selected" rather than as a stream of coordinates.
6. **Zero cost.** The Cloudflare free tier covers both the static site and the sockets.

Explicitly **out** of the MVP: accounts, a lesson editor, lesson history, payments, and
video calling (audio/video stay in Zoom or Skype — we are the second window next to it).

---

## 3. What we start from

`docs/reference/body_parts_lesson.html` and `docs/reference/animals_lesson.html` are the
teacher's originals (single-file, vanilla JS, no images — emoji only, speech through
`speechSynthesis`, no outbound requests). They are kept locally and are not committed.

The review showed: **this is one engine and two sets of data.**

| Section | body_parts | animals | Generalises to |
|---|---|---|---|
| Flip cards, EN + JP + TTS | ✅ | ✅ | `cards` |
| Picture ↔ word matching (tap-tap) | ✅ | ✅ | `match` |
| Sentence builder, 3 levels | ✅ | ✅ | `sentence` |
| Label the body diagram | ✅ | — | `hotspot` (v0.2) |
| Animal sounds (teach) | — | ✅ | `cards` over tag `sound` |
| Animal sounds (match) | — | ✅ | `match` over tag `sound` |
| Where do they live (3 buckets) | — | ✅ | `sort` over tag `habitat` |
| Simon says / Move like me | ✅ | ✅ | `tpr` |
| Progress bar + stars | ✅ | ✅ | app shell |

The key generalisation: the themed sections (`habitat`, `sound`, `move`) are not separate
exercise types — they are **the same exercise type applied to different vocabulary tags**.
That is exactly what turns two pages into an engine.

---

## 4. Lesson format

The format shipped in `add-lesson-engine`. It is documented where a lesson author will
look for it — `README.md` — and contracted in `openspec/specs/lesson-format`. The type
sketch that stood here was written before the first lesson existed and had drifted from
what was built; it is dropped rather than maintained as a second, wrong copy.

Two things the sketch did not anticipate and the shipped format has:

- **Grammar is declared, not guessed.** `plural` and `article` live on the item, because
  "an hour" and "a unicorn" defeat any rule read off the spelling.
- **A block declares what it says aloud**, as a template: `{article} {en} says {tag:sound}!`
  So a themed exercise is heard as its theme rather than as the plain English word, and
  still without a line of theme-specific code.

The format was validated against real material: **both of her lessons must be expressible
in this schema without a single line of lesson-specific code**. The labelled body diagram
was the last exception and is one no longer: `hotspot` expresses it, with the one narrow
cost recorded as D-40 — the drawing itself is the app's, and a lesson that needs a new one
needs a deploy. If a lesson cannot be expressed, the schema gets fixed — we do not write
exceptions.

---

## 5. Block types

**v0.1 — six types, exactly enough to cover her two lessons plus one new idea:**

| Type | Mechanic | Synchronised state |
|---|---|---|
| `cards` | tap a card → flip + speak | `{ flipped: string[] }` |
| `match` | tap left → tap right → pair or reject | `{ selected, paired: string[], wrong }` |
| `sentence` | pick a word → pick a level → speak | `{ item, level }` |
| `sort` | tap an item → tap a bucket | `{ selected, placed: Record<id, bucket> }` |
| `listen` | a voice says a word → tap the right picture | `{ target, answered, wrong }` |
| `tpr` | "Touch your nose!" / "Hop like a rabbit!", taking turns | `{ index, started }` |

`listen` is new relative to her material and the cheapest gain in value: it trains
listening rather than recognition, and it keeps a child on their toes.

**v0.2 — three more, added for her Shapes material:**

| Type | Mechanic | Synchronised state |
|---|---|---|
| `phrases` | tap 🔊 on a model sentence → hear it, say it | `{ played: string[] }` |
| `quiz` | something is shown → tap the item it names | `{ index, answered, wrong }` |
| `describe` | one item, two questions → both answered, one sentence | `{ index, given: {a,b}, wrong }` |

`quiz` takes the backlog's name and drops the timer that entry imagined: a race punishes
the child who is thinking, which the engine has promised not to do. `ask` and `show` are
what let one type be both of her guessing exercises — a riddle asked by a tag with pictures
to choose from, and the same thing reversed, a picture to name.

**v0.2 — three more, for the body diagram and for what nothing else asked:**

| Type | Mechanic | Synchronised state |
|---|---|---|
| `hotspot` | tap a word → tap the place on a drawing it names | `{ order, selected, placed, wrong }` |
| `memory` | cards face down → turn two up → pair or turn back | `{ order, up, matched, tries }` |
| `scramble` | a sentence's words, shuffled → tap them in order | `{ order, index, placed, wrong }` |

`hotspot` finally expresses her labelled body diagram, and is the one block type that needs
the app to carry something — the drawing (D-40). `memory` is the first exercise whose answer
is not on the screen when it is asked for, and `scramble` the first that asks a child to
build English rather than choose it.

**`memory` arrives without the turns the backlog imagined.** That entry read "pairs,
alternating turns, teacher-vs-student score"; the exercise ships cooperative, counting tries
and scoring nobody, because an action does not carry who sent it and a turn the app draws
but cannot enforce is undone by a reload (D-41).

**Backlog (v0.2+):** a missing-letter variant of `spell`, `reading` (a
passage with line-by-line highlighting, "my turn / your turn", plus comprehension
questions), `gapfill` (grammar for adults), `wheel` (a wheel of conversation topics),
`bingo`.

---

## 6. Synchronisation

### Shape

```
Teacher: /t/AB12#<teacher key>      Student: /r/AB12
                    \                  /
                     WebSocket → Durable Object "room:AB12"
                     (state in the room's own storage, dropped by an alarm)
```

The teacher's view is granted by the key, not by the route (D-16): `/r/AB12` → `/t/AB12` is
a guess a curious ten-year-old makes, and a room is not bound to the lesson it started with
(D-11), so one link covers a whole session.

### Room state

The room holds the lesson it is currently on, the `LessonState` the engine already
defines — which carries its own version, seed, slide index and per-block state — the lock,
and the participant roster. It is written to the room's Durable Object storage on every
change, so a reloaded tab rejoins the lesson instead of restarting it (D-15).

It also holds the **board**: the marks drawn on the lesson, keyed by block id, beside the
state rather than inside it. Ink never passes through the reducer, never advances the
state's version, and never enlarges the snapshot broadcast on every tap (D-32).

### Protocol

Client → room:
- `{ t:'hello', room, key? }` — a key, where present, claims the teacher's role
- `{ t:'action', action }` — any tap, navigation and resetting an exercise included, since
  those are already actions in the shared reducer. Taps inside the exercise are accepted
  from either participant; `nav` and `reset` only from the teacher (D-21)
- `{ t:'switch-lesson', lesson }` — teacher only. The lesson travels whole rather than by
  id: the room has no lesson catalogue, so `lessons/` stays content the client bundles and
  a new lesson never needs the Worker redeployed (D-20)
- `{ t:'lock', value }` — teacher only
- `{ t:'mute', value }` — teacher only. Whether the app may speak unasked, on both
  screens at once: the teacher is the voice of a live lesson and a synthesised one
  repeating her on two devices talks over her (D-27)
- `{ t:'pen', value }` — teacher only. Whether the student may draw. The third switch of
  the same family and independent of the other two: an exercise can be held while the child
  is still invited to circle her answer (D-33)
- `{ t:'ink', op }` — a mark or its removal: adding a stroke (or appending to one still
  being drawn), erasing by id, undoing one's own last, clearing. A stroke's points travel
  delta-encoded as integers on a 4096-unit grid, being fractions of the exercise stage
  (D-32)

Room → client:
- `{ t:'state', state, locked, muted, pen, role }` — the whole state, on join and after
  every applied action
- `{ t:'refused', reason }` — the action did not apply: a locked student, a stale tap, or a
  mark from a student whose pen the teacher is holding
- `{ t:'peers', peers }` — who is in the room
- `{ t:'error', code }` — no such room, room expired, room full
- `{ t:'ink', op, by }` — an applied mark, relayed to the **other** participants only: the
  one who sent it applied it already, and ink is never a state broadcast (D-32)
- `{ t:'board', board }` — the whole board, on join and to settle a refused mark

### Decision: one reducer, two execution sites

`applyAction(state, action) → state` lives in shared code and runs **both on the client
(optimistically, so a tap responds instantly) and inside the Durable Object
(authoritatively)**. The room broadcasts its whole state after every applied action and a
client adopts any snapshot at least as new as its own. There is no patch message (D-14): a
lesson's state is kilobytes at human tap frequency, and the divergence bugs a patch protocol
buys back are exactly the kind a child finds mid-lesson. Conflicts are resolved by
arrival order at the server; for "two people tapped at once" that is enough, and no CRDT
is needed.

### Rooms

- Created by `POST /api/rooms`, carrying the lesson and the `LessonState` the teacher
  already has open, so the invitation keeps whatever progress has been made (D-13).
- Code: 4 characters from an alphabet without `0/O/1/I/5/S`; the DO is addressed via
  `idFromName(code)`, and a code already in play is refused and retried. Creating a room also mints a random teacher key, carried in the link
  fragment so it stays out of request lines, server logs and `Referer` headers.
- Lifetime: a DO `alarm()` drops the state after 3 hours of inactivity.
- Cap of 4 participants (room to grow into small groups later).
- Privacy: anyone holding the link can join. Acceptable — codes are short-lived, no
  personal data is involved, and the teacher sees the participant count and can recreate
  the room.

### Resilience

Reconnect with exponential backoff; after three failures a banner reads "working without
sync" and the app carries on locally. A student who joins mid-lesson receives a snapshot
and immediately sees the correct screen.

---

## 7. Screens and UI

- **Home** — a grid of topic tiles (emoji). A topic that declares parts expands in place
  to the sizes it can be taught in — each part, and the whole of it — and tapping one opens
  that lesson; a topic with no parts opens directly (D-43, D-47). Either way the lesson runs
  locally, with no network at all. A room is created only when the teacher asks to invite a
  student, from inside the lesson, carrying whatever progress has already been made (D-13).
- **Lesson, student view** — the exercise, large tap targets, and where in the lesson
  they are: `3 / 9` and the progress bar. No ← / →, no "Reset": the teacher paces the
  lesson (D-21).
- **Lesson, teacher view** — the same plus the panel: ← / →, "Reset this exercise",
  "Change lesson", "Lock student input", a "student connected" indicator and the answer
  key for the current block. Pacing is hers alone, and the room refuses it from a student
  rather than merely hiding the buttons.

Responsiveness: the student is most likely on a tablet or in a window next to a video
call, so the layout is designed from the narrow window up (roughly 380–900 px wide)
rather than from the desktop down.

Audio: `speechSynthesis`, `lang='en-US'`, `rate≈0.85` — same as in her originals.

---

## 8. Stack and deployment

- **Frontend:** Vite + React + TypeScript, hand-written CSS (the look needs to be playful;
  a UI kit gets in the way). React is chosen because "state → render" is literally what a
  synchronised room is.
- **Server:** a single Cloudflare Worker serving the static assets (assets binding) plus a
  Durable Object. One domain, no CORS, one `npx wrangler deploy` — and in practice not even
  that, since pushing to `main` publishes once the checks pass (D-24).
- **Cost:** the Workers free tier plus Durable Objects on the free plan.
  ⚠️ Verify the current limits at deploy time rather than trusting this document.

```
lesson-loop/
├─ src/
│  ├─ blocks/        # one React view per exercise type
│  ├─ scenes/        # the drawings a `hotspot` lesson labels, as inline SVG
│  ├─ shared/        # types, validation, reducer, block logic, room core, protocol
│  ├─ speech/        # recorded clips, falling back to speechSynthesis
│  ├─ sound/         # the chime and the closing notes, synthesised with Web Audio
│  ├─ net/           # socket client, reconnect, solo fallback
│  └─ ui/            # shell, lesson player, teacher panel, routing
├─ public/           # the app's mark and its web manifest, copied verbatim into dist/
├─ lessons/          # animals.json, shapes.json, body-parts.json, ... — one file a topic
├─ worker/           # index.ts + Room (Durable Object) — thin adapters over src/shared
├─ openspec/         # the specs, and the changes that produced them
├─ docs/
└─ wrangler.jsonc
```

The separate `engine/` never happened: block rendering lives in `src/blocks/` and the logic
behind it in `src/shared/blocks/`. The Worker does now serve the static assets, so the
deployed app is one Worker and one origin; development still runs two processes, with Vite
proxying the socket to `wrangler dev`, because Vite is what gives the client hot reload.

Two settings in `wrangler.jsonc` carry the deployed routing: unknown paths fall back to the
app, so a student's link works when it is opened cold, and `run_worker_first` lists the
paths the room must answer before that fallback sees them. A route in one list and not the
other is a deployment where every page loads and no room can be opened, which is why a test
holds the two together.

One consequence worth stating plainly: the Worker still keeps no catalogue of lessons
(D-20), but `lessons/` is bundled into the client and the client is deployed — so a new
lesson reaches the teacher on the next deploy, not the moment the file is saved. Adding a
lesson still needs no code and no server change.

---

## 9. Roadmap

**v0.1 — what she will actually try in a lesson**
The engine, its first six block types, both of her lessons as JSON, rooms and links, the teacher
panel, deployed to `*.workers.dev`. Acceptance: run a real lesson with two people and
collect feedback.

Where it stands on 2026-09-04: `add-lesson-engine` is implemented and archived — the engine,
those six block types and both of her lessons play end to end in one browser, offline.
`add-synced-rooms` is implemented and archived: two browsers hold one lesson together, with
the teacher panel, the answer keys and the lock. `add-app-icon` is implemented and archived.
`add-cloudflare-deploy` publishes the app: one Worker serves the client and the room on a
`workers.dev` subdomain (D-23), pushed from CI (D-24), with room creation bounded (D-25).

That leaves v0.1's acceptance, which is not a passing suite: run a real lesson with two
people and collect feedback. The questions in §11 wait on it.

**v0.2** — `hotspot`, `memory`, `scramble`; four to six new lessons; sounds and
correct-answer animations; tablet polish; pre-generated mp3 instead of TTS.

Of that list, `fix-silent-speech` delivered the pre-generated recordings, and
`add-star-trail` delivers **sounds and correct-answer animations**: the header's percentage
becomes one star per exercise; completing the one on screen earns its star with a flying
star, a synthesised chime and a confetti burst, on both screens at once and without a word
said; the control that moves the lesson on draws attention while the exercise is finished;
and the closing screen shows the stars actually earned, arriving one per note, instead of a
painted five. Everything it makes audible obeys the teacher's sound switch (D-27).

`add-shapes-and-shorter-lessons` delivers **the new lessons** and three of the block types.
The teacher sent back two of her own HTML lessons, and read together they said two
different things. The first was our Animals lesson cut in half — the same ten animals and
the same seven exercises, five words to a lesson — which is a finding about teaching and
not about software: **a lesson is five words** (D-36). Animals became `animals-1` and
`animals-2` — later merged back into one topic with two declared parts, when the *number*
turned out to be hers to choose rather than ours to file (D-43). The second was a new topic, Shapes, most of whose exercises the engine could
not play: `phrases`, `quiz` and `describe` are what it needed, and the eight shapes are
drawn as exact SVG rather than borrowed from an emoji font that has no oval (D-38). Two of
her exercises are deliberately absent (D-39).

`add-hotspot-memory-scramble` delivers **the last three block types**: Body Parts gains
*Label the Body* and *Build It*, Animals part two gains *Memory*, and `lesson-format` loses
the body-diagram exception it had carried since v0.1. The drawing is the app's, as two
panels rather than her single figure, because nine parts on one figure cannot be spaced far
enough apart for a child's finger once the stage is scaled down (D-40).

`add-lesson-size-choice` **gives the choice of how long a sitting is back to the teacher**,
and with it retires the re-cutting that was the rest of v0.2. A topic is one file that
declares its parts and she picks the size when she opens it (D-43); the four topics that
were waiting to be cut gained parts instead, at no cost in pictures or recordings. The
`-1`/`-2` files are gone: `animals-1` + `animals-2` are `animals.json`, `shapes-1` +
`shapes-2` are `shapes.json`, and the migration is pinned by a test that narrows the merged
topic back to each file it replaced (D-44, D-46).

v0.2 closes here. Tablet polish, the last item on its list, is deferred rather
than delivered: what a tablet browser does today is not broken, and what would be
polished is still a guess about a device nobody has confirmed is in use (D-49).

**Between v0.2 and v0.3 — `add-teacher-guide`.** Not on either list, and not a feature:
the app now explains itself to the person teaching with it. `/guide` is eleven sections,
about 1200 words and eight screenshots of the real app, written for the teacher and never
mentioning how it is built. It is offered in her panel inside a room and nowhere else, and
opens in a second tab so reading it never takes a live lesson off her screen (D-50). The
part that matters after today is that the exercise table is checked against the block
registry: a thirteenth block type cannot reach `main` without a line describing it.

**Her sentence lessons, phase 1 — `add-fruit-drinks-family-places`.** The teacher sent six
more pages (lessons 2, 2A, 2B, 7, 18 and 21), and they are one template filled four times:
a single sentence frame — *I like …*, *Do you like …?*, *This is my …*, *Let's go …* — with
the words slotted in. 2A and 2B are lesson 2 cut in half by her own hand, which is exactly
what parts express. Phase 1 is everything the format could already carry, as four topics
and no code: Fruit Talk (her two halves as parts), Drink Talk, My Family (split 4 + 2, D-53)
and Let's Go!. The frames' awkward words are carried by tags, not grammar (*Let's go home*
has no "to" because the word says so). Her dialogues — ask and answer, the role-plays, this
or that, talk time — are carried as model phrases, their language without their mechanic
(D-51), and eight of her exercises are absent by name (D-52). The pictures are Fluent Emoji
rather than generated drawings (D-54).

**Phase 2a — `add-yesno-and-secret`.** Two block types and one word of syntax. `yesno`
(named `ask` in the list below until it was built — `ask` is already a field of `quiz`) is a
picture with a question, answered Yes or No with a full reply; as a *check* it sometimes
asks about the wrong person on purpose, so the child has to look before agreeing. It
replaces the phrases stand-ins for Ask & Answer, Is this your…? and Do you want to go…?.
`secret` is Guess My Secret, two rounds, in Drink Talk, My Family and Let's Go. And
`only: ["all"]` puts a block in the whole topic only, so Fruit Talk's second part is again
exactly her 2B. Decisions D-55…D-57.

**Phases 2b and 2c — `add-conversation-blocks`.** Her conversation games, five block
types at once:
- `reveal` (Guess & Say, a blurred picture);
- `dialogue` (the role-plays, with roles that swap);
- `talk` (Talk Time, climbing three levels);
- `prefer` (This or That, with a new `{other}` placeholder);
- `combine` (Say More: rows of chips joined into a sentence that asks "Does that make
  sense?" when its parts disagree).

They replace the last phrases stand-ins in the four topics. With this, every exercise of
her six pages plays, except the five absent by name (D-52): the picture hunt, the
three-times speaking meter, the wheel, the silly voices, and the survey / family album.
Decisions D-58…D-61.

**Her object words — `add-clothes-home-school-weather`.** The teacher sent four more pages,
Clothes, At Home, School and Weather, and they are one template filled four times: ten words
in two halves of five, with a Review tab that is exactly the whole topic. As four topics and
no code:
- Look and learn, Listen and pick, Match it and Build the sentence play on the blocks that
  already exist;
- her Japanese sentences are a second round of cards just before the sentence is built
  (D-64);
- Say it! is one fixed prompt per word rather than a random draw (D-63).

Thirty-nine pictures are Fluent Emoji and the fridge is our own, since a picture may correct
her page when it teaches the wrong thing (D-65). **`spell` is next**: Spell it is on all four
pages and is the one exercise here that is absent by name (D-62), and these four topics are
its first users.

**Spell it — `add-spell-block`.** A block type of its own: a picture, a Listen control, one
place per letter, and the word's letters shuffled, tapped in order. A wrong letter is refused
where it stands rather than checked at the end, which is the one thing here that differs from
her page (D-66). Clothes, At Home, School and Weather each gain it after Match It, and no other
topic does yet (D-67). With this, every exercise of her four pages plays. No new picture or
recording was needed: the words were already there.

**Her twelve-word pages — `add-pictured-quiz` and `add-ten-inbox-topics`.** The teacher sent ten
more pages, one template filled ten times: twelve words in two halves of six. Nine are new
topics: Greetings, Feelings, Action Words, Daily Routines, Toys, Transportation, Opposites,
Prepositions and Hobbies. The tenth, School Objects, repeats eight words of School, so its four
new ones are School's third part (D-69). Everything on her pages plays on existing blocks except
the typed answer (D-70). The one addition to the engine is a picture beside a quiz's prompt,
because *I can ____ fast* has more than one right answer without it. Each new topic also has one
themed exercise of ours (D-71). Decisions D-68…D-73.

**Phase 2 — the mechanics her dialogues need**, not yet planned, ranked by how many of her
lessons each serves against its cost: `ask` (a yes/no question with an optional right
answer — four lessons), `secret` (Guess My Secret — three), `reveal` (the blurred guess —
all six, small), `combine` (her free sentence combiner — four, and the hardest, because
its combinations cannot all be recorded), `dialogue` (a role-play with swappable roles —
all six), and `only: ["whole"]` (a block for the whole topic only, so a part stops
carrying exercises her half did not have). Each replaces the phrases block standing in for
it.

**v0.3** — a teacher account and a lesson editor. This is where a real backend, auth and
storage appear. Deliberately kept out of the MVP.

---

## 10. Risks

| Risk | Mitigation |
|---|---|
| `speechSynthesis`: voices differ across devices, iOS requires a user gesture and mutes speech when the tab loses focus | prime it on the first tap; move to pre-recorded mp3 in v0.2 |
| Emoji render differently on Windows and iOS, and some read poorly to children | replace the critical ones with an own SVG set in v0.2 |
| Weak connection on the student's side | optimistic rendering plus solo mode; there are no heavy assets at all |
| The free tier changes | the cost of moving is low — the DO relay is about 80 lines and ports anywhere |
| **Room creation is unbounded in production.** `POST /api/rooms` needs no account and makes a Durable Object per request; the platform rate limiter is bound and consulted but never refuses on this account — verified even at two requests per ten seconds (2026-09-04) | the Worker's own check is correct and unit-tested, and fails open by design (D-25). Open until either the limiter is made to work or the fallback is taken: a counter in a Durable Object. The address is not published anywhere and has one user |

---

## 11. Questions for the teacher (before v0.2)

1. Age and level of the students, and lesson length — how many blocks actually fit?
2. What device does the student join from: tablet, phone, laptop?
3. Does she need to teach from a phone, or is it always a desktop?
4. Does Japanese on the student's screen help or get in the way? Is a toggle needed?
5. The next ten topics, in priority order.
6. Adult students — what do they want: speaking practice, grammar, reading?

---

## 12. Decisions taken

`D-n` numbers the product decisions in this document. A change's `design.md` numbers its own
technical decisions `Dn`, without the hyphen; the two sequences are separate.

| # | Decision | Date |
|---|---|---|
| D-1 | Name **LessonLoop**; public repository (`serhiizghama/lesson-loop`) | 2026-09-03 |
| D-2 | Sync via Cloudflare Worker + Durable Object; WebRTC/PeerJS rejected over NAT traversal, Supabase rejected because free projects sleep after a week | 2026-09-03 |
| D-3 | Lessons are data, not code; themed sections generalise through `tags` on vocabulary items | 2026-09-03 |
| D-4 | Tap-tap instead of drag-and-drop | 2026-09-03 |
| D-5 | Solo mode on connection loss is mandatory | 2026-09-03 |
| D-6 | Accounts and the lesson editor land in v0.3, not in the MVP | 2026-09-03 |
| D-7 | OpenSpec adopted (`schema: spec-driven`). A change's `tasks.md` **is** the implementation plan; no separate hand-written one, to avoid a second source of truth. PLAN.md keeps the product context OpenSpec has no place for | 2026-09-03 |
| D-8 | v0.1 is sliced into three changes: `add-lesson-engine` → `add-synced-rooms` → `add-cloudflare-deploy` | 2026-09-03 |
| D-9 | Both participants tap and navigate freely; the teacher additionally has a "student view-only" lock toggle for when a child runs ahead | 2026-09-03 |
| D-10 | v0.1 targets children only. Adult material (`reading`, `gapfill`) becomes its own change in v0.2 | 2026-09-03 |
| D-11 | A room is not bound to one lesson: the teacher switches lessons in place, so one link covers the whole session | 2026-09-03 |
| D-12 | Vitest over the shared reducer (the one piece that runs in two places) plus a minimal GitHub Actions typecheck/build | 2026-09-03 |
| D-13 | A room is opted into, never imposed: opening a lesson from the home screen stays solo and offline, and the teacher invites from inside the lesson. Supersedes §7's original "picking a lesson creates a room" | 2026-09-04 |
| D-14 | The room broadcasts its whole state after every action; the `patch` message sketched in §6 is dropped as an optimisation with no measured problem behind it | 2026-09-04 |
| D-15 | Room state is persisted to the room's Durable Object storage rather than held only in memory, so that a reloaded tab does not cost the lesson. Qualifies principle 2 | 2026-09-04 |
| D-16 | The teacher's role is granted by a secret key in the link fragment, not by the route, so the student's link cannot be edited into the teacher's | 2026-09-04 |
| D-17 | The teacher's answer key is computed from lesson data and belongs to the block contract, so a new block type cannot ship without one. No teacher notes are added to the lesson format in v0.1 | 2026-09-04 |
| D-18 | `add-synced-rooms` ends at two browsers against `wrangler dev`; publishing, asset serving and CI deployment are `add-cloudflare-deploy`. **Closed** by that change — see D-23, D-24, D-25 | 2026-09-04 |
| D-19 | Room behaviour lives in `src/shared/room.ts` as pure code with the Durable Object a thin adapter, so convergence is a unit test rather than a two-browser check | 2026-09-04 |
| D-20 | The room holds the lesson's data, not just its id: it is sent when the room is opened and when the lesson is switched. The Worker keeps no lesson catalogue, so principle 3 survives — a new lesson is still a file in `lessons/` and needs no deploy | 2026-09-04 |
| D-21 | The teacher paces a shared lesson: moving between exercises and resetting one are hers alone, absent from the student's screen and refused by the room. The lock stays a separate, stronger rule about touching the exercise itself. An unsynced student therefore holds their exercise rather than walking on — qualifies principle 4 | 2026-09-04 |
| D-22 | The app carries its own mark and a web manifest, so it can be kept on a home screen as a standalone window. It deliberately stops short of a service worker: the lesson already runs with the network gone, and a cache layer would only add a stale-content failure mode in front of a child | 2026-09-04 |
| D-23 | The published address is a `workers.dev` subdomain, not a domain of our own. Nothing about a domain can be judged before a real lesson has been taught, and adding one later changes no code — every URL the client builds comes from `window.location` | 2026-09-04 |
| D-24 | Publishing happens from CI on a push to `main`, only after the type check, tests and build have passed, so what is served is always a revision that exists in `main`. A hand-run deploy stays the break-glass route. The API token and the account id are repository secrets: the repository is public (D-1) | 2026-09-04 |
| D-25 | Opening a room is rate limited per calling address, since it needs no account and each request makes a Durable Object. The bound sits far above any teaching pace and the check fails open: a mechanism guarding a quota may never be the reason a lesson cannot start (qualifies principle 4) | 2026-09-04 |
| D-26 | The build says which build it is, on the home screen only. The number is derived when the app is built — `package.json`'s major and minor plus the commit count — rather than bumped by a script and tagged: a pipeline that commits a version writes a commit for every commit, and publishes a revision its author never wrote. A build with no history says `-unknown` rather than naming one it is not | 2026-09-04 |
| D-27 | One sound setting per room, the teacher's, covering both screens and on by default. It suppresses what the app volunteers — every line an exercise says of its own accord — and never what the learner presses to hear, so a quieted listening exercise becomes press-to-hear rather than an unanswerable one. The teacher is the voice of a live lesson; the app is the second one only when she says so. Answers the open question `add-star-trail` left; its chime, its notes and its spoken praise obey this switch (D-28) | 2026-09-04 |
| D-28 | A star is earned by **completing** an exercise, never by accuracy: a wrong answer stays a shake and another try, and nothing counts mistakes. A star mirrors the lesson state exactly and remembers nothing, so a reset returns it to open and completing again earns it again — the simplest rule, chosen over "once earned, always earned", which would have needed new state on the wire. The closing screen shows the stars actually earned rather than a fixed five, because a child notices that stars nobody can fail to get are not worth having. The celebration is a sound and a picture and never a word: no phrase is spoken for a completed exercise or for a finished lesson. Recorded praise in the lesson's own voice was built first and then removed — the teacher is the voice of a live lesson, and an app congratulating the child a beat after she was about to is talking across her. The closing screen also stands the header's marks down and shows its message as its own heading, so the stars and the sentence each appear once | 2026-09-04 |
| D-29 | Vocabulary is shown as a **picture**, with the emoji kept as the fallback rather than replaced. `emoji` stays a required field of an item and the pictures are a generated asset beside it, listed in a manifest the client bundles — so an item nobody has drawn yet still plays, a lesson is illustrated after it is written rather than before, and nothing new travels over the wire when a room sends its lesson (D-20) | 2026-09-04 |
| D-30 | A lesson is illustrated for every item or for none, and two of them are deliberately "none". Colours are written as exact SVG swatches, not drawn: a generator gets the hue approximately right, which is the one thing that lesson teaches. Numbers keep their keycaps, because a drawn numeral is the failure a child cannot catch — a four that reads as a nine is a wrong answer, not a style problem — and the counting pictures the lesson does need already exist as its `dots` tag. A half-drawn lesson is treated as a defect and has a test | 2026-09-04 |
| D-31 | Pictures are generated by a committed script from a prompt table (`scripts/pictures.ts`), the way clips are, and only the 512 px copies are committed — never the 2 MB originals. The set holds together because every drawing after the first is made against the first as a reference, so re-drawing one item is a one-line change and re-drawing all of them is deleting the anchor | 2026-09-04 |
| D-32 | The teacher can **draw on the exercise itself**, and so can the student — her first piece of feedback from a real lesson, and her own answer when asked whether she meant a separate board or the lesson: the lesson. Ink is a second kind of traffic, relayed and retained by the room but never reduced: it does not enter `LessonState`, does not advance its version, and does not enlarge the snapshot broadcast on every tap, which would otherwise make the whole lesson more expensive for the rest of its life. A stroke is the unit of everything — added, erased, undone and cleared whole — so the eraser removes whole marks rather than pixels, which is what keeps undo, per-author clear and a cheap relay all expressible at once. A stroke travels once, when the pen comes up, and only a very long one is sent in parts; the threshold is one constant, and lowering it is all it would take to stream a line live | 2026-09-09 |
| D-33 | Whether the student may draw is a **third teacher-owned switch**, beside the lock and the sound setting and independent of both: an exercise can be held while the child is still invited to circle her answer, and the pen can be taken away while the exercise stays hers to play. Enforced by the room rather than by hiding the toolbar, for the reason the other two are — the child the rule is aimed at is the likeliest person to reload the page. Taking the pen stops new marks and leaves every mark she has already made on both screens | 2026-09-09 |
| D-34 | Drawing belongs to a **room** and is offered nowhere else: a lesson opened from the home screen has no pencil, because a mark made there has nobody to reach. A room that has lost its socket still draws — that is a room with a bad connection, not a lesson played alone | 2026-09-09 |
| D-35 | The exercise is laid out at one **fixed reference width and scaled** to fit rather than reflowed, and given a fixed height as well. Reflowing put five cards in a row on a laptop and two on a phone, so the same fraction of the stage named different content on the two screens and a circle around the apple would have arrived around the milk. The height is fixed for a different reason: a mark is made around and beside the content as often as on it, and a board cropped to the last row of cards has nowhere to put an arrow. Above the reference width nothing changes at all, so the teacher's laptop renders exactly as before; below it the arrangement stays the laptop's and shrinks | 2026-09-09 |
| D-36 | ~~**A lesson is five words, not ten.**~~ **Superseded by D-43…D-47** (`add-lesson-size-choice`, 2026-09-10). The teaching finding stands and is where every part still comes from — a child who has met ten animals in forty minutes has been shown ten, not taught ten. What is withdrawn is the second half of the decision: that the rule belongs in the filing, so a topic longer than five words becomes several files and the format has no notion of parts. That made the app decide the size of every sitting on the teacher's behalf, and the evidence never supported the number it decided (her Animals is 5+5; her Shapes is 4+4). A topic is one file declaring its parts, and she chooses | 2026-09-09 |
| D-37 | **A later part carries the whole vocabulary and teaches only its own half.** What is capped is what a lesson introduces, not what it contains. This is not bookkeeping: all five wild animals live in the jungle, so "Where do they live?" over part two alone is one bucket and no question at all. Sorting, listening and matching are revision by nature — they need a spread — so they belong to the part that has one. Re-tagging the animals to fit the exercise was rejected: the fact is the thing being taught | 2026-09-09 |
| D-38 | **Shapes are written as exact SVG, not taken from the emoji font**, extending D-30 from hues to geometry. The font has no oval — the teacher's own page labels a green circle "oval" — and the geometric character for a rectangle renders as an outline, a filled box or nothing at all depending on the device. A shapes lesson that shows a circle for "oval" teaches the opposite of what it says. Colours come from the palette the colour lesson already uses, so a child meets the same red twice | 2026-09-09 |
| D-39 | **Two of her exercises are deferred, by name.** *Repeat After Me* has the teacher award a star for a spoken attempt: nothing in the product scores a person rather than a tap, and adding that changes what a room is. *Draw the shape* is a prompted, self-marked drawing, which is a block built on the ink (D-32) rather than a use of it. Naming them in the spec is deliberate — they are absent rather than approximated, and nothing in the format half-implements either | 2026-09-09 |
| D-40 | **A diagram is drawn by the app and placed by the lesson.** `hotspot` is the one block type that needs something a lesson file cannot carry, so the app holds a small catalogue of named scenes and the lesson says which word sits in which rectangle of one. A lesson labelling a drawing that already exists is data alone; a lesson needing a new drawing needs a deploy — the one deliberate exception to D-3, and drawn as narrowly as it can be: a scene is artwork and a coordinate space, and never decides what is asked or what is right, so two lessons can label one figure with different words. The drawing itself went into the app rather than into the lesson because a lesson file half of which is `<path d="…">` is no longer something a non-programmer reads. The body scene is **two panels** — a large head beside a small whole figure — rather than the teacher's single figure: the stage is laid out at a fixed width and scaled down (D-35), so two places a child must tell apart need about 110 px between their centres in that layout, and six of them stacked down one figure would want 660 px of the 510 the stage has. Her page is the specification for what the exercise asks, not for how it is drawn | 2026-09-10 |
| D-41 | **Memory is cooperative: no turns, no score per side** — a deliberate departure from the backlog entry that named the type ("pairs, alternating turns, teacher-vs-student score"). An action does not carry who sent it, so a turn would be a rule the app draws and cannot enforce, in an app whose three other rules about who may act — the lock, the pacing and the pen — are all enforced by the room precisely because a browser rule aimed at a child is undone by a reload (D-9, D-21, D-33). Enforcing it would mean putting identity into the reducer for one exercise. The two play the board together; the exercise counts tries and ranks nobody. A miss stays face up until the next tap rather than being cleared by a timer, because the model has no clock and two clients have two of them. Turn-taking may return as its own change once a real lesson shows the pair actually take turns — but it should arrive with a way to mean it | 2026-09-10 |
| D-42 | **A new block type ships used by a real lesson in the same change.** A type nobody teaches with is untested where it counts: the fixture proves it reduces, and only a lesson proves it is worth playing. So `hotspot` and `scramble` landed in Body Parts and `memory` in Animals part two, in this change, rather than as an engine feature waiting for content. The corollary is that a block's `speak` templates are chosen from lines the lesson already says wherever possible, so a new exercise does not silently drop the whole lesson back to the device voice (D52) | 2026-09-10 |
| D-43 | **A topic is one file that declares its parts, and the teacher chooses the size when she opens it.** This withdraws the filing half of D-36. The parts are hers — the halves she drew herself — moved out of the filenames and into the file: each names its own items and carries its own title. What she is offered when she taps a topic is each part and the whole of it; what starts is the lesson that choice builds. The app keeps the *shape* of her finding (a topic has halves, a later half revises the earlier one, a sitting introduces a handful) and stops deciding which of those sittings today is. The cost of the old arrangement was not only pedagogical: four topics were still waiting to be cut by hand, and each cut was a new file to author and keep in step | 2026-09-10 |
| D-44 | **A size is a lesson that was built, never a setting that travels.** `narrow(topic, choice)` is a pure function in `src/shared` that runs before anything is played and returns an ordinary `Lesson`: no parts, no `only`, no `select: 'new'`. So the player, the reducer, the room, the Durable Object and the wire protocol were untouched by this change, and no test of them changed. Carrying the choice in `LessonState` was rejected — it would put a lesson-authoring concept into the state broadcast on every tap, for a choice that never changes once a lesson has started. Narrowing in the Worker was rejected too: the solo path needs it anyway, so it would have to exist in two places | 2026-09-10 |
| D-45 | **A part is cumulative in vocabulary and exclusive in exercises.** Choosing part *k* carries the words of parts 1..*k* and teaches part *k* alone; a block belongs to the sittings its `only` names, and to every sitting when it names none. The asymmetry is the difference between what a sitting *has* and what a sitting *is*: part two of Animals needs ten words so that "Where do they live?" has a second bucket (D-37), and needs part one's model phrases left behind, because they quote part one's words. Making blocks cumulative too was rejected — a child learning stars would be walked through "It is a circle." first. So was dropping a block automatically when its selection came out too small: implicit where `only` is explicit, unable to express the phrases case at all, and a block that vanishes silently is discovered mid-lesson | 2026-09-10 |
| D-46 | **A topic is validated at every size it offers, not only as it is written.** A file can be sound as a whole and unsound as a sitting — a sorting exercise whose buckets all fill from one part is no question at all once that part is played alone, and a match asking for six pairs cannot be finished by a sitting of five. `validateLesson` checks the parts structurally, then narrows to each size and runs every existing cross-check over the result, naming the size that failed. This is the check that would have caught the defect in the teacher's own part two, and it turns the exercise the change is proudest of into a build error rather than a dull minute in front of a child | 2026-09-10 |
| D-47 | **The choice rides in the address and expands on the topic's own card.** `/l/<topic>/<choice>`, so a size opens cold, survives a reload and keys the player — changing size starts the lesson again with no explicit reset. `/l/<topic>` is the topic with its sizes showing, which is the honest answer for a topic that is no longer one lesson, and it is the home screen rather than a screen of its own: no step between the teacher and a lesson she has already chosen, and nothing at all for a topic with no parts. Each size says what it teaches ("5 new words · Animals 2 · Wild Animals"), because a bare 5 / 10 asks her to remember which half is which; the whole-topic choice counts the topic, since Shapes has eight. **Breaking:** `/l/animals-1`, `/l/animals-2`, `/l/shapes-1` and `/l/shapes-2` no longer resolve — they are in nobody's hands, a student holds `/r/<code>`, and the app has one user | 2026-09-10 |
| D-48 | **A built lesson is named after its size — `animals/wild` — because a room finds its lesson by name.** The lesson never crosses the socket: both participants resolve it from their own copy of `lessons/` by the id in the state, and the reducer refuses an action whose state names a different lesson than the one on screen. So every size a teacher can open has to be findable by name, and `narrow` gives what it builds the id of its address. This qualifies D-44 rather than contradicting it: no message shape changes and nothing downstream learns what a part is, but the *identity* of the lesson does travel — exactly as `animals-2` travelled when it was a file. Sending the lesson on join was rejected: it is the cleaner architecture and it is a change to the room protocol, which this change set out not to touch, and the solo path would need `narrow` regardless. Found by opening a room on a part in a real browser, where a joiner got a blank screen; no unit test could have seen it, because every one of them held the lesson it was testing | 2026-09-10 |
| D-49 | **Tablet polish is deferred until someone says they teach from a tablet, and v0.2 closes without it.** It was put on the v0.2 list before the first real lesson, on §7's assumption that the student is "most likely on a tablet" — which is exactly what §11's second question asks the teacher and she has not yet answered. Nothing about a tablet is broken today: the lesson plays, the room syncs, taps land, sound works. What reading the code found is four defects of comfort rather than of function — `stageScale` measures width only, so a tablet in landscape scrolls the exercise instead of fitting it; neither `user-select` nor `-webkit-touch-callout` is set, so a long press on a card raises the iOS selection menu; `InkLayer` filters no `pointerType` and guards no second pointer, so a resting palm cuts a stylus stroke in two; and `height: 100%` jumps under Safari's collapsing toolbars. Each is cheapest to fix against a device actually in use, and each is recorded here so the reading is not repeated. Polishing now would make the error D-36 made and D-43 undid: deciding on her behalf a thing only she can answer | 2026-09-10 |
| D-50 | **The app carries its own guide for the teacher, and the entry to it is in her panel inside a room — nowhere else.** Everything she can do had been explained in chat messages; the only written account of the app is this file and `README.md`, both addressed to whoever builds it. The guide is a page of the app rather than a document beside it, so its content is reachable from the test suite — which is the whole point: the exercise table is checked against the block registry, the pictures against the files, and the prose against a list of construction words. Documentation nobody is forced to update stops being true within two changes. The entry was first put in the home screen's brand band and moved on the client's instruction: the panel is the one surface built for the teacher alone, so a child cannot reach the guide by construction rather than by styling. It opens in a second tab, because a lesson in progress is not navigated away from to read documentation; reading it before a first lesson is served by the address itself | 2026-09-10 |
| D-51 | **Her dialogues are carried as their sentences, not their mechanic, until a block owns each mechanic.** Ask & Answer, the role-plays, This or That and Talk Time are the language a child uses *around* the words — the question, both answers, the turns — and that language is exactly what a phrases block plays. What it does not have is her interaction: the yes/no buttons, the role swap, the ladder of harder questions. Shipping the language now gives the child the sentences today; each phrases block is titled after her exercise so that the block which later owns its mechanic replaces it one for one. Leaving the dialogues out until then was rejected: they are half of what these lessons teach | 2026-10-11 |
| D-52 | **Eight of her exercises are absent by name, as D-39 named two before them.** The picture hunt, the say-it-three-times meter (D-39 itself: nothing scores a person), the spinning wheel, the silly voices (recorded clips cannot change pitch without changing speed), the blurred guess, the free sentence combiner, the survey and family album (typed names are student data the app has promised not to hold) and the hidden-item guessing game. Each needs a mechanic the engine does not have, and none is approximated: an imitation teaches the teacher that the app half-does something, which is worse than not doing it | 2026-10-11 |
| D-53 | **My Family is two parts of four and two: the family at home, then the grandparents.** Her page has no halves and six words is over the sitting. Four first, because those are the people a child lives with and four is enough for a four-choice listening round; two second, which carries all six and so revises rather than thinning out. A three-and-three split breaks up a pair — mother from father or brother from sister. This is ours, not hers, and it is the decision she is likeliest to change: changing it is two arrays | 2026-10-11 |
| D-54 | **Four topics take their pictures from an openly licensed set rather than generating drawings.** A pear, a mom and a school are plain enough that Microsoft Fluent Emoji (MIT) already has them, and a generated drawing per word costs a paid call and a minute for nothing but house style. The cost is accepted with eyes open: these topics look softer and three-dimensional beside the flat drawn ones. Inside a topic the set is consistent — Drink Talk takes all four from Fluent rather than borrowing Food's two glasses. Searching the web for pictures was rejected outright: the app and its repository are public, and a picture shipped without a licence that allows that is not ours to ship | 2026-10-11 |
| D-55 | **Lesson 21's follow-up to "No, I don't" is not built.** On her page a *No* to "Do you want to go to the park?" opens a second choice — "Where do you want to go?" — and the child taps another place. Here the reply is just "No, I don't.", and the follow-up is the teacher's to ask. Building it would make one exercise two, for one lesson, and the question it asks is exactly the kind a live teacher asks better | 2026-10-11 |
| D-56 | **Finding a secret earns the exercise's star, never more.** Her page gives two stars for a first-try find and shows "found in N tries". A star in this app belongs to an exercise and is earned by finishing it (D-28); a bonus for luck would be the first score in the product, and guessing well on the first try is luck. Nothing counts tries on screen either | 2026-10-11 |
| D-57 | **The secret travels in the room's state, and only the screen keeps it.** Both devices hold the whole state, so the student's device holds the secret too; a child with developer tools could find it. The promise is that nothing *on the student's screen* gives it away — same gift every round, tiles in a fixed order — and that is enforced by a test. Hiding state per participant would mean a second state shape on the wire for one game | 2026-10-11 |
| D-58 | **A combiner's sentences are spoken by the device's voice, not recorded — the one exception to "every line is prepared".** Her Say More multiplies into hundreds of sentences per lesson (240 for Fruit alone). The teacher was offered all three ways — record every combination, speak each chip separately, or leave them to the browser — and chose the browser: the voice differs by device, but the sentence is always written out, so a silent device still shows what to say. The exception is written into the speech spec and into the test that refuses a speaking block with no lines, so a new block cannot slip into it unnoticed | 2026-10-11 |
| D-59 | **A role-play's swap changes the labels, not the rules.** "Shopkeeper — Teacher / Customer — Student" becomes the other way round, and either person can still tap. An action carries no sender, and a rule about who may tap would be one the app draws and cannot enforce — the reasoning of D-41, applied again | 2026-10-11 |
| D-60 | **"I prefer grapes to pears" ends at a full stop.** Her page says "…because" and the voice stops mid-sentence, leaving the child to finish it. Here the recorded sentence is whole, and the "because…" is in the hint and the teacher's mouth: a recording that trails off sounds like a broken recording, not an invitation | 2026-10-11 |
| D-61 | **Combiner chips carry no Japanese gloss, and the lesson-21 dialogue has one voice.** Her family and places pages put a gloss under every chip and read the A/B dialogue at two pitches. A gloss under each of sixteen options doubles the rows' height on a tablet-sized stage, and the topic's cards already carry the glosses; recordings and the device voice have one voice each. Both can come back if she asks | 2026-10-11 |
| D-62 | **Spell it is absent by name until it has a block of its own.** It is on all four of her object-word pages and has been in the backlog since v0.2, so it is deferred rather than declined. The four topics ship first because five of her six exercises already play, and a child should not wait for the sixth. Nothing stands in for it: assembling a sentence from its words is a different exercise, and calling that spelling would teach the teacher that the app half-does it | 2026-11-07 |
| D-63 | **Say it! is one fixed prompt per word, not a random draw.** Her page deals a random prompt on a random word. Each word now has one of her six prompts, chosen by hand because they do not all suit every word: "What is this?" has no good answer of "sunny", and there is nothing to point at for "hot". A random draw is a new mechanic, closest to the wheel D-52 already declined to approximate. "Say it three times" stays as an instruction only, and nothing counts, so D-39 is not reopened | 2026-11-07 |
| D-64 | **Her Japanese sentences are cards, with the picture on the front and both sentences on the back.** Her page hides them behind a 日本語 button inside Build the sentence, which that exercise has no place for. A second round of cards just before it gives the child the meaning at the moment it is needed, with no code. The sentence was first put on the card's front and did not fit: that face is set for a picture, and the longer sentences ran past the card's edge. This exercise is ours, not hers, so it is the one she is likeliest to change, and removing it is one block per topic | 2026-11-07 |
| D-65 | **A picture may correct her page when her emoji teaches the wrong thing.** Her fridge is an ice cube, because Unicode has no fridge, so it is the one drawing of ours in a Fluent topic. Her garden is the park's tree, so it gains tulips. Shoes and boots show two, because the word is plural, as Fruit's pictures already do. Her neutral teacher becomes a woman, because the sentence says "She". Her words and sentences are unchanged | 2026-11-07 |
| D-66 | **Spell it takes letters in order and refuses a wrong one where it stands; this closes D-62.** Her page takes letters in any order, checks a full attempt, wipes it if it is wrong, and offers an undo. Wiping an attempt removes progress already earned, which no exercise here may do, and it would make this the one tile exercise that behaves differently. The cost is real and is accepted knowingly: a tile-by-tile hint is easier than holding the whole word in mind. It is hers to reverse, and reversing it changes the block's logic and view, not the lessons | 2026-11-07 |
| D-67 | **Only her four object-word topics spell, until she asks for more.** Some of the others have words that cannot be spelled as tiles (*ice cream*), and some are built around another skill (colours, numbers). Adding it to a topic is one block in its file | 2026-11-07 |
| D-68 | **A sitting is at most six words, because hers now are.** The five of D-36 came from her own earlier halves, not from a principle, and her new pages teach six to a half. Splitting twelve into three fours was rejected: it breaks up halves she drew. Existing topics do not change | 2026-12-22 |
| D-69 | **School Objects is a third part of School, not a topic.** Eight of its twelve words are already there (hers is *school bag* where School has *bag*). A second topic would put two nearly equal cards on the home screen and teach the same words twice. The part teaches eraser, glue, desk and crayons with her sentences; their Japanese sentences are ours | 2026-12-22 |
| D-70 | **Make it about YOU is spoken, never typed.** Her page has a text box that praises anything longer than four letters. The app holds nothing a student writes (D-52), and her own instruction is to say it aloud: the child hears the model and says their own, and the teacher judges it | 2026-12-22 |
| D-71 | **Each new topic has one themed exercise that is not on her page.** Ten pages of one template would be ten identical lessons. Feelings are shown on the face, actions done, opposites matched, transport sorted by land, water and air. All are existing blocks, and removing one is deleting one block | 2026-12-22 |
| D-72 | **Prepositions are asked one half at a time, even in the whole topic.** *In* and *inside*, *on* and *above*, *under* and *below*, *next to* and *near* fit the same picture and the same sentence, so offering both would refuse a right answer. Each pair falls into different halves, so a round per half asks all twelve and never offers both. They are drawn as scenes, because her emoji show a thing (a chair for *under*) and not a place | 2026-12-22 |
| D-73 | **Five of her glosses and sentences are corrected.** *Good afternoon* and *painting* had the same Japanese as *hello* and *drawing*, so a right match could be refused. *You're welcome*, *how are you?* and *playing the piano* had a sentence with nothing to complete. Everything else is hers, word for word, checked by script | 2026-12-22 |

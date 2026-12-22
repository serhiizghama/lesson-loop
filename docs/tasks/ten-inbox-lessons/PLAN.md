# Ten inbox lessons: plan

Status: **built and verified, not committed** (2026-12-22). The final decisions are in
`openspec/changes/add-pictured-quiz` and `add-ten-inbox-topics`, which replace this plan where they differ.
Source: `docs/reference/01…10_*.html` (moved from `docs/inbox/`), ten pages from the teacher.

## 1. What she sent

One template filled ten times: the script is identical in all ten files, only the words and
the three questions differ. Each page has 12 words in two halves of 6.

| # | Page | Lands as | Words already in the app |
|---|---|---|---|
| 01 | Greetings & Introductions | new topic `greetings` | none |
| 02 | Feelings & Emotions | new topic `feelings` | none |
| 03 | Action Words | new topic `actions` | none |
| 04 | Daily Routines | new topic `routines` | none |
| 05 | Toys & Games | new topic `toys` | none |
| 06 | School Objects | new topic `school-objects`, all twelve words (first shipped as a part of School) | 8 of 12 |
| 07 | Transportation | new topic `transport` | none |
| 08 | Opposites | new topic `opposites` | hot, cold (in Weather) |
| 09 | Prepositions of Place | new topic `prepositions` | none |
| 10 | Hobbies & Activities | new topic `hobbies` | none |

## 2. Her exercises against our blocks

| Her exercise | Our block | Status |
|---|---|---|
| Warm-up: three questions | `talk`, one question per level | have it |
| Learn: picture, word, hidden Japanese, sound | `cards` | have it |
| 1. Picture quiz | `quiz`: `ask: emoji`, `show: en`, 4 choices | have it |
| 2. Match the Japanese meaning | `match`: `left: l1`, `right: en` | have it |
| 3. Complete the sentence | `quiz`: `ask: tag:gap`, `show: en` | **plays today, needs a small addition**: the picture beside the sentence |
| 4. Make it about YOU: type a sentence | `tpr`: "I can run fast. Now you! …" | spoken, not typed |
| Speaking challenge | the same `talk` as the warm-up (same three questions) | have it |
| Review: 3, 2, 1 | `phrases` | have it |
| Lesson 1 / Lesson 2 tabs | `parts` | have it, but the limit is 5 words and hers is 6 (Q2) |

**No new block type is needed.** What is missing:

1. **A picture beside the gap sentence.** "I can ____ fast" fits run, walk and swim; "The ball
   is ____ the box" fits in, on and under. Without a picture a child is refused for a correct
   answer. Add an optional `picture: true` to `quiz`.
2. **Six words in a part.** One constant in `tests/lesson-length.test.ts`, the spec, and the
   guide's wording about five words.

**Absent on purpose:** the typed answer. The app holds no student text (D-52), and her own
instruction is "say it aloud".

### Trial, already run

All ten pages were converted by script in a scratch copy of `a2f3a97`, with no code changed:

- the validator accepted all ten, and every size played to its end;
- 1412 tests passed and 20 failed, all 20 on the five-word limit; the baseline is 1292 passing;
- the production build passed;
- headless screenshots at 1100×760: 12 cards, 6 pairs and the gap sentence all fit.

The trial had no real pictures, romaji or recordings, used an emoji inside the gap sentence
instead of the new `picture` field, and did not test a room.

## 3. Defects in her pages to fix while converting

| Where | Problem | Fix |
|---|---|---|
| 01 hello / good afternoon | both are こんにちは, so the match has two identical tiles and only one is accepted | good afternoon → こんにちは（昼） |
| 10 drawing / painting | both are 絵を描くこと | painting → 絵の具で描くこと |
| 01 hello / goodbye | both are 👋, so the picture quiz has two right answers | different pictures |
| 01 how are you?, 10 playing the piano | the word is not in the sentence, so her page shows no gap | write the gap by hand: "____ I'm fine, thank you!", "I like ____." |
| 01 you're welcome | the sentence is only the word itself | "Thank you!" "____!" |
| 09 all pictures | 🪑 for *under*, 🚪 for *behind*: they show an object, not a place | draw 12 scenes |
| 09 in/inside, on/above, under/below, next to/near | both fit the same sentence; each pair is split across her two halves | the whole-topic gap exercise leaves out inside, above, below, near |
| 08 long / short | 📏 and 📐 show neither | draw them |
| 05 blocks, 06 eraser and glue | 🧱 bricks, 🩷 heart, 🧴 lotion | draw them |
| 02 hungry, thirsty; 03 throw, catch | the picture is an object, not the feeling or action | draw them |

## 4. Shape of each topic

Common sequence, all `select: new` unless noted:
`warm` talk → `learn` cards → `pic` quiz → `meaning` match → `gap` quiz → **themed** →
`you` tpr → `review` phrases → `done` finish.

One themed exercise per topic keeps nine lessons from being the same drill. These are ours, not
hers, use existing blocks only, and each can be dropped by deleting one block.

| Topic | Themed exercise | Block |
|---|---|---|
| greetings | Hana and Ken meet | `dialogue` (`only: two, all`) |
| feelings | Show me your happy face! | `tpr` |
| actions | Jump three times! (her subtitle: "act them out") | `tpr` |
| routines | Morning, or later in the day? | `sort` (`only: two, all`; part one is all morning) |
| toys | Do you have a kite? | `yesno` |
| transport | Land, water or air? | `sort` (`only: two, all`; part one has no water) |
| opposites | big ↔ small | `match`: `en` to `tag:opp` |
| prepositions | Put your pencil under your chair! | `tpr` |
| hobbies | I like singing more than cooking. | `prefer` |

**School, part three `supplies`:** eraser, glue, desk, crayons, with her sentences. It keeps
School's own sequence, including `spell`. Two details: `match` there asks for 5 pairs, so this
part needs its own block with 4; and the sentence cards need Japanese sentences, which we write.

## 5. Steps

Two OpenSpec changes: code first, then content.

### Step 0. Prepare (orchestrator)
- [x] `npm ci` (there is no `node_modules`), confirm the 1292 baseline, create a branch.
- [x] Move `docs/inbox/*.html` to `docs/reference/`, which git ignores. The repository is
      public and `docs/inbox/` is not ignored.
- [x] Define the implementer subagent with the model pinned to `claude-sonnet-5-5`. The plain
      `sonnet` alias may select a newer Sonnet.
- [x] Write both OpenSpec changes and pass `openspec validate --strict`.

### Step 1. Code: `add-pictured-quiz` (1 subagent)
- [x] `quiz.picture?: boolean`: types, validation (refused when `ask` or `show` is `emoji`),
      view, tests.
- [x] Limit 5 → 6 in the test, the spec and the guide.
- *Check:* full gate; existing lessons unchanged; a gap slide looked at on a screenshot.

### Step 2. Pilot: `transport` (1 subagent)
- [x] The whole topic except pictures and recordings.
- *Check:* orchestrator reviews it line by line. It then becomes the model for the rest, so
  mistakes are fixed once rather than eight times.

### Step 3. Remaining content (3 subagents in parallel)
- [x] A: `greetings`, `feelings`, `prepositions`
- [x] B: `actions`, `routines`, `hobbies`
- [x] C: `toys`, `opposites`, `school` part three
- Words, Japanese and sentences are extracted by script, not retyped. By hand: romaji, gaps,
  "Now you!" lines, the themed exercise. Each agent edits only its own lesson files.
- *Check:* a script compares every word, gloss and sentence with her pages; the only
  differences allowed are those in section 3.

### Step 4. Pictures (2 subagents in parallel)
112 pictures: 108 for nine topics and 4 for School.
- [x] D: about 77 from Microsoft Fluent Emoji (MIT), as in the last eight topics.
- [x] E: about 35 drawn as SVG: the 12 preposition scenes first, then the rest of section 3
      and anything Fluent lacks. The split is an estimate until each asset is looked up.
- *Check:* orchestrator looks at every picture on contact sheets: does it say its word, and can
  it be told from the others in its topic?

### Step 5. Assembly (orchestrator)
- [x] The shared files, which no parallel agent touches: `scripts/pictures.ts`, both generated
      manifests, `THIRD_PARTY_NOTICES.md`, `README.md`, `docs/PLAN.md` §9 and §12 (from D-68).
- [x] `npm run audio`: about 349 new lines before themed exercises and School.
- [x] Check the home screen with 23 topics. In the trial's full-page screenshot the version
      line lay over a card; find out whether that is real and fix it if so.

### Step 6. Acceptance (orchestrator)
- [x] `typecheck`, tests, build.
- [x] Headless walk of all 31 affected sizes (9 topics × 3, School × 4): no console errors, no broken pictures.
- [x] A real local room, teacher and student, on several topics.
- [x] List for the teacher: romaji, changed glosses, drawn pictures, themed exercises.
- [x] Stop. Commit and push only on Serhii's explicit word: a push to `main` deploys.

## 6. How the subagents are run

Each gets: the goal, the files it may edit, the files to read first, the exact spec section,
the commands that prove it is done, and "do not commit". The orchestrator does not accept a
report as proof: it reads the diff and reruns the checks. A failed task goes back to the same
agent with the specific defect; after a second failure the orchestrator does it.

If scope must shrink, `prepositions` is the one to postpone: it needs the most drawing and
nothing else depends on it.

## 7. Questions for Serhii

- **Q1. School Objects.** Recommended: add the 4 new words to School as a third part. A separate
  topic would repeat 8 of its 12 words. (Bag is already there; hers is *school bag*.)
- **Q2. Six words in a part.** Recommended: keep her 6 + 6 and raise the limit. The limit of five
  came from her own earlier lessons. The alternative is three parts of 4.

Without an answer, the recommended options are used.

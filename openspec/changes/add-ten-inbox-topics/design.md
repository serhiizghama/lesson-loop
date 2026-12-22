## Context

Her ten pages (`docs/reference/01…10_*.html`) are one template. A trial conversion was accepted
by the validator and played through; see `docs/tasks/ten-inbox-lessons/PLAN.md`.

## Goals / Non-Goals

**Goals:** ten pages playable as data; every prompt has one right answer; every picture says its
word. **Non-Goals:** typed answers; spelling in these topics (D-67); a commit or deploy.

## Decisions

### D175: One block sequence

All blocks use `{ "select": "new" }` unless stated.

| id | type | title | fields |
|---|---|---|---|
| `warm` | `phrases` | 🔥 Warm-Up: Let's Talk! | her three questions, in order |
| `learn` | `cards` | 👀 Look and Learn | `front: emoji`, `back: [en, l1]` |
| `pic` | `quiz` | 🎯 Picture Quiz | `ask: emoji`, `show: en`, `count: 4` |
| `meaning` | `match` | 🔎 Match the Meaning | `left: l1`, `right: en`, `count: 6` |
| `gap` | `quiz` | ✏️ Complete the Sentence | `ask: tag:gap`, `show: en`, `count: 4`, `picture: true`, `speak: {tag:s}` |
| themed | D177 | | |
| `you` | `tpr` | 🗣️ Make It About You | `prompt: {tag:s} Now you! Use "{en}" in your own sentence.` |
| `review` | `phrases` | 🏆 3, 2, 1… Remember! | the three lines below |
| `done` | `finish` | 🎉 Great job! | `Great job! Now you can …!`, one per topic |

Review lines: *Tell me three new words you remember.* / *Say two sentences with today's words.* /
*Tell me one thing you enjoyed.* Every block but `done` has a short hint in the voice of
`lessons/school.json`.

**Rejected: `talk` for the warm-up.** Her page shows three questions at once; `talk` shows one,
and with one question to a level its New question control changes nothing.

### D176: What an item carries

`id` (kebab-case of the word, apostrophes dropped: `youre-welcome`), `en`, `emoji` (hers), `l1` (her gloss plus our romaji, in the
conventions of the existing files: `ou`, doubled vowels for ー), `example` = `tags.s` (her
sentence), `tags.gap`, and the themed tag. Verbs, adjectives, prepositions, greetings and hobbies
carry `article: "none"`; `blocks` and `crayons` carry `plural: true`.

`gap` is `s` with the word replaced by `____`. Invariant: putting `en` back gives `s`, ignoring
case.

Corrections, and the only places a gloss or sentence may differ from hers:

| Item | Change |
|---|---|
| good afternoon | gloss `こんにちは（昼）` |
| painting | gloss `絵の具で描くこと` |
| you're welcome | sentence `Thank you! You're welcome!` |
| how are you? | sentence `How are you? I'm fine, thank you!` |
| playing the piano | sentence `I like playing the piano.` |

### D177: Parts and themed exercises

| Topic (id, emoji) | Part 1 | Part 2 |
|---|---|---|
| `greetings` 👋 | `hello` 👋 Greetings 1 · Hello and Goodbye | `meeting` 🤝 Greetings 2 · Nice to Meet You |
| `feelings` 😄 | `first` 😄 Feelings 1 · Happy and Sad | `more` 🏆 Feelings 2 · Hungry and Proud |
| `actions` 🏃 | `first` 🏃 Action Words 1 · Run and Dance | `more` 🎨 Action Words 2 · Draw and Catch |
| `routines` ⏰ | `morning` ⏰ Daily Routines 1 · In the Morning | `later` 🛁 Daily Routines 2 · After School |
| `toys` 🧸 | `first` 🧸 Toys 1 · Ball and Kite | `games` 🧩 Toys 2 · Puzzles and Games |
| `transport` 🚌 | `first` 🚗 Transportation 1 · Cars and Trains | `more` 🚢 Transportation 2 · Boats and Taxis |
| `opposites` 🐘 | `first` 🐘 Opposites 1 · Big and Small | `more` 📏 Opposites 2 · Long and Short |
| `prepositions` 📦 | `first` 📦 Prepositions 1 · In, On, Under | `more` 🌳 Prepositions 2 · Between and Near |
| `school-objects` ✏️ | `first` ✏️ School Objects 1 · Pencils and Books | `more` 🎒 School Objects 2 · Desk and Chair |
| `hobbies` 🎨 | `first` 🎤 Hobbies 1 · Singing and Dancing | `more` 🚴 Hobbies 2 · Sports and Gardens |

Topic titles are hers.

| Topic | Block | Definition |
|---|---|---|
| greetings | `meet`, `dialogue`, `only: [meeting]` | item `nice-to-meet-you`; roles Hana, Ken; *Hello! My name is Hana.* / *Nice to meet you, Hana! My name is Ken.* / *Nice to meet you, Ken! How are you?* / *I'm fine, thank you!* |
| feelings | `face`, `tpr` | *Show me your {en} face!* |
| actions | `act`, `tpr`, `{tag:act}` | run *Run on the spot!* · walk *Walk around your chair!* · jump *Jump three times!* · dance *Dance for five seconds!* · sing *Sing a little song!* · read *Pretend to read a book!* · write *Write your name in the air!* · draw *Draw a big circle in the air!* · swim *Pretend to swim!* · clap *Clap your hands three times!* · throw *Pretend to throw a ball!* · catch *Pretend to catch a ball!* |
| routines | `when`, `sort` by `when`, all items, `only: [later]` | `morning` 🌅 Morning (part 1) · `later` 🌙 After school (part 2) |
| toys | `have`, `yesno` | *Do you have {article} {en}?* / *Yes, I do. I have {article} {en}.* / *No, I don't.* |
| transport | `where`, `sort` by `way`, all items, `only: [more]` | `land` 🛣️ Land · `water` 🌊 Water (boat, ship) · `air` ☁️ Air (airplane, helicopter) |
| opposites | `pairs`, `match`, `count: 6` | `left: en`, `right: tag:opp`, speak *{en} and {tag:opp}* |
| prepositions | `do`, `tpr`, `{tag:do}` | in *Put your pencil in your bag!* · on *Put your pencil on your desk!* · under *Put your pencil under your chair!* · behind *Put your hands behind your back!* · in front of *Put your pencil in front of you!* · next to *Put your pencil next to your book!* · between *Put your pencil between two books!* · near *Put your pencil near your book!* · above *Hold your pencil above your head!* · below *Hold your pencil below your chin!* · inside *Put your pencil inside your pencil case!* · outside *Put your pencil outside your bag!* |
| school-objects | `find`, `tpr` | *Show me your {en}!* |
| hobbies | `prefer`, `prefer`, 4 rounds | *I like {en} more than {other}.* |

**Rejected: `memory` for opposites.** The board would hold two cards reading *big* that are not
interchangeable, so a right pair could be refused.

### D178: Prepositions are asked one half at a time

The whole topic plays every block a file declares, whatever `only` says (spec `lesson-size`), and
the choices of a quiz come from its own selection. So `pic` and `gap` are written once per part,
with that part's six words listed: `pic-first`, `pic-more`, `gap-first`, `gap-more`. *in* / *inside*,
*on* / *above*, *under* / *below* and *next to* / *near* each fall into different halves, so no
prompt can offer both, at any size, and the whole topic still asks for all twelve.

**Rejected: one block with `select: new`.** At the whole size it offers *in* beside *inside*.
**Rejected: making `only` exclude blocks from the whole topic.** Older topics rely on the rule.

### D179: School Objects is a topic of its own

All twelve of her words, in her two halves, with the common sequence of D175. Eight of them are also
in School; the teacher asked for this lesson, and a child who opens it should find the lesson she
wrote. School keeps its ten words and two parts. `scissors` and `crayons` are plural, `glue` takes no
article. Pictures are School's own where the word is the same (`bag` serves *school bag*).

**Rejected, after being shipped once: the four new words as School's third part.** It avoided
repeating eight words, but her lesson could not be found under its name, and it was not whole.

### D180: Pictures

512×512 JPEG on white, `public/pics/<topic>/<item>.jpg`. Microsoft Fluent Emoji *Color* (MIT), alone
or two or three composed, wherever that says the word. Our own SVG, soft and rounded with
gradients so it sits beside Fluent, for: the twelve prepositions; long, short, clean, dirty;
doll, blocks, jump rope; eraser, glue, desk; throw, catch. Sources stay in `.pics-src/`. No
Gemini calls.

The preposition scenes show her sentences (*The cat is under the chair.*), and the thing being
placed is the same strong colour in all twelve, so the eye goes to where it is.

**Rejected: her emoji for prepositions.** A chair does not say *under*.

## Risks / Trade-offs

- **[Romaji, corrected glosses, drawn pictures and themed exercises are ours.]** → Listed for her
  review at hand-off.
- **[Twenty-four topics on the home screen.]** → Checked on screen at assembly.

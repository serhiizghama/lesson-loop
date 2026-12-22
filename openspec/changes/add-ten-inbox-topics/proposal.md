## Why

The teacher sent ten more pages. They give her children the language of the day itself: greeting
someone, saying how they feel, what they do, play with, travel by and enjoy, and where things
are. The app teaches almost none of it: ten of the 120 words are already there, eight of them
in School. (`hot` and `cold` are in Weather, and stay in Opposites, where the pair is the point.)

## What Changes

- **Nine new topics as data**, each with her two halves of six and the whole topic: `greetings`,
  `feelings`, `actions`, `routines`, `toys`, `transport`, `opposites`, `prepositions`, `hobbies`.
- **School Objects becomes a third part of `school`**: eraser, glue, desk, crayons. A topic of
  its own would repeat eight of its twelve words.
- **One themed exercise per new topic**, from existing blocks. These are ours, not hers.
- **Corrections to her pages** where a word, gloss or picture would mislead a child.
- 112 pictures and the recordings.
- **Absent by name:** the typed answer in *Make it about YOU*.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `lesson-format`: the material the format covers grows by nine topics and one part.

## Impact

- New: nine files in `lessons/`, pictures under `public/pics/`, clips under `public/audio/`.
- Changed: `lessons/school.json`, `scripts/pictures.ts`, the two generated manifests,
  `THIRD_PARTY_NOTICES.md`, `README.md`, `docs/PLAN.md`.
- Depends on `add-pictured-quiz`. Beyond content: `scripts/audio.ts` recognises
  the voice's new system name, and the home screen's version line gets a background.

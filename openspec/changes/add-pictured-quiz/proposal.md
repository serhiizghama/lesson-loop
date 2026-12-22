## Why

The teacher's ten new pages ask a child to complete a sentence: *I can ____ fast.* As text
alone that has several right answers (run, walk, swim), so a child would be refused for good
English. Her pages also teach six words to a half, one more than the limit we took from her
earlier lessons.

## What Changes

- `quiz` gains an optional `picture: true`: the item's picture is shown beside the prompt.
- A sitting may introduce six words instead of five. The guide's general wording follows.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `lesson-format`: a quiz may declare the picture; a sitting introduces at most six words.
- `exercise-blocks`: what a pictured quiz shows.

## Impact

- `src/shared/types.ts`, `src/shared/validate.ts`, `src/blocks/QuizView.tsx`,
  `src/blocks/blocks.module.css`, their tests, `tests/lesson-length.test.ts`,
  `src/ui/Guide.tsx`, `README.md`.
- No state, action or protocol change. Existing lessons behave as before.

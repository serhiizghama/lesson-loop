## 1. Lessons

- [x] 1.1 Pilot `transport`, reviewed line by line before the rest start.
- [x] 1.2 `greetings`, `feelings`, `prepositions`.
- [x] 1.3 `actions`, `routines`, `hobbies`.
- [x] 1.4 `toys`, `opposites`, `school` part three.
      *Check:* lesson and playthrough tests pass; a script compares every word, gloss and sentence
      with her pages and finds only the differences of D176, and the `gap` invariant holds.

      *Result:* the whole topic plays every block whatever `only` says, which the first draft of
      D178 missed; the content agent caught it and D178 was rewritten. 24 000 generated preposition
      prompts hold no pair of near-synonyms. Five differences from her pages, all in D176.

## 2. Pictures

- [x] 2.1 88 pictures from Fluent.
- [x] 2.2 24 pictures of our own.
      *Check:* 112 files of 512×512; the orchestrator looks at each on contact sheets.

## 3. Assembly

- [x] 3.1 Recipes in `scripts/pictures.ts`; `npm run pictures` prints "Nothing to draw".
- [x] 3.2 `npm run audio`; a second run has nothing to do; no line lacks a clip.
- [x] 3.3 `THIRD_PARTY_NOTICES.md`, `README.md`, `docs/PLAN.md` §9 and §12.

      *Result:* 569 clips. Newer macOS lists the voice as "Samantha (English (US))", so
      `scripts/audio.ts` had to learn the name; new recordings match the old clips' envelope at
      1.000. **The clips have not been listened to.**

## 4. Acceptance

- [x] 4.1 Typecheck, tests, build, `openspec validate --strict`.
- [x] 4.2 Headless walk of all 31 sizes: no console errors, no broken pictures.
- [x] 4.3 A local room with teacher and student on several topics.
- [x] 4.4 The home screen with 23 topics.
- [x] 4.5 The review list for the teacher. No commit, push or deploy.

*Result:* typecheck and build pass, 1541 tests pass. 277 slides over 31 sizes: no console error, no
failed request, no broken picture, no overflow. Five rooms with a teacher and a student stayed in
step on every slide. With 23 topics the home list is taller than the window and the version line lay
over the cards; it now has the page's own background.

## 5. School Objects as its own topic

- [x] 5.1 `lessons/school-objects.json` with all twelve words; `lessons/school.json` back to what it was.
- [x] 5.2 Pictures, recipes, clips, notices.
- [x] 5.3 The gate, a walk of all sizes of both topics, and a room.

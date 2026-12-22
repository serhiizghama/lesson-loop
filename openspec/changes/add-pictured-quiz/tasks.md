## 1. The picture beside a quiz prompt

- [x] 1.1 `picture?: boolean` in the type and schema; refused with `ask` or `show` = `emoji`.
      *Check:* `validate.test.ts` covers accepted, refused by `ask`, refused by `show`.
- [x] 1.2 `QuizView` shows the picture above the prompt text only when asked to.
      *Check:* `quiz-view.test.tsx` covers with, without, that nothing in the prompt names the
      item, and that nothing is spoken before the answer.

## 2. Six words

- [x] 2.1 `MAX_NEW_WORDS = 6` with its comment telling the reason (D174).
      *Check:* `tests/lesson-length.test.ts` passes.
- [x] 2.2 `Guide.tsx`: general statements say "five or six"; statements about Animals stay.
      `README.md`: the sitting rule and the `quiz` row.
      *Check:* `guide.test.tsx` passes.

## 3. Proof

- [x] 3.1 Typecheck, full test suite, build, `openspec validate add-pictured-quiz --strict`.
- [x] 3.2 A gap slide looked at on a headless screenshot, wide and narrow.

## Context

A quiz asks by one face and offers another. A gap sentence needs two things on the asking side:
the sentence and the picture that settles which word is meant.

## Goals / Non-Goals

**Goals:** a gap sentence has one answer; no change to existing quizzes.
**Non-Goals:** a new block type; excluding near-synonyms from the choices.

## Decisions

### D173: `picture?: boolean` on `quiz`

With it the prompt box shows the item's `Picture` above the `ask` text. Validation refuses it
when `ask` or `show` is `emoji`: the first would show the picture twice, the second would print
the answer. The picture keeps `alt=""`, for the reason `Picture` gives (D98).

**Rejected: a new `gap` block.** Its state, logic and key would be a copy of `quiz`.
**Rejected: an emoji inside the sentence tag.** It works with no code, but shows the emoji and
not the picture the child has just learned, and prepositions have no emoji at all.
**Rejected: a field that keeps two items from being offered together** (*in* / *inside*). Only
one topic needs it, and there a hand-picked selection does the same.

### D174: Six words to a sitting

The five came from the teacher's own earlier halves (D-36); her new halves are six. The number
follows her material (D-43). Existing topics stay as they are.

**Rejected: three parts of four.** It would break up the halves she drew.

## Risks / Trade-offs

- **[Six is a longer sitting.]** → It is her number, and she still chooses the size.

## ADDED Requirements

### Requirement: The format covers the teacher's twelve-word topics

The format SHALL express the teacher's Greetings, Feelings, Action Words, Daily Routines, Toys,
Transportation, Opposites, Prepositions, Hobbies and School Objects lessons as ten topics, with no
lesson-specific code path. Each topic SHALL offer her two halves of six words as its parts and
all twelve words as the whole topic.

Her warm-up questions, vocabulary cards, picture quiz, Japanese matching, sentence completion
and closing review SHALL be playable as exercises. Making a sentence about oneself SHALL be
spoken aloud: the learner is given the model sentence and asked for their own. Typing that
sentence SHALL be absent, because the app holds nothing a student writes.

Within any one exercise, no two items SHALL be indistinguishable: matched glosses SHALL differ,
and a prompt SHALL NOT be answerable by two of the choices offered with it.

#### Scenario: Her halves and the whole
- **WHEN** any of the ten topics is opened
- **THEN** the teacher is offered her first six words, her second six words and all twelve, and
  each half teaches only its own six

#### Scenario: Completing a sentence
- **WHEN** the learner completes a sentence in any of the ten topics
- **THEN** the sentence is shown with its word missing beside that word's picture, and the
  answered sentence is said whole

#### Scenario: Two greetings with one translation
- **WHEN** the learner matches the greetings to their Japanese
- **THEN** *hello* and *good afternoon* have different glosses, and each has one right match

#### Scenario: Two prepositions for one place
- **WHEN** all twelve prepositions are played as one lesson
- **THEN** no picture or sentence prompt offers both *in* and *inside*, *on* and *above*,
  *under* and *below*, or *next to* and *near*

#### Scenario: A sentence of one's own
- **WHEN** the learner is asked for a sentence about themselves
- **THEN** a model is said and theirs is spoken, and nothing records, scores or stores it

#### Scenario: Her School Objects lesson is whole
- **WHEN** the School Objects topic is opened
- **THEN** it teaches all twelve of her words, including the eight that School also teaches, and
  the School topic is unchanged

## ADDED Requirements

### Requirement: A quiz may declare the picture beside its prompt

A quiz SHALL be able to declare that the item's picture accompanies its prompt. Validation SHALL
refuse the declaration when the quiz asks by the picture, which would show it twice, or offers
pictures as the choices, which would print the answer in the question.

#### Scenario: A pictured prompt over choices of words
- **WHEN** a quiz asks by a sentence, offers English words and declares the picture
- **THEN** the lesson is valid

#### Scenario: A pictured prompt over choices of pictures
- **WHEN** a quiz that declares the picture offers pictures, or asks by the picture
- **THEN** validation fails, naming the block and the field

## MODIFIED Requirements

### Requirement: A lesson teaches one sitting's worth of vocabulary

A topic SHALL be one file. A topic larger than one sitting SHALL declare its parts within
that file rather than being split across files, and each part SHALL name its own items and
carry a title of its own.

What a sitting introduces SHALL be a part, or the whole topic when the whole topic is
asked for. A file SHALL NOT dictate which of those a given lesson is: the size is chosen
when the topic is opened, and the file's job is to declare the sizes that are available.

A part SHALL carry the vocabulary of the parts before it and SHALL teach only its own:
teaching blocks select what the sitting teaches, and revision blocks MAY select everything
the lesson carries. What is capped is what a sitting introduces, not what it contains.
A part SHALL introduce at most six words, which is the size of the teacher's own halves.

A block MAY declare the parts it belongs to. A block that declares none SHALL belong to
every sitting.

#### Scenario: A topic larger than one sitting
- **WHEN** a topic has ten words to teach
- **THEN** it is one file declaring two parts of five, each part playable on its own, and
  no second file exists for it

#### Scenario: A later part revises an earlier one
- **WHEN** the second part of a topic is played
- **THEN** the lesson carries all ten words, introduces five, and its revision blocks may
  work over all ten

#### Scenario: A lesson that introduces too much
- **WHEN** a part of a topic names more items than a sitting should introduce
- **THEN** the file is reported as declaring too long a part before it is played

#### Scenario: A topic that needs no parts
- **WHEN** a topic short enough for one sitting declares no parts
- **THEN** the file is valid and the topic is taught as a single lesson over all its words

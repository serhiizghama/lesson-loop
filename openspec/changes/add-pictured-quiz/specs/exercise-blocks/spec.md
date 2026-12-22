## ADDED Requirements

### Requirement: A quiz may show a picture beside its prompt

A quiz that declares a picture SHALL show the picture of the item being asked about together
with the prompt's text, and SHALL otherwise behave as any quiz does. The word that answers the
prompt SHALL NOT appear on the asking side, including to a screen reader. A quiz that declares
no picture SHALL be unchanged.

#### Scenario: A sentence with several possible words
- **WHEN** the learner is asked to complete *I can ____ fast.* in a quiz that declares a picture
- **THEN** the picture of running is shown with the sentence, and *run* is the accepted answer

#### Scenario: A quiz without a picture
- **WHEN** a quiz that declares no picture asks by a text
- **THEN** only the text is shown

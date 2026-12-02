# Quick guide content contract

## App131 applied-control guide

Rank and list selections apply immediately and preserve reading position. Year source, year/grade and range are completed in one sheet; Show in text commits only that layer, while Cancel discards changes. Do not reintroduce a global apply button or a large Currently shown block.

The guide uses one continuous 95% example for the three compact controls and the marked passage. HK P5 and US Grade 3 each show the actual selection sheet followed by a close view of the resulting boxed word. Keep six steps per chapter; no extra disclosure. All source definitions, full list names, Familiar forms, photo entry and the concise-copy rules remain in force. Screenshots must match the applied values, not silently switch CPB100 to 95% between frames.

The App131 guide text and images are intentionally unchanged in this local interaction review build; do not describe them as synchronized with App130 or publish this as a completed guide release. Next update must use one continuous 95% example, show the immediate list choice/result and the single year sheet, then remove outdated Apply/Currently shown instructions. Keep the established source definitions, list meanings, familiar forms and no-duplicate-copy rules below.

The App131 guide follows the approved Web155 guide (2 December 2026). The website is the wording reference for shared concepts, rather than a source of mobile screenshots or button paths.

- Reuse approved explanations of word forms and families, the two year references, family ranks, AWL, MSVL, the three percentage lists and familiar forms. Do not shorten them in a way that changes their meaning.
- Change only the controls and routes needed for the actual App interface. The App has no website column-header filters. Use its Word options, sorting and AI conditions.
- Use **word** for searching or tapping, **word form** for form-specific records, and **word family** for shared ranks. Reserve **variant spelling** for spelling variants.
- A list's source coverage target differs from the percentage of a new passage on that list. Neither measures pupils' comprehension or proves that they know a word.
- Familiar forms are word forms estimated to be relatively well known in general English. This is not a classroom vocabulary assessment. Versions may contain different families.
- HK textbook stages are first records in the sampled textbooks. US grade references are expected learning grades in the US context, based on first-language vocabulary research.
- Expand AWL, MSVL and CPB100 on first introduction. Bold actual controls, options and field names using the ** markers supported by WorkedExample.
- Explain 90%, 95% and 98% fully once, in Find words / Choose a word list. Passage comparison links there and provides a return button.
- Photograph recognition and readability are App-specific. Use actual App controls. The 13-word walkthrough passage is too short for the 30-word readability minimum; the readability picture therefore explicitly uses a different passage.

## Figure maintenance

Content is in `src/content/mobileGuide.json`. Reusable word-card panels must have identical copy in the two chapters. `src/content/visualGuideCaptures.json` contains coordinates measured in the same frame as each captured image; `guideImages.ts` imports those real images.

When a pictured control changes, recapture the affected image and measure its marks again. Every letter must have one matching explanation. Do not add a mark for a control that is absent from the pictured state. Verify 320, 390 and 430 CSS-pixel widths, screenshot enlargement, both contextual entries, chapter continuation, closing/resuming, and preservation of existing search/text input. Keep Excel download interaction tests skipped when the user requests it.

Local browser walkthroughs and checks are not evidence of a real teacher usability study or a physical phone camera test.

## Presentation rules to preserve

- Search and passage entry points must use the same word-card fields and coloured evidence tokens. Read each value from the current word form; family ranks remain family-level information.
- Give every recorded root, meaning, prefix and suffix its own wrapping token. Do not reintroduce a combined `able | ity` label. Preserve phrases and parenthetical qualifiers when separating values.
- When a result displays a word form different from its family name, put `Family: …` on its own secondary line.
- Keep phone typography compact: word 18, body 16, auxiliary labels and evidence tokens 14 CSS pixels; retain touch areas suitable for a phone.
- A screenshot of an applied state must use its current labels, including Highlight words and Currently shown. Distinguish a pending selection from the applied condition.
- Keep the website's five-step Find words and six-step Check a Text chapters, and the App's six-step chapters, as task-based flows. Do not restore the separate Save for the lesson step or duplicate Getting started/Word information tabs.
- New edits must preserve existing search input, text drafts and saved notes. Do not silently replace them with guide examples.

## First-use explanations and navigation

- The first lookup step teaches entering a word and Search. Introduce familiar forms in the result preview step: the searched word is retained alongside familiar forms. Explain version switching in the last browse step without repeating the definition.
- The Steps control below the chapter tabs opens all six named steps and marks the current one. Selecting a step closes the directory and shows that step from the top. Previous/Next, chapter continuation, close/resume and drafts must keep working.
- Check teaching order and each screenshot alongside the copy; passing functional tests alone does not establish that a novice teacher understands the guide.

## Visible highlighting tools

- Keep three compact choices visible: HK family ranks / colours, Word list / dotted underlines, Year reference / boxes. Use one choice sheet at a time; selecting closes it without applying. Only Highlight words applies all draft choices together.
- CPB100 is one choice in Word list. The three layers coexist; HK and US references are mutually exclusive within the year layer. Missing records do not match.
- Default to all rank colours and CPB100 underlines, with no year boxes. Plain text clears all layers; Restore defaults resets drafts and applied layers. Each layer also has a no-marks option.
- Compare with a word list starts at 95%. Selecting a comparison list changes statistics only. The outside-list action snapshots the target and changes only underlines, preserving rank and year settings.
- Currently shown reports applied settings and counts, counting repeats. Do not silently change applied marks when a menu choice or comparison target changes.
- Keep wording concise and controls bold. Do not restore the two removed long definition disclosures. Search results must visibly include related forms, not only the exact search hit.

## Operation wording review

- A screenshot illustrates a state, not a required detour. Do not tell teachers to return or repeat a search just to understand a table. Mention navigation only when needed for the task, with its starting state.
- Do not describe changing a selection as applying it. Highlight words applies a condition; Restore defaults resets all three layers.
- Resolve photo replacement or append before Check text. Use the button label pictured in the example, including its number when relevant.

## Photo entry

Keep Take photo and Choose image visible in a compact panel. Do not restore a disclosure. Use one short printed-English/privacy hint; show camera help only on failure. Cancelling selection is silent and preserves current photo, review and passage. Replacement still requires confirmation. Update all three photo guide images when their controls or typography change.

## Concise explanations

Define family ranks at the search results, then explain the specific numbers on the word card. Do not repeat the family-versus-form definition in later notes. Explain missing year records once per year step and use one overlapping-grade example. Keep the optional origins/feedback/report reminder short. A screenshot with one callout uses its screenshot heading, without a second callout heading. Preserve first-use Familiar forms, full list names/options, the year-source definitions and the single detailed 90/95/98 explanation.

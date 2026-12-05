# Quick guide content contract

## App132 reading-only guide navigation

Quick guide stays inside the guide until Close or Done. Do not add Try a word lookup, Try this passage or Continue with my text actions. Use one neutral Guide contents control with both chapters and their named steps; show the current chapter as plain text. Selecting a chapter step must not navigate the application or replace user input. Keep Previous/Next, chapter continuation, close/resume, screenshot enlargement and the list-explanation round trip. The backdrop must not dismiss the guide.

## Applied-control guide

Rank and list selections apply immediately and preserve reading position. Year reference lists US grades only. A year selection immediately changes only the box layer. US grades offer only/or later after a year is selected; no source selection or confirmation is required. US only includes records whose range contains the selected grade; or later also includes higher ranges. Missing records remain unboxed. Do not reintroduce a global apply button or a large Currently shown block.

The guide uses one continuous 95% example for the three compact controls and the marked passage. US Grade 3 shows the actual selection sheet followed by a close view of the resulting boxed word. Keep six steps per chapter; no extra disclosure. All source definitions, full list names, Familiar forms, photo entry and the concise-copy rules remain in force. Screenshots must match the applied values, not silently switch CPB100 to 95% between frames.


The App133 guide follows the approved Web157 wording (3 December 2026). The website is the wording reference for shared concepts, rather than a source of mobile screenshots or button paths.

- Reuse approved explanations of word forms and families, US grade references and textbook sources, family ranks, AWL, MSVL, the three percentage lists and familiar forms. Do not shorten them in a way that changes their meaning.
- Change only the controls and routes needed for the actual App interface. The App has no website column-header filters. Use its Word options, sorting and AI conditions.
- Use **word** for searching or tapping, **word form** for form-specific records, and **word family** for shared ranks. Reserve **variant spelling** for spelling variants.
- A list's source coverage target differs from the percentage of a new passage on that list. Neither measures pupils' comprehension or proves that they know a word.
- Familiar forms are word forms estimated to be relatively well known in general English. This is not a classroom vocabulary assessment. Versions may contain different families.
- Textbook examples provides exact-word source references, with verified title/unit/page only. Do not expose HK textbook years as learning levels, table fields, filters or highlight choices. US grade references are expected learning grades in the US context, based on first-language vocabulary research.
- Expand AWL, MSVL and CPB100 on first introduction. Bold actual controls, options and field names using the ** markers supported by WorkedExample.
- Explain 90%, 95% and 98% fully once, in Find words / Filter by word list. Passage comparison links there and provides a return button.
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
- Keep the website's five-step Find words and six-step Check a Text chapters, and the App's six-step chapters, as task-based flows. Do not restore the separate Save for the lesson step or duplicate Getting started/Word information tabs.
- New edits must preserve existing search input, text drafts and saved notes. Do not silently replace them with guide examples.

## First-use explanations and navigation

- The first lookup step teaches entering a word and Search. Introduce familiar forms in the result preview step: the searched word is retained alongside familiar forms. Explain version switching in the last browse step without repeating the definition.
- Check teaching order and each screenshot alongside the copy; passing functional tests alone does not establish that a novice teacher understands the guide.

## Visible highlighting tools

- Keep three compact choices visible: HK family ranks / colours, Word list / dotted underlines, Year reference / boxes. Use one choice sheet at a time. Rank and list choices apply immediately; year choices also apply immediately, while closing without choosing preserves the passage.
- CPB100 is one choice in Word list. The three layers coexist; Only US grade references are public year choices; HK textbook years are source references in Textbook examples. Missing records do not match.
- Default to all rank colours and CPB100 underlines, with no year boxes. Plain text clears all layers; Restore defaults resets drafts and applied layers. Each layer also has a no-marks option.
- Compare with a word list starts at 95%. Selecting a comparison list changes statistics only. The outside-list action snapshots the target and changes only underlines, preserving rank and year settings.
- Keep wording concise and controls bold. Do not restore the two removed long definition disclosures. Search results must visibly include related forms, not only the exact search hit.

## Operation wording review

- A screenshot illustrates a state, not a required detour. Do not tell teachers to return or repeat a search just to understand a table. Mention navigation only when needed for the task, with its starting state.
- Rank and list selection applies immediately. Choosing a year applies that condition immediately; Restore defaults resets all three layers.
- Resolve photo replacement or append before Check text. Use the button label pictured in the example, including its number when relevant.

## Photo entry

Keep Take photo and Choose image visible in a compact panel. Do not restore a disclosure. Use one short printed-English/privacy hint; show camera help only on failure. Cancelling selection is silent and preserves current photo, review and passage. Replacement still requires confirmation. Update all three photo guide images when their controls or typography change.

## Concise explanations

Define family ranks at the search results, then explain the specific numbers on the word card. Do not repeat the family-versus-form definition in later notes. Explain missing year records once per year step and use one overlapping-grade example. Keep the optional origins/feedback/report reminder short. A screenshot with one callout uses its screenshot heading, without a second callout heading. Preserve first-use Familiar forms, full list names/options, the year-source definitions and the single detailed 90/95/98 explanation.

## Meaning lookup and clear year requests

Use Meaning in Wiktionary ↗ under the current word identity. Look up the selected word form, never replace it with its family head. Open an external browser/tab and retain the passage, selected word and search. This is external meaning lookup, not embedded definitions or automatic sense selection. Show the same compact meaning illustration in both word-card guide routes without adding a step.

Decline HK textbook-year AI filters with a short explanation that textbook years are source records. Do not map them to US grades or silently drop them from a mixed request. Shared public guards must match the website. Keep review and confirmation for supported requests.

- Find words has one compact Word list filter above browsing results; Word options only controls the optional forms version. Download list is independent. Removing the word-list filter preserves sort. Exact word lookup remains available regardless of the browsing filter.

- US only/or later is shown only when a US grade is already active. Every visible year or range selection applies immediately; no pending year-range state. Web labels must remain associated with the actual direct-year select.

## Web162 / App138 textbook evidence

Textbook examples belongs in full word details and the related-forms guide. Resolve the exact selected form and family, never borrow another form’s sources. Missing evidence says No example available in this collection. Failed loading offers retry. Do not manufacture sample sentences or suggest that the sampled textbook record is the recommended learning year. Original research data and eight downloadable workbooks remain unchanged.

## Web165 alignment (APP139)

Use HK-ELE 90% list / HK-ELE 95% list / HK-ELE 98% list in choices, downloads, AI conditions and guide copy. Family badges keep their compact percentages under HK-ELE lists. Passage comparison keeps three compact percentage buttons under Compare with an HK-ELE list, with full accessible names. Introduce the Hong Kong collections and coverage targets in the first results step; explain teaching/reading uses together in Filter by word list. Preserve familiar forms at first use, six steps per chapter and neutral contents navigation. Shared word-card panels must remain identical. Never describe an unavailable control as an instruction.

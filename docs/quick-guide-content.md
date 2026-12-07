# Quick guide content contract

## App132 reading-only guide navigation

Quick guide stays inside the guide until Close or Done. Do not add Try a word lookup, Try this passage or Continue with my text actions. Use one neutral Guide contents control with both chapters and their named steps; show the current chapter as plain text. Selecting a chapter step must not navigate the application or replace user input. Keep Previous/Next, chapter continuation, close/resume, screenshot enlargement and the list-explanation round trip. The backdrop must not dismiss the guide.

## Applied-control guide

All three compact highlight controls allow checkbox multiselection. Changes apply immediately, but the sheet stays open. Done/backdrop/system-back only closes it and restores focus without scrolling. Use Word lists and US grade reference as the actual titles. US grades match any selected grade contained by the original record range; all matches use one brown box. No only/or later or global Apply button.

The guide keeps six steps per chapter. Show the three controls, a real CPB100 + AWL choice sheet, and the resulting solid segmented underlines. The grade example selects 3 and 6, then shows the boxed passage. Do not switch settings silently between the choice and result pictures. Keep the shared definitions, first-use Familiar forms and compact photo entry.

The App133 guide follows the approved Web157 wording (3 December 2026). The website is the wording reference for shared concepts, rather than a source of mobile screenshots or button paths.

- Reuse approved explanations of word forms and families, US grade references and textbook sources, family ranks, AWL, MSVL, the three percentage lists and familiar forms. Do not shorten them in a way that changes their meaning.
- Change only the controls and routes needed for the actual App interface. The App has no website column-header filters. Use its Word options, sorting and AI conditions.
- Use **word** for searching or tapping, **word form** for form-specific records, and **word family** for shared ranks. Reserve **variant spelling** for spelling variants.
- A list's source coverage target differs from the percentage of a new passage on that list. Neither measures pupils' comprehension or proves that they know a word.
- Familiar forms are word forms estimated to be relatively well known in general English. This is not a classroom vocabulary assessment. Versions may contain different families.
- Textbook examples shows verified original sentences for the exact selected form and family, with source title/unit/PDF page. When unavailable, say so and offer available source references. Do not expose HK textbook years as learning levels, table fields, filters or highlight choices. US grade references are expected learning grades in the US context, based on first-language vocabulary research.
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

- Keep three compact choices visible: HK family ranks / background colours, Word lists / solid coloured underlines, US grade reference / boxes. One sheet at a time; checkbox rows remain open while teachers make multiple selections. Changes apply immediately and Done closes. Do not add Apply or Cancel.
- OR within a category. Each layer stays independent. Multi-list membership uses fixed-colour segments in one underline, plus named legends and word-card matches. Union counts count each text occurrence once.
- Defaults: all six frequency bands, CPB100, no grades. Plain text clears all layers; Clear selection only clears the open category. Restore defaults resets all three.
- Comparison starts at HK-ELE 95%. Switching it changes statistics only. The outside-list action adds a fixed-target outside mark, preserving selected membership lists, frequency colours and boxes. A later outside action replaces the previous outside target.
- Related forms show two always-visible filter entries, US grade reference and AWL / MSVL. Filter all forms before batching, OR within a field and AND across fields. No record is not a menu choice; All includes missing records. Prefix every MSVL subject, place AWL and MSVL — Any subject first. Do not add a frequency filter to a single family.
- Keep wording concise and actual controls bold. Do not restore long definition disclosures or a redundant family-summary block.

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

- The shared website matching policy is used for multi-list and numeric US-grade highlights. The related-form filter uses the source’s original grade-range labels, as on the website.

## Web162 / App138 textbook evidence

Textbook examples belongs in full word details and the related-forms guide. Resolve the exact selected form and family, never borrow another form’s sources. Missing sentences say No verified sentence available for this word form. Failed loading offers retry. Do not manufacture sample sentences or suggest that the sampled textbook record is the recommended learning year. Original research data and eight downloadable workbooks remain unchanged.

## Web165 alignment (APP139)

Use HK-ELE 90% list / HK-ELE 95% list / HK-ELE 98% list in choices, downloads, AI conditions and guide copy. Family badges keep their compact percentages under HK-ELE lists. Passage comparison keeps three compact percentage buttons under Compare with an HK-ELE list, with full accessible names. Introduce the Hong Kong collections and coverage targets in the first results step; explain teaching/reading uses together in Filter by word list. Preserve familiar forms at first use, six steps per chapter and neutral contents navigation. Shared word-card panels must remain identical. Never describe an unavailable control as an instruction.


## APP141 novice reading order (2026-12-06)
- Keep six steps per chapter. First lookup teaches the action, not list theory.
- At first percentage badge, use the HK-ELE 95% list / 95 in 100 example, briefly identify the Hong Kong coverage target. The four collections, repeated counting and detailed 90/95/98 purposes stay in Filter by word list.
- Check a text can be entered independently: explain CPB100 and AWL at the first example selection, and briefly explain the HK-ELE 95% target alongside the other options; do not assume Find words has been read.
- Start Open a word in context with the passage-to-card action before screenshots. Show related word forms before their filters, in both chapters. Explain OR within / AND across the two filters only beside those filters.
- Outside-family badges read Outside HK-ELE lists. Do not rename Full database where it actually means the full data scope.
- Highlight choice counts name their units (bands/lists/grades), with singular/plural words. Screenshot counts must match the current UI.
- Use smaller rank numbers instead of lower ranks. Keep AWL membership explanation concise; construction detail lives in About HK-ELE → Academic Word List background.


## APP143: novice walkthrough alignment with Web169

- Keep six steps in each chapter. Search results explain the badge and Familiar forms at first use; word-list purposes and word-form version actions remain in their respective later steps. Back to word list is optional at results, not a prerequisite to opening a word card.
- In the word-card example keep stressed selected while reading its fields, related forms, filters and textbook sentence. The related-form picture compares stress (Grades 6–7); opening another member is an optional action after the explanation. Reuse shared panels verbatim in both chapters.
- Root meanings are historical root meanings; modern word meanings use Wiktionary. Do not reintroduce the removed HK textbook-year teaching/highlighting category. The old check-context image with First seen in P5 or later has been replaced from the real UI.
- Check a text explicitly demonstrates CPB100 + AWL followed by Grade 3 + Grade 6. All following passage and context images must preserve those choices. A two-colour underline is a conditional rule, not a claim that this passage has a word in both CPB100 and AWL.
- Keep phone-specific Done and immediate application. Crop the real scrollable grade menu around Grade 3–6, including title/status/Done, without hiding or rearranging options in the UI. Include Edit text with the compact highlighting controls.
- Photo input is a separate example; the main walkthrough returns to the short stressed passage. Readability explicitly uses another longer passage. The understanding-versus-coverage distinction belongs at passage comparison, not in every grade or list definition.
- New guide figures are captured from the current functional UI; measure markers again and verify every figure at 320/390/430 widths. Keep current homepage, consent, database, downloads, AI and all operational functions unchanged.


## APP144 novice review

Use “Plain text removes all marks”, never “clears everything”: the passage is preserved. Clear filters clears selections, not the controls themselves. Define US grade references using expected learning in US schools; do not define reference with reference. A directly accessed grade step starts by naming the US grade reference entry. Context-card labels follow the visible top-to-bottom order: context, Add, occurrences. In your text may show surrounding sentences, not only a single sentence. Keep all twelve steps and all29 screenshots; no additional panels or disclosures.

## APP145 teacher-input counting scope

The paste step briefly explains that Chinese and other non-Latin text is preserved but not counted. Show the scope reminder only when such text is present. Joined Latin/non-Latin forms require spacing before analysis; do not silently match fragments. Unknown English and unclear Latin forms remain in the denominator. This is script filtering, not automatic language identification. Mixed-script passages have no readability score; ask for the English passage on its own. Research cleaning and the strict legacy scanner are unchanged. Existing English-only guide images remain accurate.


## APP146 full-guide copy and layout review

Keep 6+6 steps, all29 real screenshots and their marker coordinates. Phone callouts remain single-column natural-height cards; do not copy the website's multi-column layout. Put the one screenshot-enlargement hint before the first image, so it is discoverable before a long page has been read. Do not add repeat hints under every image.
Read search results before prompting the next word-card action: the step intro describes the visible results, and the matching callout explains how to open stressed. Keep first-use family/list-badge/Familiar forms definitions and the detailed list purposes in their existing steps.
In Check a text, explain word families at the first frequency-band control and MSVL when first offered, because teachers can start with this chapter. Keep the full selectable list names and the HK-ELE target versus passage match distinction. Shared word-card panels remain identical between chapters; full AWL/MSVL headings need not be repeated in the following sentence. Use start/end instead of undefined base when explaining prefix/suffix. Keep immediate selection and Done, independent layers, grade-range matching and verified textbook context.

## APP147 product-readiness closeout

Preserve the APP146 wording, 6+6 steps and 29 figures. The reader uses one Your text heading, with Edit text beside the count. Highlight choices stay visible: three columns normally, natural-height rows on narrow displays or at large text sizes. Recapture check-highlights and check-us-result from the real reader, with the same CPB100+AWL / Grade3+6 example.

For a card opened from a passage, show In your text immediately after the identity/meaning, followed by Add to selected words and View all occurrences. Detailed fields follow. Recapture check-context and keep markers in context/Add/occurrences order. Cards opened from Find words retain their established field order.

Browser Back closes the top modal or returns to the card's source; Forward restores the card. Page state stays in memory, not in URLs or automatic passage storage. A browser-controlled leave/refresh warning protects unsaved session work. Selected words exposes Remove directly and retains Undo last change. Typo candidates come only from verified word-form records and require an explicit tap; never silently replace a query. Do not add a new guide step for these familiar controls or restore homepage saved-word promotion.


## Independent guide window
The guide header includes “Open guide in a new window”. It opens the same chapter and step using the shared guide content, without transferring classroom text or search state. Independent guide pages support chapter/step navigation and refresh. Keep this entry separate from practice actions; do not remove it when simplifying guide navigation. Browser settings determine whether a tab or window opens.

# Changelog

Every schema version, newest first, with whether it breaks documents of the previous version ([VERSIONING.md](VERSIONING.md), OR-VER-010). The date is when the version became current in Open Resource. The same list is machine-readable in [versions.json](versions.json).

## 0.16.1 (2026-12-08, tagged 2026-12-08)

- `renameLetters` may be a map in place of `true`, `{ "a": ["l"], "b": ["w"] }`, from letters of the key to the letters kept for each. A kept letter stands for that one only, in either case, so "the length is double the width" written `w=2l` is wrong for a length `a` and a width `b`. A letter on no list is free. Additive: a new form of an existing optional field, on a group and on a blank, with a conformance document. blocks/tiles.md.
- Readers draw a picture's saved crop on the web, on the printed page and in Word, as slides did. No change to a document.

## 0.16.0 (2026-12-08, tagged 2026-12-08) · breaking

- Breaking: a true or false tile no longer carries `options.justification`, the reasons to choose from with `correctWhen` on each. A justification is a second part of the question: the true or false tile as part "a", then an `options` tile of variant `single` holding the reasons as part "b", keyed with the right reason like any other multiple choice. It was one question stored two ways, and readers drew and marked the two differently.
- The 0.15 to 0.16 migration converts a document. The reasons become a `single` tile after the true or false tile, keyed with the one reason that was `correctWhen` its answer and left without a key where there was none or more than one. A text tile reading "True or false?" goes before the true or false tile and one reading "Justify your answer" before the reasons, each left out where the block already says so. The two are lettered "a" and "b" where the question had no parts and nothing else in it is marked. A pinned slide grid shares the tile's bands between the tiles, or is dropped for a stack where the tile is too short; a pair or over template counts the new tiles in the tile's group and any other template becomes a stack. Beats that reveal or hide the whole tile do the same to the new tiles, and `elements[].field` paths follow their tiles.
- Model contracts updated in place, no version bump (OR-VER-064): the text annotator, `text/annotator@1`, is published; the area model draws and marks a multiplication grid of surds.
- 0.15.2 was current in Open Resource and was never tagged (OR-VER-071): its schemas and its entry below are first published with this version, and describe what it adds to 0.15.1.

## 0.15.2 (2026-12-07)

- A model tile answered by selecting regions may carry `marking.runs`, the key of a search grid such as a number search: one entry for each thing to find, listing every run of region ids that spells it, `{ "correctAnswer": ["c0r0", "c1r0", "c2r0"], "runs": [[["c0r0", "c1r0", "c2r0"], ["c2r3", "c1r3", "c0r3"]]] }`. A selection is right when it is exactly one run for each entry and nothing else, so an answer that sits in the grid more than once is right at any place. `correctAnswer` stays one such selection, the one a reveal shows. Additive: a new optional marking field, with conformance documents for the key and for an answer shown that the runs refuse. blocks/tiles.md.
- A group of math blanks, or one math blank, may carry `renameLetters: true` where the question names no letters: `{ "blanks": ["b1", "b2"], "anyOrder": true, "renameLetters": true }`. The answers are right when one one-to-one map of their letters onto the key's makes them right together. A `oneOf` beside it lists whole sets of LaTeX forms, a pair in pounds and a pair in pence, and the answers match one row. Additive: a new optional group field and a new optional blank field, with conformance documents for both and for keys that are no row. blocks/tiles.md.
- A key that uses e or i as a letter, `7e+7f=0` or `i=2w`, is read as it is in any other letter: `7f+7e=0` is right for the first. No change to a document.
- Model contracts updated in place, no version bump (OR-VER-064): number grid takes a decimal point alone in a cell of `values`, drawn and with no value, as a number search prints one.

## 0.15.1 (2026-12-07, tagged 2026-12-07)

- A blank's key may be a list of precision keys, `[{ "values": ["49.5"], "sf": 3 }, { "values": ["49.495"], "sf": 5 }]`: an answer is right when it is right at any one of them, and the first is the one shown as the answer. A list with a precision key in it holds precision keys only. Additive: a new form of an existing key. blocks/tiles.md.
- The count of questions is as 0.15.0's entry gives it: one count through the resource, in a set or out of one, and after a set that starts again the count goes on from where it stood before the set. That wording was completed after 0.15.0 became current. No shape changed.
- 0.14.2 and 0.15.0 were current in Open Resource and were never tagged (OR-VER-071). This is the first published version since 0.14.1: the entries for 0.15.0 and 0.14.2 below describe what it adds to 0.14.1, the 0.14 to 0.15 migration included.
- Model contracts updated in place, no version bump (OR-VER-064): sample space grid takes `rows.hidden` and `cols.hidden`, the headers the pupil types, `cells[].given`, a cell printed on a grid whose values are otherwise left out, and `show.bracketNegatives`; coordinate grid's line target takes `within`, how far off a line drawn by eye may be across the window.

## 0.15.0 (2026-12-07) · breaking

- Breaking: a question's number and the set it belongs to are fields of the block, `number` and `set`. They were read out of its `heading` by the wording ("Question 3", "Task A"); a `heading` is now a title, shown as written. `set` is a name, shared by the question blocks of one section that follow each other; `number` is a whole number from 1, the question's number as its source gives it. Both sit on a block with `role: "question"` only.
- A reader counts a question that carries no `number`: through the whole resource, in a set or out of one, and on from a given number, so a set starts again at 1 where its first question is given 1. After a set that starts again, the count goes on from where it stood before the set. A question alone in its set shows the set's name and no number. SCHEMA.md, Question sets and numbers.
- The 0.14 to 0.15 migration converts a document: on a question block, a heading that is only a position becomes `number`, one that names a set becomes `set`, one that does both becomes both, and the heading is removed. Any other heading stays a title.

## 0.14.2 (2026-12-05)

- A `link` mark may point at a resource or a block instead of a web address: `link.resourceId`, and optionally `link.blockId`, the block's key in that resource's `blocks`; such a link has no `href`. A web link may carry `link.previewTitle` and `link.previewImage`, the page's title and the address of a stored copy of its picture, written when the link is made. A reader draws a link to a resource or block only where its reader can open the target, and plain text otherwise. Additive: new optional attributes on an existing mark, whose `attrs` were already open, with a conformance document for the three kinds of link.
- A table may carry `wordBank`, the words its answer cells are filled from, in the shape a `gaps` tile's word bank has: each entry a rich-text document, never saying which cell it fits. It prints with the table as a gaps bank prints with its cloze. Additive: a new optional table field, with conformance documents for the bank and for a bank that is not a list.
- A multi-select may take any one of several exact sets: an `options` tile of variant `multi` may carry one `marking.groups` entry with `oneOf` alone, its rows sets of option ids, `{ "oneOf": [["l2", "l3", "l4"], ["l2", "l3", "l4", "l5"]] }`. `correctAnswer` stays one set, the one a reveal shows, and is one of the rows. Additive: a new row shape on an existing optional field, with conformance documents for the sets and for a key that is none of them.
- A blank's key may be a rounding key, `{ "value": "-0.7752551286", "minDp": 2 }` or with `minSf`: an answer is right when it equals the exact value rounded to a precision of at least that many decimal places or significant figures. `centres` adds other exact values and `exemplar` is the answer shown. It marks a calculator answer without a band that takes wrong finer values or a list that stops short of the display. Additive: a key value shape the runtime validator checks, with conformance documents for the key on typed and math blanks and for an exemplar the key refuses.
- A `marking.groups` relation may hold letters, `7(x-3)+y(x-3)-x+3=({b1})({b2})`, and is then true for every value of them. A related blank may carry an open key, `{ "open": true, "exemplar": "6+y" }`, and is marked by the relations alone, so every fill that makes the line true is right; an empty blank and a copy of a printed side are not. Additive: a wider reading of an existing field and a key value shape the runtime validator checks, with conformance documents for an open line and for an open blank no relation names.
- A set key may carry `"choose": "any"`: one or more of its members named in a sentence, in any order and with any joining words, where any other word fails the answer. Additive: a new value of an existing key field the runtime validator checks, with conformance documents for the key and for a member that is a tuple.
- A pupil's `≈`, `≅` or `~` before a value reads as `=` does where the question prints the name or leaves the box bare, and one full stop after an answer in maths is ignored.
- A `gaps` blank may name a `unit` the pupil may type with the answer, where a figure prints it and the blank does not. A set key with `"choose": "any"` may list `words`, the question's own words, which an answer in a sentence may use. Additive: a new optional blank field and a new optional key field, with conformance documents for both and for a word that denies.
- A blank's key may be a primes key, `{ "primes": "2^5\\times3^2" }`, which takes any product of primes equal to the number, or a working key, `{ "working": "500", "from": ["60"], "exemplar": "60 ÷ 0.12" }`, which takes any correct calculation that gives the value and uses the numbers in `from`. A change key's `percent` may be a rounding key. An open key may carry `"letters": true`, which refuses a plain number. Additive: key value shapes the runtime validator checks, with conformance documents for all four, for a primes key that holds a composite and for a working key whose exemplar is not a calculation.
- Readings widened, with no change to a document: `5x - 4 = y` in a blank printed `y =`; `\sin\theta\times h` for `h\sin\theta`; a × between two brackets; a Greek letter as a printed name; "percent" and "per cent" for %; a curly apostrophe; `.004`; a fraction typed as one character; `10^{10}` where a rounding key asks for no form.
- A rounding key's `value` and `centres` may hold an exact expression, `3 + √5`, `13 sin 40°` or `\frac{25\pi}{3}`, which the marker works out and rounds once, so no digits are stored. Decimals, fractions and standard form read as before. Additive: a wider reading of an existing string, with conformance documents for expressions and for one with no value.
- A recurring decimal in a key or an answer is read in every writing (a dot, a line or brackets on the group, an ellipsis after two repeats, "recurring"), and matches as the number it stands for.
- A decimal no longer matches a key holding a root because it agrees with it to a calculator's display: `0.8660254038` is wrong for `\frac{\sqrt{3}}{2}`.
- Model contracts updated in place, no version bump (OR-VER-064): number line takes `ticks.labels[].slot`, an answer box under a tick, with the `fill-derived` response mode, `ticks.unitValue`, what one unit of the line is worth (`"\\sqrt{2}"`), and `ends: "bar"`; circle parts takes `sameScaleAs`, the other circles and sectors a figure is drawn to scale with; orthographic views takes `anyWayRound` on a drawn plan or side elevation, which then passes turned or as its mirror image. Labels on the number line, the coordinate grid and the area model are set as maths.

## 0.14.1 (2026-12-03, tagged 2026-12-03)

- A table cell may be answered with ticks alone: `{ "id", "gap": true, "choice": "tick" }`, a box the pupil ticks or leaves blank, keyed `true` (ticked) or `false` (left blank). A blank box is an answer, so a task that asks only for ticks marks a box rightly left blank as right. Additive: a new value of the cell's `choice`, with conformance documents for the cell and for a key that is not a boolean.
- OR-VER-071 records that 0.13.0 was current in Open Resource but never tagged: its schemas and changelog entry were first published with 0.14.0.

## 0.14.0 (2026-12-02, tagged 2026-12-03) · breaking

- Breaking: the one block type is `tiles`; it was `bento`. The content schema is `tiles-content.schema.json` and the block is documented in `blocks/tiles.md`. Earlier versions keep their file names under `schemas/<version>/`.
- Breaking: a tile no longer carries `cell`. The block's content has `layout`, with at least one of `template`, a named layout template stored as `{ id, version, arrangement, params? }`, and `slide`, a pinned slide grid `{ [tileId]: { col, row, w, h } }`. The order of `tiles` is the reading order on every surface; a reader that does not know a template draws its `arrangement`.
- The 0.13 to 0.14 migration converts a document: each block's type becomes `tiles`, and each tile's `cell` moves to `layout.slide` under the tile's id. Conformance documents for a templated block and for a block with no layout.
- An ordering may be an unmarked ranking (`mode: "none"`), may let neighbouring items in the key go either way (`marking.ties`), and may show an item already placed (`given`). A pairs or sort tile may show a pair or an item already placed (`given`), and a sort may let an item sit in several groups (`reuse`). A `marking.groups` entry of pairs may carry `anyOrderWithin`. Additive, with conformance documents.
- Any tile the pupil answers on may carry `response`, room to work on paper; `response.lines` runs to 60, and `paper` and `grid` say what the space is drawn on. An unmarked `text` or `working` tile may carry one. A table cell may state its height with `lines`. A part may be numbered as its source prints it: a letter, a roman numeral, a number or a capital. A working may switch relation alignment off with `align`. Additive, with conformance documents.
- A multiples key may state a ratio, `{ "multiples": "1:3:6", "integer": true }`: any ratio equal to it, part for part, by a positive factor. Key forms and answers may hold square roots of whole numbers, read exactly. Additive: a key value shape the runtime validator checks.
- A table cell may be answered with a tick or a cross: `{ "id", "gap": true, "choice": "tick-cross" }`, keyed `true` (tick) or `false` (cross). Additive: a new optional cell field, with conformance documents for the cell and for a key that is not a boolean.
- A `marking.groups` entry of blanks may carry `oneOf`, rows of accepted words with one list per blank: the blanks must match one row together, the key for open naming read against a list. Additive: a new optional group field, with conformance documents for the group and for slot keys that are not one row's words.
- A pattern key whose every letter is a hole (a number template, `a(b\sqrt{3}+c)`, `p-q`) is read by its written shape: one written number in each hole, terms in any order, an implied 1 allowed. It may carry `equals`, an exact value the answer must also have ("in the form a(b√3 + c)"), and may sit on a typed or math blank. Hole constraints gain the strict bounds `gt` and `lt`. Templates naming other letters (`y=3x+c`) read as before. Additive: key value shapes the runtime validator checks, with conformance documents for the keys and for an exemplar not in its form.
- A `marking.groups` entry of blanks or pairs may carry `relations`, equations over its slots written `{id}`, each true exactly when the pupil's values are put in: `["({b1}-{b2}\\sqrt{11})({b3}+{b4}\\sqrt{11})=1", "{b1}={b3}"]`. `sum` stays, and is the relation `{b1}+{b2}=n`. Additive: a new optional group field, with conformance documents for relations on blanks and on pairs and for a relation naming a slot outside its group.
- A blank may be placed inside the maths: `\gap{id}` in a math node of a `gaps` template (`\frac{\gap{b1}+1}{2}=\gap{b2}`), declared once in `blanks` and keyed per id like any blank, answered in maths. Every blank is placed exactly once, as a gap node or as `\gap{id}`; `\gap` is never in a stem or plain text. Print, slides and Word draw an empty box, one width per tile; the reveal is the key, boxed. A table cell may be `{ "id", "gap": true, "input": "math" }`, answered in maths. This gives a math string a meaning a reader on 0.12 does not know, so it ships in a minor, never as a patch. Conformance documents for slots and math cells, for a blank placed twice and for `\gap` in a stem.
- A marked model tile may take the response mode `place-pieces`: pieces put from a tray onto named spots on the figure (copies of a shape into an outline, labels into regions, algebra tiles into the gaps on a mat). The model names its gesture, and the gesture fixes the key: `{ "derived": true }` where the figure holds its own truth, a map from target to label (or labels) where it does not, with the labels on the tile as `tokens`. Nothing may be left loose on the figure. Print and slides pose the figure with nothing placed, so the question's explanation must hold the completed figure. Additive: a wider response-mode enum and a new optional tile field, with conformance documents for the mode and for a key of the wrong kind.
- Model contracts updated in place, no version bump (OR-VER-064): algebra tiles take the `place-pieces` response mode on a part-built rectangle, the pupil adding the tiles the mat leaves out.
- Model contracts updated in place, no version bump (OR-VER-064): area grid takes region ids (`shapes[].id`), unshaded regions (`shapes[].fill: "none"`), up to 16 shapes, and the `place-pieces` response mode: the pupil puts the tile's `tokens` into the regions, keyed by region id. A key naming a region the figure lacks, or a posed region that prints its label, is refused; print and Word list the labels under the instruction.
- Model contracts updated in place, no version bump (OR-VER-064): similar shapes takes `tiling` on the disjoint pair (shape B at its true size cut into k² copies of shape A: every copy, only those across it, or none), `sides[].arrow` and `dimensionArrows`, a name inside and a note under each shape, `fill: "neutral"`, and the `place-pieces` response mode: the pupil fills the empty enlargement with copies of shape A, keyed `{ "derived": true }`. A posed figure that draws its copies, or has no tiling, is refused; a tiling that is not on a triangle or parallelogram with a whole scale factor from 2 to 6 is refused when the figure is written. Conformance documents for the empty enlargement and for one that draws its copies.
- Model contracts updated in place, no version bump (OR-VER-064): bar model takes picture cells and indented bars; number grid takes rows of maths cells (`values`) in place of `start` and `end`, an `integer` rule, lettered `arrows` outside its edges, cells addressed by `row` and `col`, and the `select-region` response mode (cell ids `c<col>r<row>`).
- Model contracts updated in place, no version bump (OR-VER-064): time series and frequency polygon take `axes.showNumbers: "pupil"`, the pupil's own scale, with `axes.xLabelKeys` and `axes.yLabelKeys`. Every surface draws the axes with a short tick where each number goes and no numbers or titles; on a `place-derived` tile the pupil types a number at each tick and a title for each axis, then plots. The observation gains a cell per slot (`x#0`, `y#2`, `x#title`): a number is right when its axis's numbers rise in equal steps and hold every value, a title when it holds a key word, and each placed point is read through the pupil's numbers. Time series also takes `axes.showNumbers: false`, numbers hidden and never armed.
- Model contracts updated in place, no version bump (OR-VER-064): solid and prism take the 3-D marks. A point is named (a cuboid's `b1` to `t4`, a prism's `f0` and `k0` corners, a printed letter), fixed (`[w, d, z]`, or `[x, y, along]` on a prism) or derived (`{ centre }`, `{ mid }`, `{ foot }`, `{ along, t }`); on them sit `points`, `segments`, `angles` (the value derived from the solid), `rightAngles`, `dimensions` (a derived or written length on a dimension arrow), `dimensionArrows`, lettered `viewArrows` (front, side, and plan from above), `show.hiddenEdges: "solid"` (every edge solid), `show.vertexDots`, `show.rightAngles: false`, and `false` for a label (the line drawn, its length withheld). Prism also takes `split`, parts of the cross-section whose seams are drawn through the solid. A point the solid does not have, or a part outside the cross-section, is refused when the figure is written.
- Model contracts added and updated in place, no version bump (OR-VER-064); `models/catalogue.json` lists every model and version.

## 0.13.0 (2026-10-27) · breaking

- Breaking: a `gaps` tile's `template` is a rich-text document, like every other text field, with an inline node `{ "type": "gap", "attrs": { "id" } }` where each blank sits. Mathematics beside a blank is a math node, marks are marks, and the cloze may run to several paragraphs. Every blank is placed exactly once, inside a paragraph. Each `wordBank` entry is a rich-text document too. Before, the template was an array of plain-text runs and blanks and word-bank entries were strings.
- The 0.12 to 0.13 migration converts a document: each text run becomes text nodes (`**bold**` and `*italic*` written in a run become marks), each blank a gap node, each word-bank string a one-paragraph document. Conformance documents for the new shape, for a blank left unplaced, and for the old array.
- OR-VER-011 says that giving a definition to a key the schema left undefined is additive. `teacherTips`, a root list the documents already carried, is documented in SCHEMA.md.
- A `text` tile may carry `annotations`, notes on its own words: `[{ id, text }]`. The words a note is about carry a highlight or underline mark whose `annotation` attribute names it; every note is named by a mark and every named note is listed. A beat op may reveal one note with `annotation`. Additive.

## 0.12.4 (2026-10-27, tagged 2026-10-27)

- OR-VER-020 and OR-VER-040 say where unknown and `x-` fields may live: on the envelope, in `meta` and on a block. Block content is closed, as the schemas have always had it. A conformance document for each side.
- `altText` on an image is optional, as the schema always had it; SCHEMA.md said otherwise.
- Model contracts updated in place, no version bump (OR-VER-064): new optional parameters on algebra tiles, area model, circle theorems, coordinate grid and triangle.

## 0.12.3 (2026-10-27, tagged 2026-10-27)

- The migration chain states its scope: documents made of `bento` blocks, which is every document since July 2026. A document carrying retired block types is reported as `unsupported`, with the types named, and left as it is. No shape changed.

## 0.12.2 (2026-10-26, tagged 2026-10-26)

- Every description in `bento-content.schema.json` rewritten for a reader; the shape is unchanged.
- Model contracts carry response modes, the params schema without prose, and example paramsets; the guidance text written for Open Resource's authoring agent is no longer published.
- `meta.schemaVersion` must be a string with nothing around it; `null` and padding are refused, with conformance documents for each.
- `migrate()` reports `current`, `migrated`, `newer` or `unknown`, and the chain checks every step at load.
- OR-VER-075: between releases a push changes documentation only. The 0.12.0 entry corrected to what its tag holds.

## 0.12.1 (2026-10-26, tagged 2026-10-26)

- The resource's own edition on `meta`: `version`, `status`, `supersedes`, `derivedFrom`, `dateModified`. All optional.
- This changelog, versions.json, `schemas/<version>/` directories with versioned `$id`s, `schemas/index.json` with digests, GitHub Pages serving them, and `PROVENANCE.json`.
- `models/catalogue.json` lists every published model and version; one contract document per current version.
- The migration chain under `migrations/` with a fixture per step; the conformance corpus under `conformance/` with a runner; `scripts/check.mjs` and its workflow.
- OR-VER-061 and OR-VER-064 restated: only a breaking change bumps a model version, and a version may start accepting a correct answer it refused. OR-VER-073 (releases are tags with notes) and OR-VER-074 (provenance) added.

## 0.12.0 (2026-08-02, tagged 2026-10-26) · breaking

- Registry content is never duplicated: a block that restated an objective, keyword, misconception or assumed-knowledge entry becomes a projection block with the matching role; `meta.*Ids` are pointers, not copies. Migration from 0.11.
- `layered-diagram` and `labelling` tile kinds retired; a labelled figure is a `model` tile. No migration.
- Declared block roles on the envelope, including `assumed-knowledge`, `misconceptions` and `teacher-tips`.
- Multi-block questions share a `question` group id.
- Response modes `construct-region`, `run-sheet`, `run-statement`, `run-figure`.
- Semver in `meta.schemaVersion`; VERSIONING.md; tiptap schema under `schemas/`.
- Published under the 0.11 label from 2026-08-02 until the tag. The tag was cut before this changelog, versions.json, the versioned `$id`s and `schemas/0.12.0/` existed; they were added to the repository between the tag and 0.12.1, and the 0.12.0 schema files were re-published under `schemas/0.12.0/` with versioned `$id`s and the same shape.

## 0.11.0 (2026-06-07)

- The artefact is a resource, not a lesson. No stored field moved; the migration is the identity.
- First public publication, 2026-06-08.
- June to July 2026, under this label and without a version change: seventeen block types became the one `bento` type with tile kinds; questions became markable tiles; groups were retired. Under OR-VER-010 each of those would now take a new minor. The migration chain does not cover documents from before this consolidation; it reports them as unsupported.

## 0.10.0 (2026-05-28) · breaking

- `keyLearningPoints[]` merged into `objectives[]` and removed; `meta.klpIds` became `meta.objectiveIds`.
- `pupilLessonOutcome` removed.
- Prose blocks realising an objective or assumed-knowledge entry promoted to first-class types (later folded into roles). Migration from 0.9.

## 0.9.0 (2026-04-29)

- First versioned shape: seventeen block types in three families, typed groups, a key-learning-points registry beside objectives. Still read and migrated on load.

# Open Resource schema v0.16.1

A data model for educational resources.

## The shape

```ts
{
  id: string,
  type: 'resource',
  title: string,
  description?: string,

  blocks:   { [blockId]:  Block },
  sections: { [sectionId]: Section },
  sequence: SectionId[],

  objectives:       Objective[],
  keywords:         Keyword[],
  misconceptions:   Misconception[],
  assumedKnowledge: AssumedKnowledge[],
  teacherTips:      TeacherTip[],

  meta: {
    schemaVersion: '0.16.1',
    credits?: string,       // optional provenance line for the resource as a whole
    version?: number,       // the resource's own edition, from 1 — see Editions
    status?: 'draft' | 'published' | 'retired',
    supersedes?: string,    // id of the edition this one replaces
    derivedFrom?: string,   // id of the resource this one was adapted from
    dateModified?: string   // ISO 8601
  }
}
```

A resource is a flat dictionary of blocks and sections referenced by id. The top-level `sequence` carries section ids in order. Resource-level lists (objectives, keywords, misconceptions, prior knowledge, teacher tips) live at the root. `meta.credits` is an optional human-readable source line ("Contains questions from …"); finer-grained provenance lives per block at `meta.attribution` (see [Blocks](#blocks)).

`meta.schemaVersion` names the schema version the document is shaped to. What a version promises, what counts as a breaking change, and what readers and writers must do are set out in [VERSIONING.md](VERSIONING.md).

The other `meta` fields above are the resource's own **edition**: the schema version says how to read a document, the edition says which document it is. `version` counts the author's editions from 1, `status` is the edition's state, `supersedes` names the edition it replaces, `derivedFrom` names the resource it was adapted from, and `dateModified` is when it last changed. All are optional. In documents Open Resource serves, `derivedFrom` is set for an adaptation and `dateModified` is the time of the last save (OR-VER-082).

## Sections

A section is one phase of a lesson. Its `type` is a hint, not a rule — it shapes how the lesson is authored and displayed, but doesn't change what the content means. The six types cover the usual stages of a lesson:

- `intro`: opening — introduction, learning outcome, glossary.
- `retrieval`: activates prior knowledge.
- `learning-cycle`: a full teach → check → practice arc on one sub-topic.
- `activity`: extended practice or investigation; no new teaching.
- `assessment`: standalone summative phase, separate from any learning cycle.
- `plenary`: closing — summary and reflection.

```ts
{
  id: string,
  type: 'intro' | 'retrieval' | 'learning-cycle' | 'activity' | 'assessment' | 'plenary',
  heading: string,
  sequence: BlockId[]
}
```

A section's `sequence` carries the ids of the blocks that make up that phase, in order.

## Blocks

A block is the atomic content unit: a collection of **tiles** — prose, workings, figures, tables, dialogue, collections, question interactions — with an optional click-through reveal timeline. The block's `layout` arranges the tiles: a layout template that every surface draws its own way (columns side by side where there is room for them, stacked in list order where there is not), a slide grid pinned by hand, or both. Tiles carry content only, and list order is reading order on every surface, so a resource never depends on a minimum viewport. A single paragraph is a block with one text tile; a question is a block with a markable tile.

```ts
{
  id: string,
  type: 'tiles',         // fixed — a format discriminator, not a choice
  role?: 'question' | 'worked-example' | 'key-point' | 'objectives' | 'glossary'
        | 'assumed-knowledge' | 'misconceptions' | 'teacher-tips',
  heading?: string,      // a title, shown as written
  set?: string,          // on a question: the set it belongs to (see Question sets and numbers)
  number?: number,       // on a question: its number as its source gives it
  question?: string,     // question-group id — see Multi-block questions
  content: object,       // blocks/tiles.md
  meta?: object          // optional provenance metadata — see below
}
```

See [blocks/tiles.md](blocks/tiles.md) for the tile catalogue and content shape. A markable tile carries `marking` (how it's scored), and any block may carry an `explanation` (block-id refs to the revealed worked answer) — see [Marking](#marking) below and [blocks/tiles.md](blocks/tiles.md).

`role` declares the block's pedagogical register; absent means plain content. `question` is a posed or auto-marked task — it drives assessment extraction, quiz mode, answer withholding, and question numbering. `worked-example` is a modelled solution the pupil reads; it may carry marking (an inline check) but never enters assessment. `key-point` is a callout (a definition, a theorem statement). `objectives` and `glossary` are projection blocks — they carry no tiles and render the resource-level registries where they sit; an optional `content.projection.ids` selects a subset of entries. The role is declared, not derived: a block with a marked tile or `explanation` refs must be flagged `question` (or `worked-example`), and validation enforces the tie.

### Multi-block questions

The usual multi-part question is ONE block whose tiles carry `part` tags (`'a'`, `'b'`, …) — see [blocks/tiles.md](blocks/tiles.md). When one source question is too large for a single block (each part needs a whole slide, say), it may span several blocks instead: every member carries the SAME `question` value (a group id such as `"q3"`), `role: 'question'`, and the members sit contiguously in their section's `sequence`. Part letters stay on tiles, never in the group id.

Surfaces then treat the group as one question: it takes one number, renders one summed "(Total for question: …)" line (after the last member), folds to one answers-key entry, and continuation members suppress their repeated `heading`. Worked-answer `explanation` refs stay wherever they were authored — conventionally on the last member for a combined solution, or per member for per-part solutions. Validation requires members to be contiguous and warns on a single-member group (a single-block question simply omits the field).

### Question sets and numbers

A question says where it stands among the questions in two fields of its own. Neither is written in `heading`, which is a title and is shown as written.

`set` names the set a question belongs to, such as `"Task A"` or `"Exit quiz"`. The question blocks of one section that follow each other with the same `set` are one set, whatever other blocks sit between them. A reader shows the name once, at the head of the set.

`number` is the question's number as its source gives it, a whole number from 1. Most questions carry none and are counted:

- Questions are counted through the whole resource, from 1, in a set or out of one.
- A given `number` wins, and the count goes on from it. So a sheet that numbers each task from 1 keeps its numbers, a sheet with a question left out keeps its own, and a set starts again at 1 where its first question is given 1.
- A set that starts again, its first question given a `number` the count has already reached, is numbered apart. After it the count goes on from where it stood before the set, so the questions after a set that starts again at 1 are not numbered back from 4.
- A question alone in its set, with no `number`, is known by the set's name: it shows no number and the count passes over it.

Every surface names a question the same way: "Question 3" for a question in no set, "Task A, question 2" in a set, "Task B" for one alone in its set. The members of a multi-block question share one number, and the first member's `set` and `number` speak for the group. Both fields are valid on a block with `role: 'question'` only.

`meta` is optional provenance metadata. The one defined sub-shape is `meta.attribution` — where the block's content came from and under what licence (see the pythagoras example, whose question blocks each carry one):

```ts
type Attribution = {
  source: string,        // the publishing site or body
  work: string,          // the specific work the content is drawn from
  sourceUrl?: string,
  author?: string,
  licence: string,       // licence identifier, e.g. 'CC-BY-SA-4.0'
  licenceUrl?: string,
  changes?: string       // how the content was adapted
}
```

## Rich text

Every text-bearing field on a block or registry entry stores a [TipTap](https://tiptap.dev) JSON document. Inline styling (bold, italic, colour, subscript, superscript, links) survives between authoring surfaces and renderers. The full shape is in [schemas/tiptap-doc-schema.json](schemas/tiptap-doc-schema.json); below, `Doc` is shorthand for it:

```ts
type Doc = {
  type: 'doc',
  content?: Node[]
}
```

### Links

A `link` mark on a text node points at a web page, a resource or a block:

```json
{ "type": "link", "attrs": { "href": "https://en.wikipedia.org/wiki/Thales%27s_theorem", "previewTitle": "Thales's theorem", "previewImage": "https://…/link-previews/assets/3f2a….jpg" } }
{ "type": "link", "attrs": { "resourceId": "res-circle-theorems", "blockId": "blk-reflex" } }
{ "type": "link", "attrs": { "resourceId": "res-circle-theorems" } }
```

- A web link holds `href`. `previewTitle` and `previewImage` are optional: the page's title and the address of a stored copy of its picture, written once when the link is made so that showing a preview never contacts the page's site.
- A link to a resource holds `resourceId` and has no `href`. `blockId`, optional, names one block of that resource: the block's key in its `blocks`. Block ids are scoped to their resource, so the target is always the pair.
- A target may be in the same resource or another. A reader draws a link to a resource or block only where its own reader can open the target; where the target is gone or cannot be opened, the words are plain text. A document may therefore carry a link whose target a given reader never sees.

### Inline math

Equations are nodes inside a paragraph:

```json
{
  "type": "math",
  "attrs": {
    "latex": "x^2 + y^2 = z^2",
    "display": false
  }
}
```

LaTeX is the canonical form. `display` is a boolean: `false` renders the equation inline with the surrounding text, `true` as its own centred line.

## Image

Many places pair an optional image with text: an `image` tile, table cells, and the option / matching / ordering / grid items of markable and collection tiles. Wherever this pairing appears, the image envelope is uniform:

```ts
type Image = {
  src?: string,        // the bound asset
  search?: string,     // unfilled slot: an image-search query in place of src
  altText?: string,
  caption?: Doc,       // figure gloss, under the image
  attribution?: Doc,   // credit / licence line, under the caption
  orientation?: 'landscape' | 'portrait',  // layout hint beside text
  rotation?: number    // degrees clockwise the picture is drawn turned: 90, 180 or 270
}
```

`rotation` shows a picture stored sideways or upside down the right way up, such as a drawing cut from a page whose content is printed sideways. A quarter turn (90, 180 or 270) is drawn turned and takes the turned box in layout: a 4:3 picture turned 90 lays out as 3:4. The stored picture is not changed. Any other number draws the picture as stored; absent is upright.

`altText` should be given: it is the accessibility text and what is shown if the image cannot load. `caption` is a `Doc`, so it can carry inline styling and links. `src` is an asset URL or a platform asset id; the example lessons use `"PLACEHOLDER"` where binary assets were stripped. A slot authored before any asset is bound carries `search` — a query the platform resolves to openly-licensed candidates for the teacher to pick — instead of `src`.

Stored resources may also carry platform-written presentation fields on these slots. All are must-ignore for consumers:

- `srcRect` — fractional crop `{ l, t, r, b }`, on the picture as stored (before any `rotation`)
- `width` / `slideWidth` — drag-resize width, as a percent of the host
- paragraph attrs `bullet`, `pEndDefaults`, `align` inside tiptap docs — import provenance

Unknown fields on the envelope, in `meta` and on a block are ignored; block content is closed, so inside it there are none (VERSIONING.md, OR-VER-020). Both `text` and `image` are optional in each block where this pair appears — renderers compose text-only, image-only, or both. Where a block can instead carry a computed figure, that figure slot is a **model** rather than an image — see [Models](#models).

## Models

Some blocks can carry a **computed model** (also called a primitive) as their figure, instead of or alongside an image. A model is a versioned, parameterised coded visual from the platform library (coordinate grids, area models, geometry constructions, …): the block stores a pinned reference plus parameters, and the platform resolves the reference, runs the published code, and renders the figure. Only a breaking change bumps a model version: one that would alter what a pinned lesson shows or accepts. An improvement for everyone pinning a version lands in that version with no bump. A pin never changes on its own (see [VERSIONING.md](VERSIONING.md), models).

```ts
type PrimitiveRef = {
  ref: string,        // 'family/name@version', e.g. 'graphing/coordinate-grid@4'
  params: object,     // matches the model's published interface
  altText: string,    // accessibility, search, and render-failure fallback
  steps?: { id: string, params: object }[]   // staged build — see below
}
```

`steps` gives a figure a staged build: each step is a full paramset (not a patch), and a beat's `stage` op advances the figure through them in sync with the prose.

The model slot is a peer of `image` — the same envelope position, generated from `params` rather than bound to an asset. It appears on a `model` tile (a standalone figure is a block with one model tile; as a stimulus beside a question tile; or, with a `responseMode`, as the answer surface the student acts on) and on the option / matching / ordering items of markable tiles. See [MODELS.md](MODELS.md) for the concept and one fully-worked model interface.

## Marking

A markable tile carries a `marking` object describing how it is scored, discriminated by `mode`:

```ts
type Marking =
  | { mode: 'auto',          // machine-checked
      correctAnswer: unknown, // the key — shape per question type (a value, an array for an accepted set, or [min, max] for a range)
      match?: MatchMode,      // how to compare; inferred by type when omitted
      tolerance?: number,     // numerical: ± acceptance band
      marks?: number }        // omit for an ungraded formative check
  | { mode: 'rubric',         // human-marked extended response
      scheme: Rubric,         // how the marks are awarded
      marks: number }
  | { mode: 'none' }          // discussion / unmarked

type MatchMode = 'exact' | 'set' | 'range' | 'tolerance' | 'latex'
```

`correctAnswer` is the single home for the answer, shaped per tile kind (see [blocks/tiles.md](blocks/tiles.md#marking)). Typed answers are normalised before comparison — case, whitespace, unicode symbol variants, thousands separators, redundant zeros — so an accepted-answer set lists only semantically distinct forms.

On auto marking, `marks` is display metadata — what the question is worth (the "[2 marks]" margin), not an award scheme: machine verdicts are binary. A multi-part question is one block with several markable tiles, each tagged `part: 'a' / 'b' / …` and holding its own key; part totals and the question total derive from the tile marks, never stored. The tag is the label, in the numbering the source prints: a lowercase letter or roman numeral, a number from 1 to 99 (`'1'`, `'2'`), or a capital letter. A question's parts use one of those schemes throughout.

`mode: 'rubric'` sits on a `text` or `working` tile — the tile is the task statement, and the scheme says how a human awards its marks. Rubric marking is never machine-scored. A rubric-marked tile may carry a tile-level answer space:

```ts
response?: { kind: 'free-text' | 'working', lines?: number }
```

rendered as an input on the web and as ruled prose lines (`free-text`) or working space (`working`) in print. An unmarked `text` or `working` tile may carry one as well — a task posed without marks, as a worksheet that prints none still prints the space to answer in. Its block declares a `role`, and with no `lines` it rules four.

A tile the pupil answers on (`options`, `matching`, `ordering`, `gaps`, `table`, `model`) may carry `response` too, whatever its marking. There it is room to work the answer out on paper: print rules it before the tile, so the working leads into the blank the answer goes in, and on the web the tile keeps its own input. `lines` sizes a response from 1 to 60, a few for a short calculation and 25 or more for an essay; unsized, it is two lines per mark, between 4 and 12.

`paper` says what the space is drawn on in print: `lines` (the default, ruled lines), `blank`, `squares`, `dots`, `isometric` or `handwriting` (guide rows for handwriting practice, one row to every two lines of height). `squares`, `dots` and `isometric` take `grid`, their spacing in millimetres, 5 or 10. The space is as tall as `lines` ruled lines whatever the paper. Graph paper is not a paper: it is a blank graphing model, a figure the pupil answers on.

```ts
response?: { kind: 'free-text' | 'working', lines?: number, paper?: 'lines' | 'blank' | 'squares' | 'dots' | 'isometric' | 'handwriting', grid?: 5 | 10 }
```

A task the pupil answers in a table carries no `response` on its instruction: the empty cells are the space. A table cell states its own height with `lines`, from 1 to 60 in the same ruled-line units, and print and Word export make its row at least that tall. A cell that states none is as tall as its content.

A `Rubric` is one of three shapes:

```ts
type Rubric =
  | { type: 'criteria',
      criteria: { description: Doc | string, marks: number }[] }
  | { type: 'levels',
      levels: { range: [number, number], descriptor: Doc | string }[] }
  | { type: 'method-accuracy',
      marks: { kind: 'method' | 'accuracy', description: Doc | string,
               marks: number, answer?: unknown, tolerance?: number }[] }
```

A block may also carry an ordered list of block ids whose blocks present the revealed worked answer:

```ts
explanation?: BlockId[]
```

Each `explanation` block lives in the `blocks` map but in no section sequence, and is referenced by exactly one owning block. Any `marking` mode may carry an `explanation` — even an auto-marked multiple-choice question can reveal why an option is correct. A question declares itself: the owning block carries `role: 'question'` (see [Blocks](#blocks)). Explanation blocks themselves stay role-less — they are answer furniture reached through their owning question.

## Registries

Resource-level lists at the root.

```ts
type Objective        = { id, text: Doc }
type Keyword          = { id, term: Doc, definition?: Doc }
type Misconception    = { id, text: Doc, response?: Doc }
type AssumedKnowledge = { id, text: Doc }
type TeacherTip       = { id, text: Doc }
```

---

Resources can also be imported from existing pptx decks. Imported blocks additionally carry an `elements` array referencing source-deck shapes for round-trip back to pptx. That field is part of the import pipeline and is empty when authoring from scratch.

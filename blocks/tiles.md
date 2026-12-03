# The block: `tiles`

A block is a collection of **tiles**, each carrying exactly one payload — prose, a figure, a table, a dialogue, or a question interaction — optionally with a **beat timeline** that reveals tiles one click at a time. Tiles carry content only; the block's **layout** says how they are arranged (see [Layout](#layout)). List order is reading order on every surface. One block can hold a worked example beside its diagram, a multi-part question, a discussion split into voices.

The thirteen tile kinds:

| kind | carries | markable |
|---|---|---|
| `text` | prose (rich text) | — |
| `working` | stepped written maths, relation-aligned | — |
| `image` | a bound (or searched-for) image | — |
| `model` | a computed figure — see [MODELS.md](../MODELS.md) | with a `responseMode` |
| `video` | an embedded video | — |
| `dialogue` | named speakers, ordered turns | — |
| `table` | rows × cells | gap cells |
| `options` | a single / multi / true-false choice | yes |
| `matching` | two columns to pair or categorise | yes |
| `ordering` | items to sequence | yes |
| `gaps` | a cloze with typed blanks | yes |
| `items` | a uniform collection grid | — |
| `glossary` | a term–definition list | — |

## Shape

```ts
{
  type: 'tiles',
  content: {
    stem?: { text: Doc },      // optional leading prompt above the tiles
    tiles: Tile[],             // at least one
    layout: Layout,            // how the tiles are arranged; see Layout
    beats?: Op[][]             // reveal timeline; each beat is ops fired together
  },
  explanation?: BlockId[]      // revealed worked answer (see SCHEMA.md#marking)
}

type Tile = {
  id: string,                  // stable; beats and marking key on it
  part?: string,               // 'a' / 'b' / … — groups tiles into question parts
  caption?: Doc,               // small caption under the tile
  speaker?: string,            // attribute the tile to a dialogue speaker
  marking?: Marking,           // markable kinds only — see below
  responseMode?: 'place-point' | 'select-point' | 'select-region' | 'run-value'
    | 'run-query' | 'run-program' | 'fill-derived' | 'place-derived' | 'construct'
    | 'place-line' | 'show-inequality' | 'mark-cross' | 'plot-curve' | 'draw-histogram'
    | 'draw-journey' | 'shade-region' | 'construct-region' | 'line-of-best-fit' | 'read-off'
    | 'transform-curve' | 'draw-tangent' | 'place-pieces',
                               // marked model tiles only — answer-on-the-model interaction;
                               // the full per-mode contract is in the JSON schema
  tokens?: string[],           // place-pieces tiles that label regions: the labels, one of each
  annotations?: { id: string, text: Doc }[],
                               // text tiles only — notes on the tile's own words, see below

  // exactly ONE of (the kind is derived from which key is present):
  text?: Doc,
  working?: { lines: WorkingLine[], result?: { lines: string[] }, lhsAlign?: 'right' | 'left', align?: boolean },
                               // stepped written maths, relation-aligned — see below
  image?: Image,
  model?: PrimitiveRef,
  video?: { url: string, altText: string, title?: string },
  dialogue?: { speakers: Speaker[], turns: Turn[] },
  table?: { rows: { cells: Cell[] }[], hasHeaderRow?: boolean, hasHeaderCol?: boolean },
  options?: { variant: 'single' | 'multi' | 'boolean', options?: Item[], justification? },
  matching?: { variant?: 'pairs' | 'categorise', leftColumn: Item[], rightColumn: Item[], given?: { [leftId]: rightId }, reuse?: boolean },
  ordering?: { items: Item[], given?: { [itemId]: slot } },
  gaps?: { blanks: { id: string, input?: 'math', intent?: 'equivalent' | 'same-form' }[], template: Doc, wordBank?: Doc[] },
  items?: { items: Item[], cols?: number, numbered?: boolean },
  glossary?: { items: { term: Doc, definition: Doc }[] }
}
```

Reading order on every surface is tile list order.

The entries of `options` / `matching` / `ordering` / `items` and a table `Cell` share the text-and-figure envelope:

```ts
type Item = { id: string, text?: Doc, image?: Image, primitive?: PrimitiveRef }
                                       // an item's model slot is named `primitive`
type Cell = { id?: string, text?: Doc, image?: Image, gap?: boolean }
                                       // gap: content withheld — revealed by a beat, or typed into when the tile is marked
```

## Layout

```ts
type Layout = {
  template?: { id: string, version: number, arrangement: Arrangement, params?: Params },
  slide?: { [tileId: string]: { col: number, row: number, w: number, h: number } }
}                              // at least one of template and slide

type Arrangement = 'single' | 'stack' | 'pair' | 'row' | 'grid' | 'over'
type Params = { first?: number, per?: number, columns?: 2 | 3, top?: number, below?: 'pair' | 'row' }
```

A **template** names how the tiles are arranged: `id` is `family/name` (`layout/pair`, `maths/read-the-figure`) at an integer `version`. Each template is built on one of six **arrangements**, stored beside it so that a reader which does not know the template can still draw the block:

| arrangement | the tiles | params |
|---|---|---|
| `single` | one tile | none |
| `stack` | one under another | none |
| `pair` | two columns; the first `first` tiles (default 1) on the left, the rest on the right, each column stacking what it holds | `first` |
| `row` | two to four columns of peers, `per` tiles each (default 1) | `per` |
| `grid` | peers in rows of `columns` | `columns`: 2 or 3, required |
| `over` | the first `top` tiles (default 1) across the full width, the rest under them as a `pair` or a `row` | `below`, required; `top`; `first` with a pair |

Two tiles that a beat swaps (one hidden as the other is revealed) count as one in these numbers: they take one place.

A template is the same arrangement with defaults of its own (where it splits its columns, whether its columns may stack, how print may break it) and, sometimes, rules on which kinds of tile go where. The templates in the library at this version:

| template | arrangement | for |
|---|---|---|
| `layout/single@1` | `single` | one thing that fills the space |
| `layout/stack@1` | `stack` | things read top to bottom |
| `layout/pair@1` | `pair` | two things side by side, read together |
| `layout/row@1` | `row` | two to four peers of equal weight |
| `layout/grid@1` | `grid` | like things in rows of two or three |
| `layout/over@1` | `over` | one thing full width, then columns under it |
| `maths/stepped-scaffold@1` | `stack` | a problem, a working to complete, its answer |
| `maths/read-the-figure@1` | `pair` | a figure and a question answered by reading it |
| `maths/figure-parts@1` | `pair` | one figure with lettered parts beside it |
| `maths/two-methods@1` | `row` | two workings of the same problem |

Each surface draws the arrangement its own way: on a page or a screen, columns sit side by side where there is room for what they hold and stack, in list order, where there is not; on a slide the columns become rectangles on a 12-column by 6-row grid. A reader that does not know a template id draws its `arrangement` with even columns.

**`slide`** pins the slide grid by hand: a rectangle per tile, 1-based, `col + w - 1 ≤ 12` and `row + h - 1 ≤ 6`, no two overlapping (the two tiles of a swap may share one). A pinned grid is used on slides only; web, print and export read the template, or list order when there is none.

## Payload shapes

The remaining named types.

A **working** is a vertical sequence of lines — gutter label, relation-aligned statement, reason note — with an optional answer box. Alignment is derived: each aligned statement splits at its first top-level relation token; authors never write alignment markup. A line holding a list (two relations with a top-level comma, `\quad` or `\qquad` between them, such as `s = 2, u = 0`) never aligns. `align: false` on the working switches alignment off for every line; on a line, for that line. `result.lines` entries are LaTeX strings, one per centred answer line.

Surfaces fit a working to the room it has: reason notes sit beside their lines when the aligned block leaves them room, otherwise under them, wrapping; when the aligned block is wider than the room and the lines set whole are narrower, alignment is dropped and each line is set whole, left-aligned.

```ts
type WorkingLine = {
  statement: Doc,                  // the line: one paragraph of text and/or math runs
  label?: string,                  // gutter lead-in — "(1)", "(1)+(2)", "×100"
  note?: Doc,                      // right-column reason ("angles in a triangle sum to 180°")
  rule?: 'above' | 'below',        // thick combining rule (elimination results, column sums)
  align?: boolean,                 // join the relation-alignment group; default true —
                                   //   set false for prose lines and full-width givens
  arcs?: { from: string, to: string, side?: 'above' | 'below' }[]
                                   // term-link arcs between marked terms in the statement
}
```

A **dialogue** is named speakers and ordered turns:

```ts
type Speaker = { id: string, name?: string, avatar?: Image }
type Turn    = { id: string, speaker: string, text: Doc, about?: string }
                                   // speaker: a speakers[].id
                                   // about: a sibling tile id the bubble points at
```

## Marking

A question is a block with a markable tile — `options`, `matching`, `ordering`, `gaps`, `table` (gap cells), or `model` (with a `responseMode`) — flagged `role: 'question'` on its envelope ([SCHEMA.md](../SCHEMA.md#blocks)). The key lives on the tile at `marking` (never at block level), shaped per kind:

| kind | `correctAnswer` |
|---|---|
| options `single` | option id |
| options `multi` | option id[] |
| options `boolean` | boolean |
| matching | `{ leftId: rightId }`; on a categorise tile with `reuse`, an item in several groups maps to `[rightId, …]`. A `given` item (the sheet's worked example) is shown placed, in its group on a sort or as a pair already made on a pairs tile, and takes no entry; on a pairs tile no entry may use a given pair's right item. |
| ordering | item id[] in the intended order. A `given` item (the sheet's worked example) is shown fixed in its slot, counted from 0, and takes no entry: the key orders the other items into the remaining slots in turn. `marking.ties` (`[[id, id], …]`) names items next to each other in the key that may go in any order among themselves, such as two events on the same day; every other slot is marked exactly. An ordering with marking `{ mode: 'none' }` is a ranking the pupil makes and nothing marks. |
| gaps / table | `{ blankId or cellId: answer or answer[] }`; a tick-or-cross cell keys `true` (tick) or `false` (cross) |
| model | per `responseMode` — place-point `{x, y}`, select-point label(s), select-region id[], run-value `{ value }`; the run/derive/draw modes `{ derived: true }` (the model self-checks against what it derives); place-pieces `{ derived: true }` or, for labels, `{ target: token \| token[] }` |

A `gaps` template is a rich-text document like any other text field, with an inline node `{ "type": "gap", "attrs": { "id": "b1" } }` where each blank sits. Every blank in `blanks` is placed exactly once, inside a paragraph, so the text around it (marks, mathematics as math nodes, line breaks) prints the same on every surface. A unit or lead-in printed beside a blank ("cm", "x =") need not be typed again: an answer that repeats exactly that text is marked as the answer alone. Before 0.13 the template was an array of plain-text runs and blanks; the 0.13 migration converts it.

A blank's key may also be a shaped object. A set key `{ members, multiset?, choose? }` takes an unordered collection in one blank; a precision key `{ values, dp | sf }` also assesses the written precision; a pattern key `{ pattern, holes, exemplar }` takes any member of an open family. A multiples key `{ multiples: '2y-5x=10', integer?: true, exemplar? }` takes the stated equation in the same written form, terms in any order on each side, scaled by one non-zero factor (`4y-10x=20` passes, `2y=5x+10` does not); `integer: true` requires every coefficient the pupil writes to be a whole number. A point key `{ satisfies: '2y-5x=10', vars?: ['x', 'y'], exemplar: '(0, 5)' }` takes any point, written `(x, y)`, whose coordinates satisfy the equation exactly; `exemplar` is the point every surface shows as the answer and lies on the curve itself; `vars` gives the coordinate order, by default the equation's letters in alphabetical order. Both read a sum of terms on each side of the `=`, each term a product of numbers and letters with whole-number powers, in exact arithmetic.

A pattern key whose every letter is a hole, a number template such as `a(b\sqrt{3}+c)` or `p-q`, is read by its written shape on any blank: the answer has the template's terms, in any order, with one written number (an integer, a decimal or one fraction) in each hole; a hole's number may be an implied 1, and `a(…)` may be written without its bracket when a is 1. `equals` adds the exact value the answer must have: `{ pattern: 'a(b\sqrt{3}+c)', holes: { a: { neq: 0 }, b: { neq: 0 }, c: {} }, equals: '-2\sqrt{3}-4', exemplar: '-2(\sqrt{3}+2)' }` passes `-2(2+\sqrt{3})` and `-4(\frac{1}{2}\sqrt{3}+1)` and fails `-2(\frac{\sqrt{12}}{2}+2)`. A pattern naming other letters, such as `y=3x+c`, is matched by value as before. Besides `neq`, `integer`, `multipleOf`, `factorOf`, `prime` and the inclusive `range`, a hole may carry the strict bounds `gt` and `lt`.

`marking.groups` constrains several blanks together: `{ blanks, anyOrder?, distinct?, sum? }`, or `{ pairs: [[id, …], …], anyOrder: true, distinct?, anyOrderWithin? }`, where whole tuples of blanks match the key's tuples in any order and, with `anyOrderWithin`, the entries of each tuple also match its blanks in any order. On point keys, `distinct` compares the points' values, so `(0.5, 3)` and `(1/2, 3)` are the same point.

A blanks or pairs group may carry `relations`, equations over its blanks written `{id}`, each true exactly when the pupil's values are put in: `{ blanks: ['b1', 'b2', 'b3'], relations: ['(2\sqrt{2}+7)({b1})={b3}', '{b2}={b3}'] }` passes any fill that makes the printed statement true. A `{id}` straight after `\frac`, `\sqrt`, `^`, `_` or `}` is a LaTeX group, so a slot there is written `{{id}}`. `sum: n` is the relation `{b1}+{b2}=n`. Each related blank is read once, as typed or without the unit the template prints after it ("5%" in "▢ %" reads 5), its own key is marked on that reading, and `distinct` compares values. The blanks' keys are the answer every surface shows and must make every relation true.

A blanks group may instead carry `oneOf`, the key for an open naming answer read against an authored list: `{ blanks: ['b1', 'b2'], oneOf: [[['age', 'age group'], ['under 18', 'over 65']], [['region', 'county'], ['Devon', 'Scotland']]] }`. Each row holds one list of accepted words per blank, and the blanks must match one row together: `age` with `over 65` passes, `age` with `Devon` does not. Each blank is marked on its own (the first when it matches any row, a later one when it matches a row every earlier blank matches), the blanks must differ, and matching forgives case, spacing, a leading "the", "a" or "by" and a plural s, but not spelling. The blanks' own keys are the answer every surface shows, so together they are the words of one row. `oneOf` takes no `anyOrder`, `distinct` or `sum`.

A blank may sit inside the maths: write `\gap{id}` in a math node of the template, `{ "type": "math", "attrs": { "latex": "\\frac{\\gap{b1}+1}{2}=\\gap{b2}" } }`, with `b1` and `b2` declared in `blanks` as usual. Each blank is placed exactly once, as a gap node or as `\gap{id}`, and `\gap` is written nowhere else: never in a stem, a text tile, plain text or a table cell's text. A slot inside maths is answered in maths, so its key is what a math blank takes (LaTeX, a multiples, point or number-template pattern key). The web answers it in place, in one equation with a box per slot; print, slides and Word draw each slot as an empty box, every box in the tile one width (the longest key's), and a revealed slot shows its key, boxed. A table cell answered in maths is `{ "id": "c1", "gap": true, "input": "math" }`.

A figure the pupil completes by putting pieces from a tray onto it is a model tile with `"responseMode": "place-pieces"`. The model names its gesture, and the gesture fixes the key: pieces the figure can check (copies of a shape, algebra tiles) take `{ "derived": true }`; labels put into regions take a map from each target to the label, or labels, it accepts, with the labels themselves on the tile as `tokens`. Every keyed target must hold an accepted piece and nothing may be left loose on the figure. A label's targets are the model's own regions (on the area grid, the `id` of each shape), so a key naming one the figure lacks is refused, and the posed regions carry no label. Print and slides show the figure with nothing placed, so the question's `explanation` must hold the completed figure; print and Word list the labels under the instruction, since paper has no tray.

A table cell the pupil answers with a tick or a cross is `{ "id": "r1", "gap": true, "choice": "tick-cross" }`, keyed `true` for a tick and `false` for a cross. The web shows the True/False pair labelled ✓ and ✗; print and Word an empty box, with the key in the answers; a slide an empty box that each click marks. Where the task asks only for ticks, the cell is `{ "id": "r1", "gap": true, "choice": "tick" }`: the pupil ticks the box or leaves it blank, and it is keyed `true` where it is ticked and `false` where it is left blank, so a blank box is an answer. The web shows one ✓ card; print and Word an empty box; a slide and the answers a ✓ where the key ticks and nothing elsewhere. A choice cell joins no group.

A `gaps` blank whose answer is mathematical notation (a π form, a power, a surd, a rearranged formula) declares `input: 'math'`: the pupil answers it on a math keyboard, and its key is an accepted set of LaTeX forms matched structurally — cosmetic notation (braces, `\times` vs `\cdot`, `\frac` vs `/`) folds; a mathematically different form never matches. The tile-level `match` continues to govern the other, typed blanks.

A `text` tile may carry `annotations`: notes on its own words, making an annotated passage. The words a note is about carry a `highlight` or `underline` mark whose `annotation` attribute is the note's id, `{ "type": "highlight", "attrs": { "color": "yellow", "annotation": "a1" } }`, so the note follows the words when the text is edited. Every note is named by at least one mark, every note a mark names is listed, and the attribute appears nowhere but in the tile's own `text`. Surfaces list the notes beside the passage, numbered in reading order of their words, with the same number after the words.

The boolean variant of `options` may carry `justification` — secondary "justify your answer" options, each tagged with the truth value it is correct for. Several markable tiles tagged `part: 'a' / 'b' / …` make a multi-part question, marked separately. A question too large for one block spans several via the block-envelope `question` group id — see [SCHEMA.md § Multi-block questions](../SCHEMA.md#multi-block-questions). The full `Marking` union (`auto` / `rubric` / `none`) is in [SCHEMA.md](../SCHEMA.md#marking).

## Beats

`beats` is the block's reveal timeline. Each beat is an array of ops that fire on one click:

```ts
type Op = {
  tile: string,                      // target tile id
  op?: 'reveal' | 'hide' | 'stage',  // default 'reveal'
  stage?: number,                    // stage: advance a model to steps[stage]
  paragraph?: number,                // sub-address: one paragraph of a text tile
  line?: number,                     //   one statement line of a working tile
  turn?: number,                     //   one dialogue turn
  tableRow?: number, tableCol?: number,  // one table cell
  item?: number,                     //   one collection item
  annotation?: string,               //   one note of a text tile, by id (its marked words are always shown)
  answer?: true                      // this reveal is the answer — withheld on student-facing surfaces
}
```

A tile targeted by any `reveal` starts hidden; untargeted tiles are visible throughout. `hide` + `reveal` in one beat swaps two tiles in one place (pose a misconception, then correct it). Progressive prose is one `text` tile revealed paragraph by paragraph — not a tile per line. A working reveals the same way, line by line; a tile-level op reveals the rest, including its result.

## Example

A posed question: figure, prompt, and an auto-marked choice revealed in beats.

```json
{
  "id": "blk-line-equation-mcq",
  "type": "tiles",
  "role": "question",
  "content": {
    "stem": { "text": { "type": "doc", "content": [
      { "type": "paragraph", "content": [{ "type": "text", "text": "What is the equation of the line shown on the grid?" }] }
    ] } },
    "tiles": [
      {
        "id": "fig",
        "model": {
          "ref": "graphing/coordinate-grid@4",
          "params": {
            "axes": { "x": [-5, 5], "y": [-5, 5] },
            "lines": [{ "y": 3, "occlude": true }]
          },
          "altText": "A horizontal line drawn across a four-quadrant coordinate grid, its equation hidden."
        }
      },
      {
        "id": "q",
        "options": {
          "variant": "single",
          "options": [
            { "id": "A", "text": { "type": "doc", "content": [{ "type": "paragraph", "content": [{ "type": "text", "text": "x = 3" }] }] } },
            { "id": "B", "text": { "type": "doc", "content": [{ "type": "paragraph", "content": [{ "type": "text", "text": "y = 3" }] }] } },
            { "id": "C", "text": { "type": "doc", "content": [{ "type": "paragraph", "content": [{ "type": "text", "text": "y = -3" }] }] } }
          ]
        },
        "marking": { "mode": "auto", "correctAnswer": "B" }
      }
    ],
    "layout": { "template": { "id": "maths/read-the-figure", "version": 1, "arrangement": "pair" } },
    "beats": [
      [{ "tile": "fig" }],
      [{ "tile": "q" }]
    ]
  }
}
```

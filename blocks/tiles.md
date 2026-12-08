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
  table?: { rows: { cells: Cell[] }[], hasHeaderRow?: boolean, hasHeaderCol?: boolean, wordBank?: Doc[] },
  options?: { variant: 'single' | 'multi' | 'boolean', options?: Item[] },
  matching?: { variant?: 'pairs' | 'categorise', leftColumn: Item[], rightColumn: Item[], given?: { [leftId]: rightId }, reuse?: boolean },
  ordering?: { items: Item[], given?: { [itemId]: slot } },
  gaps?: { blanks: { id: string, input?: 'math', intent?: 'equivalent' | 'same-form', unit?: string, renameLetters?: boolean | { [keyLetter: string]: string[] } }[], template: Doc, wordBank?: Doc[] },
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
| options `multi` | option id[]; where more than one set is right, the other sets in a `oneOf` group (below) |
| options `boolean` | boolean |
| matching | `{ leftId: rightId }`; on a categorise tile with `reuse`, an item in several groups maps to `[rightId, …]`. A `given` item (the sheet's worked example) is shown placed, in its group on a sort or as a pair already made on a pairs tile, and takes no entry; on a pairs tile no entry may use a given pair's right item. |
| ordering | item id[] in the intended order. A `given` item (the sheet's worked example) is shown fixed in its slot, counted from 0, and takes no entry: the key orders the other items into the remaining slots in turn. `marking.ties` (`[[id, id], …]`) names items next to each other in the key that may go in any order among themselves, such as two events on the same day; every other slot is marked exactly. An ordering with marking `{ mode: 'none' }` is a ranking the pupil makes and nothing marks. |
| gaps / table | `{ blankId or cellId: answer or answer[] }`; a tick-or-cross cell keys `true` (tick) or `false` (cross) |
| model | per `responseMode` — place-point `{x, y}`, select-point label(s), select-region id[] (on a search grid, with `marking.runs`, below), run-value `{ value }`; the run/derive/draw modes `{ derived: true }` (the model self-checks against what it derives); place-pieces `{ derived: true }`; for labels one to a region, `{ target: token \| token[] }`; for labels sorted into regions, `{ sorted: { token: region } }` |

A `gaps` template is a rich-text document like any other text field, with an inline node `{ "type": "gap", "attrs": { "id": "b1" } }` where each blank sits. Every blank in `blanks` is placed exactly once, inside a paragraph, so the text around it (marks, mathematics as math nodes, line breaks) prints the same on every surface. A unit or lead-in printed beside a blank ("cm", "x =") need not be typed again: an answer that repeats exactly that text is marked as the answer alone. Before 0.13 the template was an array of plain-text runs and blanks; the 0.13 migration converts it.

A blank's key may also be a shaped object. A set key `{ members, multiset?, choose? }` takes an unordered collection in one blank, or with `choose: "any"` one or more of its members named in a sentence (below); a precision key `{ values, dp | sf }` also assesses the written precision, and a list of precision keys takes an answer that is right at any one of them, the first being the one shown; a rounding key `{ value, minDp | minSf, centres?, exemplar? }` takes any correct rounding of an exact value (below); a pattern key `{ pattern, holes, exemplar }` takes any member of an open family. A multiples key `{ multiples: '2y-5x=10', integer?: true, exemplar? }` takes the stated equation in the same written form, terms in any order on each side, scaled by one non-zero factor (`4y-10x=20` passes, `2y=5x+10` does not); `integer: true` requires every coefficient the pupil writes to be a whole number. A point key `{ satisfies: '2y-5x=10', vars?: ['x', 'y'], exemplar: '(0, 5)' }` takes any point, written `(x, y)`, whose coordinates satisfy the equation exactly; `exemplar` is the point every surface shows as the answer and lies on the curve itself; `vars` gives the coordinate order, by default the equation's letters in alphabetical order. Both read a sum of terms on each side of the `=`, each term a product of numbers and letters with whole-number powers, in exact arithmetic.

A set key with `choose: "any"`, `{ "members": [{ "variants": ["rectangle", "oblong"] }, { "variants": ["square"] }], "choose": "any" }`, reads the answer as words. It passes when it names at least one member and every other word is a joining word (an article, "or", "and", "it", "could", "might", "be" and the like), in any order, with punctuation, brackets and a plural s ignored: `square`, `a rectangle (or square)` and `it might be a square or a rectangle` pass. Any other word fails it, so `rectangle or rhombus` and `not a rectangle` do not. Its members are names (`variants`), never tuples, and it takes no `multiset`. The answer shown is the members' first names joined with "or". `words` lists further joining words, the question's own (`["type", "of", "quadrilateral"]`), so that an answer in a whole sentence reads; a word that denies or limits may not be one.

A blank's `unit` names a unit the pupil may type that is printed elsewhere, as on a figure: a side labelled "e cm" with the blank `e = ▢` and `"unit": "cm"` takes `23 cm` as it takes `23`, and refuses `23 m`. A unit printed straight after the blank may always be typed.

A rounding key marks a calculator answer by the precision it is written to: `{ "value": "-0.7752551286", "minDp": 2 }` takes an answer equal to the value rounded, half away from zero, to some number of decimal places of at least `minDp` (or significant figures of at least `minSf`; exactly one is given). `-0.78`, `-0.775` and `-0.7752551286` pass; `-0.8` is too rough and `-0.772` is no rounding of the value. Zeros at the end change nothing: `0.6` and `0.60` are both `0.5963` to 2 decimal places. `value` is a string holding an exact expression, a fraction (`67/60`), a decimal or a number in standard form (`1.12\times10^{-7}` on a math blank, `1.12 × 10⁻⁷` on a typed one). An expression, `3 + √5`, `13 sin 40°` or `\frac{25\pi}{3}`, is worked out by the marker and rounded once. It is made of numbers, `+ − × ÷`, fractions, mixed numbers, brackets, powers, square and other roots, percentages, π, and sin, cos and tan or their inverses, in plain text or LaTeX on any blank. An angle is in degrees and has its degree sign, or is a multiple of π and in radians; an inverse is in degrees. A key whose expression has no value, or holds anything else, is invalid. A decimal of 10 or more significant figures is read as a calculator display, so an answer with more digits passes when it rounds to it; a shorter one is exact. A value in standard form takes answers in standard form only, and is given with `minSf`; any other takes an ordinary number or one number times a power of ten. `centres` lists other exact values marked the same way, as where a rounded intermediate value is carried forward. `exemplar` is the answer every surface shows, and is itself accepted; without it they show `value` rounded to the least precision. The key sits on a typed or a math blank, and the tile's `match` does not apply to it.

A recurring decimal in a key, `0.3̇` with a combining dot on a typed blank or `0.\dot{3}` on a math one, takes every writing of the same number: dots on the group's first and last digits, a line over it (`0.\overline{3}`), brackets round it (`0.(3)`), an ellipsis after at least two full repeats (`0.33…`) and the word (`0.3 recurring`). A decimal that stops, `0.333`, does not match it. Where a blank is marked by value, a recurring decimal is the fraction it stands for.

A primes key, `{ "primes": "2^5\\times3^2" }`, marks a number written as a product of its prime factors. An answer passes when every factor is a prime, or a prime to a power, and each prime's powers add up to the key's, in any order and collected or not: `2\times2^4\times3^2` passes; a composite factor, a factor of 1 and the number itself do not. A power may hold letters (`5^a`). An answer may be a line of equal products joined by `=` whose last side is such a product. `exemplar` is the writing shown, by default `primes`.

A working key, `{ "working": "500", "from": ["60"], "exemplar": "60 ÷ 0.12" }`, marks a calculation. An answer passes when it is a calculation of numbers whose value is exactly `working`, optionally followed by `=` and the steps to its result, every one of them true. The value alone does not pass, nor does a calculation that contains it. `from` lists numbers the calculation must use. A % sign divides by 100. `exemplar` is the calculation shown, and is itself accepted. Primes and working keys sit on a typed or a math blank, and the tile's `match` does not apply to them.

A change key, `{ "change": "increase", "percent": 25, "exemplar": "Increase by 25%" }`, marks a percentage change written with its direction, `change` being `increase`, `decrease`, `profit` or `loss`. `percent` is a number, matched exactly or within `tolerance`, or a rounding key, `{ "value": "335/7", "minDp": 0 }`, which takes any correct rounding of the change.

A pattern key whose every letter is a hole, a number template such as `a(b\sqrt{3}+c)` or `p-q`, is read by its written shape on any blank: the answer has the template's terms, in any order, with one written number (an integer, a decimal or one fraction) in each hole; a hole's number may be an implied 1, and `a(…)` may be written without its bracket when a is 1. `equals` adds the exact value the answer must have: `{ pattern: 'a(b\sqrt{3}+c)', holes: { a: { neq: 0 }, b: { neq: 0 }, c: {} }, equals: '-2\sqrt{3}-4', exemplar: '-2(\sqrt{3}+2)' }` passes `-2(2+\sqrt{3})` and `-4(\frac{1}{2}\sqrt{3}+1)` and fails `-2(\frac{\sqrt{12}}{2}+2)`. A pattern naming other letters, such as `y=3x+c`, is matched by value as before. Besides `neq`, `integer`, `multipleOf`, `factorOf`, `prime` and the inclusive `range`, a hole may carry the strict bounds `gt` and `lt`.

`marking.groups` constrains several blanks together: `{ blanks, anyOrder?, distinct?, sum? }`, or `{ pairs: [[id, …], …], anyOrder: true, distinct?, anyOrderWithin? }`, where whole tuples of blanks match the key's tuples in any order and, with `anyOrderWithin`, the entries of each tuple also match its blanks in any order. On point keys, `distinct` compares the points' values, so `(0.5, 3)` and `(1/2, 3)` are the same point.

A blanks or pairs group may carry `relations`, equations over its blanks written `{id}`, each true exactly when the pupil's values are put in: `{ blanks: ['b1', 'b2', 'b3'], relations: ['(2\sqrt{2}+7)({b1})={b3}', '{b2}={b3}'] }` passes any fill that makes the printed statement true. A `{id}` straight after `\frac`, `\sqrt`, `^`, `_` or `}` is a LaTeX group, so a slot there is written `{{id}}`. `sum: n` is the relation `{b1}+{b2}=n`. Each related blank is read once, as typed or without the unit the template prints after it ("5%" in "▢ %" reads 5), its own key is marked on that reading, and `distinct` compares values. The blanks' keys are the answer every surface shows and must make every relation true.

A relation may hold letters, `7(x-3)+y(x-3)-x+3=({b1})({b2})`: it is then an identity, true for every value of the letters, and an answer may use those letters and no others. A related blank may carry an open key, `{ "open": true, "exemplar": "6+y" }`, which leaves it to the relations alone: with both blanks open, `(6+y)(x-3)`, `(-6-y)(3-x)` and `(12+2y)((x-3)/2)` are all right. An empty blank is never right, and neither is an answer in an open blank that copies a side of the line: one whose sum holds every printed term of a side of a relation, where that side prints two terms or more, with the same signs or all of them changed. Write the relation as the line is printed. `exemplar` is required, is the fill every surface shows, and is itself accepted. An open key is valid only on a blank a relation names.

A blanks group may instead carry `oneOf`, the key for an open naming answer read against an authored list: `{ blanks: ['b1', 'b2'], oneOf: [[['age', 'age group'], ['under 18', 'over 65']], [['region', 'county'], ['Devon', 'Scotland']]] }`. Each row holds one list of accepted words per blank, and the blanks must match one row together: `age` with `over 65` passes, `age` with `Devon` does not. Each blank is marked on its own (the first when it matches any row, a later one when it matches a row every earlier blank matches), the blanks must differ, and matching forgives case, spacing, a leading "the", "a" or "by" and a plural s, but not spelling. The blanks' own keys are the answer every surface shows, so together they are the words of one row. `oneOf` takes no `anyOrder`, `distinct` or `sum`.

Where the question names no letters ("form a pair of equations"), a group of math blanks may carry `renameLetters`: `{ blanks: ['b1', 'b2'], anyOrder: true, renameLetters: true }`. The answers are right when one one-to-one map of their letters onto the key's letters makes them right together, each blank by its own `intent`. Keyed `2a+2b=36` and `a=2b`, `2l+2w=36` with `l=2w` passes. One letter for both quantities, a letter too many, two equations in different letters and the same equation twice do not. A letter is any letter, `e` and `i` included, with its subscript if it has one. In place of `true` the option may be a map from letters of the key to the letters kept for each, `renameLetters: { a: ['l'], b: ['w'] }`: `l` stands for `a` and for nothing else, in either case, so for a length `a` twice a width `b` the pair `2l+2w=36` with `w=2l` fails. A letter on no list is free. The map names letters the key uses, and keeps each letter for one of them. Without `anyOrder` each blank answers its own key. A `oneOf` beside it lists whole sets of answers, one list of LaTeX forms per blank, `oneOf: [[['2a+c=14.5'], ['2c+a=12.5']], [['2a+c=1450'], ['2c+a=1250']]]`: the answers match one row together, so one equation in pounds with the other in pence fails, and the blanks' own keys are one row, the answer shown. The keys are LaTeX strings or lists of them, of at most four letters in all, and the group takes no other flag. A math blank outside a group may carry `renameLetters` itself.

An options `multi` tile may carry one group, `oneOf` alone, whose rows are sets of option ids: `{ "correctAnswer": ["l2", "l3", "l4"], "groups": [{ "oneOf": [["l2", "l3", "l4"], ["l2", "l3", "l4", "l5"]] }] }`. An answer is right when its options are exactly one row's. The rows are two or more different sets, and `correctAnswer` is one of them: the set a reveal shows. The printed answers list every row.

A model tile answered by selecting regions may carry `marking.runs`, the key of a search grid such as a number search: `{ "correctAnswer": ["c0r0", "c1r0", "c2r0"], "runs": [[["c0r0", "c1r0", "c2r0"], ["c2r3", "c1r3", "c0r3"]]] }`. `runs` has one entry for each thing to find, listing every run of region ids that spells it, so an answer that sits in the grid more than once has a run for each place. A selection is right when it is exactly one run for each entry and nothing else; two entries never share a run, though their runs may cross. `correctAnswer` is one such selection, the one a reveal and the printed answers show.

A blank may sit inside the maths: write `\gap{id}` in a math node of the template, `{ "type": "math", "attrs": { "latex": "\\frac{\\gap{b1}+1}{2}=\\gap{b2}" } }`, with `b1` and `b2` declared in `blanks` as usual. Each blank is placed exactly once, as a gap node or as `\gap{id}`, and `\gap` is written nowhere else: never in a stem, a text tile, plain text or a table cell's text. A slot inside maths is answered in maths, so its key is what a math blank takes (LaTeX, a multiples, point or number-template pattern key). The web answers it in place, in one equation with a box per slot; print, slides and Word draw each slot as an empty box, every box in the tile one width (the longest key's), and a revealed slot shows its key, boxed. A table cell answered in maths is `{ "id": "c1", "gap": true, "input": "math" }`.

A figure the pupil completes by putting pieces from a tray onto it is a model tile with `"responseMode": "place-pieces"`. The model names its gesture, and the gesture fixes the key: pieces the figure can check (copies of a shape, algebra tiles) take `{ "derived": true }`; labels put into regions take a map from each target to the label, or labels, it accepts, with the labels themselves on the tile as `tokens`. Every keyed target must hold an accepted piece and nothing may be left loose on the figure. A label's targets are the model's own regions (on the area grid, the `id` of each shape), so a key naming one the figure lacks is refused, and the posed regions carry no label. A Venn diagram takes any number of labels in a region, so its key runs the other way, from each label to its region: `{ "sorted": { "1": "A", "2": "B", "4": "AB" } }`. Every keyed label must be in its region and no other label placed; a label the figure already gives is in the model's `regions` and not among the `tokens`. Print and slides show the figure with nothing placed, so the question's `explanation` must hold the completed figure; print and Word list the labels under the instruction, since paper has no tray.

A table cell the pupil answers with a tick or a cross is `{ "id": "r1", "gap": true, "choice": "tick-cross" }`, keyed `true` for a tick and `false` for a cross. The web shows the True/False pair labelled ✓ and ✗; print and Word an empty box, with the key in the answers; a slide an empty box that each click marks. Where the task asks only for ticks, the cell is `{ "id": "r1", "gap": true, "choice": "tick" }`: the pupil ticks the box or leaves it blank, and it is keyed `true` where it is ticked and `false` where it is left blank, so a blank box is an answer. The web shows one ✓ card; print and Word an empty box; a slide and the answers a ✓ where the key ticks and nothing elsewhere. Tick-only cells of one row may share a `marking.groups` entry `{ "blanks": ["r1t", "r1s"], "anyOrder": true }`, with no other flag: one tick in any of them is right, and exactly one of them is keyed `true`, the tick a slide and the answers show. A tick-or-cross cell joins no group.

A table may carry `wordBank`, the words its answer cells are filled from, in the same shape as a `gaps` tile's: each entry a rich-text document, never saying which cell it fits. It prints with the table as a gaps word bank prints with its cloze. On the web the pupil may drag a word into a typed cell, tap it and then the cell, or type it; marking is the cell's key as before.

A `gaps` blank whose answer is mathematical notation (a π form, a power, a surd, a rearranged formula) declares `input: 'math'`: the pupil answers it on a math keyboard, and its key is an accepted set of LaTeX forms matched structurally — cosmetic notation (braces, `\times` vs `\cdot`, `\frac` vs `/`) folds; a mathematically different form never matches. The tile-level `match` continues to govern the other, typed blanks.

A `text` tile may carry `annotations`: notes on its own words, making an annotated passage. The words a note is about carry a `highlight` or `underline` mark whose `annotation` attribute is the note's id, `{ "type": "highlight", "attrs": { "color": "yellow", "annotation": "a1" } }`, so the note follows the words when the text is edited. Every note is named by at least one mark, every note a mark names is listed, and the attribute appears nowhere but in the tile's own `text`. Surfaces list the notes beside the passage, numbered in reading order of their words, with the same number after the words.

A reason for a true or false answer ("justify your answer") is a follow-up question: a `single` options tile after the boolean one, marked on its own. Several markable tiles tagged `part: 'a' / 'b' / …` make a multi-part question, marked separately. A question too large for one block spans several via the block-envelope `question` group id — see [SCHEMA.md § Multi-block questions](../SCHEMA.md#multi-block-questions). The full `Marking` union (`auto` / `rubric` / `none`) is in [SCHEMA.md](../SCHEMA.md#marking).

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

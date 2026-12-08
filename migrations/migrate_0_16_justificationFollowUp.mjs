/**
 * 0.15 to 0.16: a true or false question's justification becomes a second
 * part of the question.
 *
 * Before, a true or false tile could carry a second question inside it,
 * `options.justification.options`: reasons to choose from, each marked
 * `correctWhen` true or false. It was one question drawn two ways (a tile
 * with a setting, or separate tiles), and not every reader drew or marked
 * the setting.
 *
 * After, there is one way, in one order:
 *
 *   (a) True or false?        the true or false tile
 *   (b) Justify your answer   a multiple-choice tile holding the reasons
 *
 * `options.justification` is gone.
 *
 *   1. A tile with `options.justification` loses it. When it held reasons,
 *      a new tile follows it in the list: `options.variant: 'single'`, its
 *      options the reasons in their order, each without `correctWhen`. Its
 *      id is the tile's id with `-reason` (and a number if that is taken).
 *   2. The key. When the true or false tile is auto-marked and exactly one
 *      reason was `correctWhen` its answer, the new tile is auto-marked with
 *      that reason. Otherwise it carries no marking: this step never
 *      guesses a key.
 *   3. The asks. A text tile reading "True or false?" goes before the true
 *      or false tile, and one reading "Justify your answer" before the
 *      reasons (ids `-ask` and `-justify`). Each is left out when the
 *      block's stem or a text tile already says those words, so nothing is
 *      asked twice. The readers that drew the setting put "Why?" there;
 *      that line is not carried over.
 *   4. The parts. When no tile in the block has a part and nothing else in
 *      it is marked, the true or false tile and its ask become part "a" and
 *      the reasons and their ask part "b" (a second such tile in the block
 *      takes "c" and "d"). Otherwise the new tiles take the true or false
 *      tile's own part, if it has one.
 *   5. A pinned slide grid (`layout.slide`) shares the tile's place between
 *      the tiles, a band each from the top, the reasons taking what is
 *      left. When the tile is not tall enough for a band each, the pin is
 *      dropped and the block is laid out by its template.
 *   6. A layout template keeps its arrangement where the new tiles cannot
 *      change it: a stack stays a stack; a pair or an over whose first
 *      group held the tile counts the new tiles in that group. Any other
 *      template becomes a stack, since more tiles would move every tile
 *      after them into another slot.
 *   7. A beat that reveals or hides the whole tile does the same to the new
 *      tiles, so the reasons never show before their question.
 *   8. A block's source records (`elements[].field`) name tiles by their
 *      place in the list. They follow their tiles to the new places, and a
 *      record of a reason follows it into the new tile.
 *   9. Version stamping is the chain's job (index.mjs).
 *
 * Pure and idempotent. Dependency-free, like every public step.
 */

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const STACK = { id: 'layout/stack', version: 1, arrangement: 'stack' };
const ASK_TRUE_FALSE = 'True or false?';
const ASK_JUSTIFY = 'Justify your answer';
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

const askDoc = (text) => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text, marks: [{ type: 'bold' }] }] }],
});

// A rich-text doc's words, in order.
function wordsOf(node) {
  if (!isObject(node)) return '';
  const own = typeof node.text === 'string' ? node.text : '';
  return own + (Array.isArray(node.content) ? node.content.map(wordsOf).join('') : '');
}

// A true or false key as stored: a boolean, or the words.
function truthOf(value) {
  if (value === true || value === false) return value;
  if (typeof value !== 'string') return null;
  const word = value.trim().toLowerCase();
  if (word === 'true') return true;
  if (word === 'false') return false;
  return null;
}

function freshId(base, taken) {
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
  taken.add(id);
  return id;
}

const hasJustification = (tile) => isObject(tile) && isObject(tile.options) && 'justification' in tile.options;
const reasonsOf = (tile) => {
  const j = tile.options.justification;
  return isObject(j) && Array.isArray(j.options) ? j.options : [];
};

/** The follow-up tile for a true or false tile's reasons. */
function reasonTile(tile, reasons, id) {
  const options = reasons.map((reason) => {
    if (!isObject(reason)) return reason;
    const { correctWhen, ...rest } = reason;
    return rest;
  });
  const out = { id, options: { variant: 'single', options } };
  const key = isObject(tile.marking) && tile.marking.mode === 'auto' ? truthOf(tile.marking.correctAnswer) : null;
  if (key !== null) {
    const right = reasons.filter((reason) => isObject(reason) && reason.correctWhen === key && typeof reason.id === 'string');
    if (right.length === 1) out.marking = { mode: 'auto', correctAnswer: right[0].id };
  }
  return out;
}

// The pinned grid with the tile's place shared between `ids`, top to bottom;
// null when the tile is not tall enough to give each a band.
function sharePinned(slide, tileId, ids) {
  const rect = slide[tileId];
  if (!isObject(rect) || ![rect.col, rect.row, rect.w, rect.h].every(Number.isInteger)) return null;
  if (rect.h < ids.length) return null;
  const next = { ...slide };
  ids.forEach((id, i) => {
    const last = i === ids.length - 1;
    next[id] = { ...rect, row: rect.row + i, h: last ? rect.h - i : 1 };
  });
  return next;
}

// The template once `added` tiles join the tile at `index` (its place in the
// list before any tile of this block was added).
function templateWith(template, index, added) {
  if (!isObject(template)) return template;
  const params = isObject(template.params) ? template.params : {};
  const count = (value) => (Number.isInteger(value) && value >= 1 ? value : 1);
  if (template.id === 'layout/stack') return template;
  if (template.id === 'layout/pair') {
    return index < count(params.first) ? { ...template, params: { ...params, first: count(params.first) + added } } : template;
  }
  if (template.id === 'layout/over') {
    return index < count(params.top) ? { ...template, params: { ...params, top: count(params.top) + added } } : template;
  }
  return { ...STACK };
}

// The block's content in the 0.16 shape, with where each tile went:
// `places[i]` is the new index of the tile that was at i, and `reasons[i]`
// the new index of the tile now holding its reasons.
function followUp(content) {
  if (!isObject(content) || !Array.isArray(content.tiles) || !content.tiles.some(hasJustification)) return null;

  const before = content.tiles;
  const taken = new Set(before.map((t) => (isObject(t) ? t.id : undefined)).filter((id) => typeof id === 'string'));
  const said = [isObject(content.stem) ? wordsOf(content.stem.text) : '', ...before.map((t) => (isObject(t) ? wordsOf(t.text) : ''))]
    .join('\n').toLowerCase();
  const askTrueFalse = !said.includes('true or false');
  const askJustify = !said.includes('justify');
  // Letter the parts only where this step makes the question's only parts.
  const splits = (t) => hasJustification(t) && reasonsOf(t).length > 0;
  const hasPart = (t) => typeof t.part === 'string' && t.part !== '';
  const letter = !before.some((t) => isObject(t) && (hasPart(t) || (t.marking !== undefined && !splits(t))));
  let lettered = 0;

  const layout = isObject(content.layout) ? content.layout : null;
  let slide = layout && isObject(layout.slide) ? layout.slide : null;
  let template = layout ? layout.template : undefined;
  let unpinned = false;
  const followUps = new Map();   // tile id → the ids of the tiles added for it
  const places = [];
  const reasonPlaces = [];
  const tiles = [];

  before.forEach((tile, index) => {
    if (!hasJustification(tile)) {
      places[index] = tiles.length;
      tiles.push(tile);
      return;
    }
    const { justification, ...options } = tile.options;
    const reasons = reasonsOf(tile);
    if (!reasons.length) {
      places[index] = tiles.length;
      tiles.push({ ...tile, options });
      return;
    }
    const base = typeof tile.id === 'string' && tile.id ? tile.id : 'tile';
    let first = typeof tile.part === 'string' && tile.part ? tile.part : null;
    let second = first;
    if (letter && lettered + 2 <= LETTERS.length) {
      first = LETTERS[lettered];
      second = LETTERS[lettered + 1];
      lettered += 2;
    }
    const part = (value) => (value ? { part: value } : {});

    const group = [];
    if (askTrueFalse) group.push({ id: freshId(`${base}-ask`, taken), text: askDoc(ASK_TRUE_FALSE), ...part(first) });
    const { part: _was, ...rest } = tile;
    places[index] = tiles.length + group.length;
    group.push({ ...rest, options, ...part(first) });
    if (askJustify) group.push({ id: freshId(`${base}-justify`, taken), text: askDoc(ASK_JUSTIFY), ...part(second) });
    reasonPlaces[index] = tiles.length + group.length;
    group.push({ ...reasonTile(tile, reasons, freshId(`${base}-reason`, taken)), ...part(second) });
    tiles.push(...group);

    const added = group.length - 1;
    template = templateWith(template, index, added);
    if (typeof tile.id !== 'string' || !tile.id) {
      // A tile with no id has no place in a pinned grid to share.
      if (slide) unpinned = true;
      return;
    }
    followUps.set(tile.id, group.map((t) => t.id).filter((id) => id !== tile.id));
    if (slide && !unpinned) {
      const shared = sharePinned(slide, tile.id, group.map((t) => t.id));
      if (shared) slide = shared;
      else unpinned = true;
    }
  });

  const next = { ...content, tiles };
  if (layout && tiles.length !== before.length) {
    const { slide: _pinned, template: _template, ...others } = layout;
    next.layout = { ...others };
    if (slide && !unpinned) next.layout.slide = slide;
    if (template !== undefined) next.layout.template = template;
    else if (unpinned) next.layout.template = { ...STACK };
  }
  if (followUps.size && Array.isArray(content.beats)) {
    next.beats = content.beats.map((beat) => {
      if (!Array.isArray(beat)) return beat;
      const out = [];
      for (const op of beat) {
        out.push(op);
        // A whole-tile reveal or hide: no sub-address of the tile.
        const whole = isObject(op) && followUps.has(op.tile)
          && Object.keys(op).every((k) => k === 'tile' || k === 'op' || k === 'answer')
          && (op.op === undefined || op.op === 'reveal' || op.op === 'hide');
        if (whole) for (const id of followUps.get(op.tile)) out.push({ ...op, tile: id });
      }
      return out;
    });
  }
  return { content: next, places, reasonPlaces };
}

/** A block's content in the 0.16 shape; the same reference when nothing changes. */
export function justificationFollowUpContent(content) {
  const moved = followUp(content);
  return moved ? moved.content : content;
}

// A source record's field path, after the tiles moved.
function movedField(field, places, reasonPlaces) {
  if (typeof field !== 'string') return field;
  const match = /^tiles\.(\d+)(\..*)?$/.exec(field);
  if (!match) return field;
  const index = Number(match[1]);
  const rest = match[2] || '';
  const reason = /^\.options\.justification\.options(\..*)?$/.exec(rest);
  if (reason && reasonPlaces[index] !== undefined) return `tiles.${reasonPlaces[index]}.options.options${reason[1] || ''}`;
  return places[index] === undefined ? field : `tiles.${places[index]}${rest}`;
}

export function migrateLessonTo016(resource) {
  if (!isObject(resource) || !isObject(resource.blocks)) return isObject(resource) ? { ...resource } : resource;
  let blocks = null;
  for (const [blockId, block] of Object.entries(resource.blocks)) {
    if (!isObject(block)) continue;
    const moved = followUp(block.content);
    if (!moved) continue;
    blocks = blocks || { ...resource.blocks };
    const next = { ...block, content: moved.content };
    if (Array.isArray(block.elements)) {
      next.elements = block.elements.map((ref) => {
        if (!isObject(ref)) return ref;
        const field = movedField(ref.field, moved.places, moved.reasonPlaces);
        return field === ref.field ? ref : { ...ref, field };
      });
    }
    blocks[blockId] = next;
  }
  return blocks ? { ...resource, blocks } : { ...resource };
}

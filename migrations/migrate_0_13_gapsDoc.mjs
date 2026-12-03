/**
 * 0.12 to 0.13: a gaps tile's text is rich text.
 *
 * Before, `gaps.template` was an array of plain-text runs and blanks,
 * `[{ text } | { blank }]`, and each `gaps.wordBank` entry was a plain
 * string. Plain strings could not carry mathematics, so a cloze printed
 * "x = " in letters beside a stem that typeset the same x, and emphasis
 * travelled as markdown asterisks that only one surface read.
 *
 * After, `gaps.template` is a rich-text document like every other text
 * field, with an inline `gap` node, `{ type: 'gap', attrs: { id } }`, where
 * each blank sits; and each word-bank entry is a rich-text document.
 * `blanks[]` and the key, both by blank id, are unchanged.
 *
 *   1. Each text run becomes text nodes in one paragraph. Markdown emphasis
 *      in a run (`**bold**`, `*italic*`, the only markup any renderer read)
 *      becomes a bold or italic mark; the asterisks go. A line break in a
 *      run becomes a hardBreak node. Nothing else in the text changes.
 *   2. Each `{ blank: id }` becomes a gap node with that id.
 *   3. Each word-bank string becomes a one-paragraph document, its markdown
 *      read the same way.
 *   4. A template or entry that is already a document is left as it is.
 *   5. Version stamping is the chain's job (index.mjs).
 *
 * Pure and idempotent. The same conversion reads the string shorthand an
 * author may write (`"x = {{x}} cm"`, or runs of three or more underscores
 * taking the blank ids in order), so a document written either way lands in
 * the same shape.
 */

export const GAP_NODE = 'gap';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isDoc = (v) => isObject(v) && v.type === 'doc';

// Markdown emphasis as the web renderer read it: **bold** or *italic*, never
// across a line break, never nested.
const EMPHASIS = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g;

/**
 * Inline nodes for one run of plain text: text nodes carrying bold or italic
 * marks where the run had markdown emphasis, hardBreak nodes where it had a
 * line break. An empty run gives no nodes.
 */
export function inlineNodesFromText(text) {
  const nodes = [];
  const lines = String(text ?? '').split('\n');
  lines.forEach((line, li) => {
    if (li > 0) nodes.push({ type: 'hardBreak' });
    for (const token of line.split(EMPHASIS)) {
      if (!token) continue;
      if (token.length > 4 && token.startsWith('**') && token.endsWith('**')) {
        nodes.push({ type: 'text', text: token.slice(2, -2), marks: [{ type: 'bold' }] });
      } else if (token.length > 2 && token.startsWith('*') && token.endsWith('*') && !token.startsWith('**')) {
        nodes.push({ type: 'text', text: token.slice(1, -1), marks: [{ type: 'italic' }] });
      } else {
        nodes.push({ type: 'text', text: token });
      }
    }
  });
  return nodes;
}

/**
 * The legacy token array from the string shorthand: `{{id}}` names a blank;
 * a run of three or more underscores takes the next blank id in order (and
 * stays as prose when the ids have run out).
 */
export function tokensFromShorthand(source, blanks) {
  const text = String(source ?? '');
  const ids = Array.isArray(blanks)
    ? blanks.map((b) => (isObject(b) ? b.id : undefined)).filter((id) => typeof id === 'string' && id)
    : [];
  const out = [];
  const push = (seg) => {
    const last = out[out.length - 1];
    if (seg.text !== undefined && last && last.text !== undefined) last.text += seg.text;
    else out.push(seg);
  };
  const re = /\{\{([^}]+)\}\}|_{3,}/g;
  let cursor = 0;
  let next = 0;
  let m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > cursor) push({ text: text.slice(cursor, m.index) });
    if (m[1]) push({ blank: m[1] });
    else if (next < ids.length) push({ blank: ids[next++] });
    else push({ text: m[0] });
    cursor = re.lastIndex;
  }
  if (cursor < text.length) push({ text: text.slice(cursor) });
  return out;
}

/** A one-paragraph document holding these inline nodes. */
function paragraphDoc(inline) {
  return { type: 'doc', content: [inline.length ? { type: 'paragraph', content: inline } : { type: 'paragraph' }] };
}

/**
 * Any accepted form of a gaps template, as the document: a document comes
 * back as it is; the legacy token array and the string shorthand convert.
 */
export function gapsTemplateDoc(template, blanks) {
  if (isDoc(template)) return template;
  const tokens = Array.isArray(template) ? template : tokensFromShorthand(template, blanks);
  const inline = [];
  for (const seg of tokens) {
    if (!isObject(seg)) continue;
    if (typeof seg.blank === 'string') inline.push({ type: GAP_NODE, attrs: { id: seg.blank } });
    else if (typeof seg.text === 'string') inline.push(...inlineNodesFromText(seg.text));
  }
  return paragraphDoc(inline);
}

/** A word-bank entry as a document: a document as it is, a string converted. */
export function wordBankEntryDoc(entry) {
  if (isDoc(entry)) return entry;
  return paragraphDoc(inlineNodesFromText(typeof entry === 'string' ? entry : ''));
}

/** The blank ids a template document places, in reading order (repeats kept). */
export function gapIds(doc) {
  const ids = [];
  const walk = (n) => {
    if (!isObject(n)) return;
    if (n.type === GAP_NODE) {
      if (isObject(n.attrs) && typeof n.attrs.id === 'string') ids.push(n.attrs.id);
      return;
    }
    if (Array.isArray(n.content)) n.content.forEach(walk);
  };
  walk(doc);
  return ids;
}

/**
 * A gaps payload with its template and word bank as documents. The same
 * object back when both already are.
 */
export function gapsPayloadToDocs(gaps) {
  if (!isObject(gaps)) return gaps;
  const templateIsDoc = gaps.template === undefined || isDoc(gaps.template);
  const bankIsDocs = !Array.isArray(gaps.wordBank) || gaps.wordBank.every(isDoc);
  if (templateIsDoc && bankIsDocs) return gaps;
  const next = { ...gaps };
  if (!templateIsDoc) next.template = gapsTemplateDoc(gaps.template, gaps.blanks);
  if (!bankIsDocs) next.wordBank = gaps.wordBank.map(wordBankEntryDoc);
  return next;
}

export function migrateLessonTo013(resource) {
  if (!isObject(resource) || !isObject(resource.blocks)) return resource;
  let blocks = null;
  for (const [blockId, block] of Object.entries(resource.blocks)) {
    if (!isObject(block) || block.type !== 'bento' || !isObject(block.content)) continue;
    const tiles = Array.isArray(block.content.tiles) ? block.content.tiles : null;
    if (!tiles) continue;
    let changed = false;
    const nextTiles = tiles.map((tile) => {
      if (!isObject(tile) || !isObject(tile.gaps)) return tile;
      const gaps = gapsPayloadToDocs(tile.gaps);
      if (gaps === tile.gaps) return tile;
      changed = true;
      return { ...tile, gaps };
    });
    if (!changed) continue;
    blocks = blocks || { ...resource.blocks };
    blocks[blockId] = { ...block, content: { ...block.content, tiles: nextTiles } };
  }
  return blocks ? { ...resource, blocks } : { ...resource };
}

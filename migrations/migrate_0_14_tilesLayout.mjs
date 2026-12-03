/**
 * 0.13 to 0.14: the block is named `tiles`, and its slide layout leaves the
 * tiles.
 *
 * The one block type was `bento`, a name for a slide look. It is `tiles`: a
 * block made of tiles, which every surface lays out its own way.
 *
 * Before, every tile carried its own place on the 12-column slide grid,
 * `cell: { col, row, w, h }`. Only the slides read that grid (the canvas and
 * PPTX through the slides); web, print and DOCX read tiles in list order. So
 * one surface's layout sat inside the content.
 *
 * After, a tile holds content only, and the block's content carries its
 * layout: `content.layout.slide[tileId] = { col, row, w, h }`, a slide grid
 * pinned by its author. A block may instead name a layout template,
 * `content.layout.template`, which every surface draws (docs/TEMPLATES.md);
 * nothing written before 0.14 names one, so this step only moves the grid.
 *
 *   1. `type: 'bento'` becomes `type: 'tiles'`.
 *   2. Each tile's `cell` moves to `content.layout.slide[tile.id]`, and the
 *      tile loses `cell`. A tile with no id keeps its cell where it is: the
 *      layout cannot name it, and the validator reports the tile.
 *   3. A block with no tiles (a projection block) gets no layout.
 *   4. A block already in the new shape is left as it is.
 *   5. Version stamping is the chain's job (index.mjs).
 *
 * Pure and idempotent. Dependency-free, like every public step.
 */

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const TILE_BLOCK_TYPES = ['bento', 'tiles'];

/** A block's content in the 0.14 shape; the same reference when nothing changes. */
export function tilesLayoutContent(content) {
  if (!isObject(content) || !Array.isArray(content.tiles)) return content;
  const moving = content.tiles.filter((t) => isObject(t) && typeof t.id === 'string' && t.id && isObject(t.cell));
  if (!moving.length) return content;
  const layout = isObject(content.layout) ? content.layout : {};
  const slide = { ...(isObject(layout.slide) ? layout.slide : {}) };
  const tiles = content.tiles.map((t) => {
    if (!moving.includes(t)) return t;
    const { cell, ...rest } = t;
    if (!(t.id in slide)) slide[t.id] = { col: cell.col, row: cell.row, w: cell.w, h: cell.h };
    return rest;
  });
  return { ...content, tiles, layout: { ...layout, slide } };
}

/** One block in the 0.14 shape; the same reference when nothing changes. */
export function tilesLayoutBlock(block) {
  if (!isObject(block) || !TILE_BLOCK_TYPES.includes(block.type)) return block;
  const content = isObject(block.content) ? tilesLayoutContent(block.content) : block.content;
  if (block.type === 'tiles' && content === block.content) return block;
  return { ...block, type: 'tiles', content };
}

export function migrateLessonTo014(resource) {
  if (!isObject(resource) || !isObject(resource.blocks)) return isObject(resource) ? { ...resource } : resource;
  let blocks = null;
  for (const [blockId, block] of Object.entries(resource.blocks)) {
    const next = tilesLayoutBlock(block);
    if (next === block) continue;
    blocks = blocks || { ...resource.blocks };
    blocks[blockId] = next;
  }
  return blocks ? { ...resource, blocks } : { ...resource };
}

/**
 * 0.14 to 0.15: a question's set and number leave its heading.
 *
 * Before, a question block's `heading` did three jobs, and a reader told
 * them apart by the wording: "Question 3" was the question's position,
 * "Task A" was the set it belonged to, and anything else was a title.
 *
 * After, each has its own field on the block:
 *
 *   set      the name of the set the question belongs to ("Task A"). The
 *            question blocks of one section that follow each other with the
 *            same `set` are one set; a reader shows the name once.
 *   number   the question's number as its source gives it (3). A question
 *            without one is counted by the reader, on from the one before.
 *   heading  a title, shown as written.
 *
 * This step reads the old wording one last time, on blocks with
 * `role: 'question'` only:
 *
 *   1. A heading that is only a position ("Question 3", "Q3", "3.",
 *      "Part 4") becomes `number: 3`.
 *   2. A heading that names a set ("Task A", "Check 1", "Exercise 2")
 *      becomes `set`.
 *   3. A heading that names a set and then a position ("Task A, question 2",
 *      "Exercise 2: Q3") becomes `set` and `number`.
 *   4. In each case the heading is removed. Any other heading is a title
 *      and stays, as does the heading of a block that already carries `set`
 *      or `number`.
 *   5. Version stamping is the chain's job (index.mjs).
 *
 * Pure and idempotent. Dependency-free, like every public step.
 */

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const POSITION = /^(?:questions?|q|parts?)?\s*[.:]?\s*(\d+)\s*[.:]?$/i;
const NAME = '(?:task|activity|exercise|check|challenge|problem|practice|question|q|part)(?:\\s*\\d+|\\s+[a-z])(?:\\s*\\([a-z0-9]+\\))?';
const NAMES = new RegExp(`^${NAME}(?:\\s*[,:]\\s*${NAME})*$`, 'i');
const LAST_POSITION = /^(.*\S)\s*[,:]\s*(?:questions?|q|parts?)\s*(\d+)$/i;

/**
 * What a 0.14 question heading said: `{ set?, number? }`, or null for a
 * title (or no heading at all).
 */
export function readQuestionHeading(heading) {
  const text = (typeof heading === 'string' ? heading : '').trim();
  if (!text) return null;
  const position = POSITION.exec(text);
  if (position) return wholeNumber(position[1]) ? { number: Number(position[1]) } : null;
  const name = text.replace(/\s*[.:]$/, '');
  if (!NAMES.test(name)) return null;
  const last = LAST_POSITION.exec(name);
  if (last && wholeNumber(last[2])) return { set: last[1], number: Number(last[2]) };
  return { set: name };
}

// A number a reader can count on from: 1 or more, and not too long to be one.
function wholeNumber(digits) {
  return digits.length <= 6 && Number(digits) >= 1;
}

/** One block in the 0.15 shape; the same reference when nothing changes. */
export function questionNamesBlock(block) {
  if (!isObject(block) || block.role !== 'question') return block;
  if (block.set !== undefined || block.number !== undefined) return block;
  const said = readQuestionHeading(block.heading);
  if (!said) return block;
  const { heading, ...rest } = block;
  return { ...rest, ...said };
}

export function migrateLessonTo015(resource) {
  if (!isObject(resource) || !isObject(resource.blocks)) return isObject(resource) ? { ...resource } : resource;
  let blocks = null;
  for (const [blockId, block] of Object.entries(resource.blocks)) {
    const next = questionNamesBlock(block);
    if (next === block) continue;
    blocks = blocks || { ...resource.blocks };
    blocks[blockId] = next;
  }
  return blocks ? { ...resource, blocks } : { ...resource };
}

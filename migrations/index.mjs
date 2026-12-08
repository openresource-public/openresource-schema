/**
 * Bring a resource forward to the current schema version.
 *
 *   import { migrate } from './migrations/index.mjs';
 *   const { resource, applied, status } = migrate(oldResource);
 *
 * Dependency-free. Each step is a pure function from one minor to the next;
 * the chain is keyed on major.minor (a patch is additive, so no step is ever
 * keyed on one) and the head step stamps the full current version. Every
 * step is idempotent. Fixtures for each step are in ./fixtures/, one file
 * per step: `before` and the `after` this chain must produce.
 *
 * Scope. The chain covers documents whose blocks are all of the one block
 * type (`bento` before 0.14, `tiles` from it), which is every document
 * written since the block consolidation of July 2026. Earlier documents carry retired block types (`content_text`,
 * `question_choice`, `primitive_layered` and others); those types have no
 * mechanical mapping to tiles, so such a document is reported as
 * `unsupported`, naming the types found, and returned untouched. The
 * version stamp alone does not tell the two apart: the consolidation happened
 * under 0.11 without a version change.
 *
 * CURRENT is written by the release tooling; it always equals versions.json.
 */

import { migrateLessonTo010 } from './migrate_0_10_objectiveBlocks.mjs';
import { migrateLessonTo012 } from './migrate_0_12_projectionCollapse.mjs';
import { migrateLessonTo013 } from './migrate_0_13_gapsDoc.mjs';
import { migrateLessonTo014 } from './migrate_0_14_tilesLayout.mjs';
import { migrateLessonTo015 } from './migrate_0_15_questionNames.mjs';
import { migrateLessonTo016 } from './migrate_0_16_justificationFollowUp.mjs';

export const CURRENT = '0.16.1';

export function parseVersion(value) {
  if (typeof value !== 'string') return null;
  const m = /^(\d+)\.(\d+)(?:\.(\d+))?$/.exec(value.trim());
  if (!m) return null;
  return { major: Number(m[1]), minor: Number(m[2]), patch: m[3] === undefined ? 0 : Number(m[3]) };
}

export function minorOf(value) {
  const v = parseVersion(value);
  return v ? `${v.major}.${v.minor}` : null;
}

// 0.10 to 0.11 was additive (the artefact became a resource, no stored
// field moved), so the step is the identity; it exists to carry the chain.
function migrateLessonTo011(resource) {
  return { ...resource };
}

export const MIGRATIONS = [
  { from: '0.9',  to: '0.10',   name: 'migrate_0_10_objectiveBlocks',    migrate: migrateLessonTo010 },
  { from: '0.10', to: '0.11',   name: 'migrate_0_11_additive',           migrate: migrateLessonTo011 },
  { from: '0.11', to: '0.12',   name: 'migrate_0_12_projectionCollapse', migrate: migrateLessonTo012 },
  { from: '0.12', to: '0.13',   name: 'migrate_0_13_gapsDoc',            migrate: migrateLessonTo013 },
  { from: '0.13', to: '0.14',   name: 'migrate_0_14_tilesLayout',        migrate: migrateLessonTo014 },
  { from: '0.14', to: '0.15',   name: 'migrate_0_15_questionNames',      migrate: migrateLessonTo015 },
  { from: '0.15', to: CURRENT,  name: 'migrate_0_16_justificationFollowUp', migrate: migrateLessonTo016 },
];

// A breaking change lands before the release that names it, so its step is
// written as the head, `to: CURRENT`, while CURRENT is still on the step's
// own `from` minor. Until the release moves CURRENT on, that head is STAGED:
// its shape is checked here, and migrate() does not walk it (a document on
// that minor is current).
export const STAGED = minorOf(MIGRATIONS[MIGRATIONS.length - 1].from) === minorOf(CURRENT);

// Every step starts where the one before it ends, and the chain ends at
// CURRENT: a new minor needs a new step (the identity, for an additive
// change), or a document at the skipped minor would never be walked
// forward. Checked at load so a release that forgets the step fails before
// anything ships.
{
  const next = (v) => `${v.major}.${v.minor + 1}`;
  for (let i = 0; i < MIGRATIONS.length; i++) {
    const step = MIGRATIONS[i];
    const from = parseVersion(step.from); const to = parseVersion(step.to);
    if (!from || !to) throw new Error(`migrations: step ${step.name} has a malformed version`);
    if (STAGED && i === MIGRATIONS.length - 1) continue;
    const consecutive = (to.major === from.major && to.minor === from.minor + 1) || (to.major === from.major + 1 && to.minor === 0);
    if (!consecutive) throw new Error(`migrations: step ${step.name} goes from ${step.from} to ${step.to}; steps move one minor at a time`);
    if (i > 0 && minorOf(MIGRATIONS[i - 1].to) !== minorOf(step.from)) throw new Error(`migrations: step ${step.name} starts at ${step.from} but the step before ends at ${MIGRATIONS[i - 1].to}`);
    if (i < MIGRATIONS.length - 1 && step.to === CURRENT) throw new Error(`migrations: only the last step may end at CURRENT; ${step.name} does`);
  }
  const head = MIGRATIONS[MIGRATIONS.length - 1];
  if (head.to !== CURRENT) throw new Error(`migrations: the chain ends at ${head.to} but CURRENT is ${CURRENT}; add the ${next(parseVersion(head.to))} step`);
}

/** The one block type, by the name of its day: `bento` before 0.14, `tiles` from it. */
const BLOCK_TYPE_NAMES = ['bento', 'tiles'];

/** Block types in the document that are not the one block type, in first-seen order. */
export function retiredBlockTypes(resource) {
  const found = [];
  const blocks = resource && typeof resource === 'object' && resource.blocks && typeof resource.blocks === 'object' ? resource.blocks : {};
  for (const block of Object.values(blocks)) {
    const type = block && typeof block === 'object' ? block.type : undefined;
    if (!BLOCK_TYPE_NAMES.includes(type) && !found.includes(type)) found.push(type);
  }
  return found;
}

/**
 * @param {object} resource
 * @returns {{ resource: object, applied: string[], status: 'current' | 'migrated' | 'newer' | 'unknown' | 'unsupported', unsupportedTypes?: string[] }}
 *   `current`: already at the current minor. `migrated`: walked forward.
 *   `newer`: a later minor than this chain knows; a reader refuses it
 *   (VERSIONING.md, OR-VER-023). `unsupported`: carries block types from
 *   before the consolidation, listed in `unsupportedTypes`; returned as is.
 *   `unknown`: no version, or one the chain has no step for; returned as is.
 */
export function migrate(resource) {
  if (!resource || typeof resource !== 'object') return { resource, applied: [], status: 'unknown' };
  let current = resource;
  const declared = current.meta && typeof current.meta === 'object' ? current.meta.schemaVersion : undefined;
  let version = minorOf(declared);
  const applied = [];
  const unsupportedTypes = retiredBlockTypes(resource);
  if (unsupportedTypes.length) return { resource, applied, status: 'unsupported', unsupportedTypes };
  if (version === minorOf(CURRENT)) return { resource, applied, status: 'current' };
  const d = parseVersion(declared); const c = parseVersion(CURRENT);
  if (d && (d.major > c.major || (d.major === c.major && d.minor > c.minor))) return { resource, applied, status: 'newer' };
  for (const step of MIGRATIONS) {
    if (STAGED && step === MIGRATIONS[MIGRATIONS.length - 1]) break;
    if (minorOf(step.from) !== version) continue;
    const next = step.migrate(current);
    current = {
      ...next,
      meta: { ...(next.meta && typeof next.meta === 'object' ? next.meta : {}), schemaVersion: step.to },
    };
    version = minorOf(step.to);
    applied.push(step.name);
  }
  return { resource: current, applied, status: applied.length ? 'migrated' : 'unknown' };
}

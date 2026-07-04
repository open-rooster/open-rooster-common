#!/usr/bin/env node
// Drift guard for the open.rooster protocol family.
//
// The cv and jobs standards are deliberately SELF-CONTAINED: each inlines the
// shared `provenance` object and the shared enum vocabularies rather than
// $ref-ing across domains. This script is the single source of truth that keeps
// those inlined copies from diverging. It fails (non-zero exit) if any target
// schema's provenance object or shared enum values differ from the canonical
// definitions in this repo.
//
// Usage:
//   node check-drift.mjs                      # checks sibling ../open-rooster-cv and ../open-rooster-jobs
//   node check-drift.mjs path/to/a.schema.json path/to/b.schema.json
//
// No dependencies — plain Node.

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));

// ---- canonical definitions from this repo -----------------------------------
const canonicalProvenance = (() => {
  const doc = JSON.parse(readFileSync(join(here, 'schemas', 'provenance.schema.json'), 'utf8'));
  for (const k of ['$schema', '$id', 'title', 'description']) delete doc[k];
  return doc;
})();

const vocab = JSON.parse(readFileSync(join(here, 'vocabularies.json'), 'utf8')).vocabularies;
const vocabValues = Object.fromEntries(
  Object.entries(vocab).map(([name, list]) => [name, list.map((o) => o.value)]),
);

// ---- helpers ----------------------------------------------------------------
function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${stable(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}
const eq = (a, b) => stable(a) === stable(b);
const setEq = (a, b) => a.length === b.length && [...a].sort().join(',') === [...b].sort().join(',');

function collectEnums(node, out = []) {
  if (Array.isArray(node)) {
    for (const item of node) collectEnums(item, out);
  } else if (node && typeof node === 'object') {
    if (Array.isArray(node.enum)) out.push(node.enum);
    for (const v of Object.values(node)) collectEnums(v, out);
  }
  return out;
}

function defaultTargets() {
  const candidates = [
    join(here, '..', 'open-rooster-cv', 'schemas', 'open-rooster-cv-v0.1.schema.json'),
    join(here, '..', 'open-rooster-jobs', 'schemas', 'open-rooster-jobs-v0.1.schema.json'),
  ];
  return candidates.filter((p) => existsSync(p));
}

// ---- run --------------------------------------------------------------------
const argv = process.argv.slice(2);
const targets = argv.length ? argv.map((a) => resolve(a)) : defaultTargets();

if (!targets.length) {
  console.log('No target schemas found. Place open-rooster-cv and open-rooster-jobs as siblings, or pass paths.');
  process.exit(0);
}

let problems = 0;
for (const file of targets) {
  const label = file.replace(`${here}\\`, '').replace(`${here}/`, '');
  if (!existsSync(file)) {
    console.log(`  skip ${label} (not found)`);
    continue;
  }
  const schema = JSON.parse(readFileSync(file, 'utf8'));

  // 1. provenance object must be byte-identical to canonical.
  const prov = schema.$defs?.provenance;
  if (!prov) {
    console.log(`  ??   ${label}: no $defs.provenance found (skipped provenance check)`);
  } else if (eq(prov, canonicalProvenance)) {
    console.log(`  ok   ${label}: provenance matches canonical`);
  } else {
    problems += 1;
    console.log(`  DRIFT ${label}: provenance object differs from open-rooster-common canonical`);
  }

  // 2. Any enum that is clearly an instance of a canonical vocabulary must match
  //    it exactly. "Clearly an instance" = shares a majority of the vocabulary's
  //    values (>=2 and >= half), so a value like "other" that many vocabularies
  //    share does not cause false matches.
  const enums = collectEnums(schema);
  for (const [name, values] of Object.entries(vocabValues)) {
    const threshold = Math.max(2, Math.ceil(values.length / 2));
    for (const e of enums) {
      const shared = e.filter((v) => values.includes(v)).length;
      const looksLikeThisVocab = shared >= threshold;
      if (looksLikeThisVocab && !setEq(e, values)) {
        problems += 1;
        const extra = e.filter((v) => !values.includes(v));
        const missing = values.filter((v) => !e.includes(v));
        console.log(
          `  DRIFT ${label}: an enum matches vocabulary "${name}" but differs` +
            (extra.length ? ` (unexpected: ${extra.join(', ')})` : '') +
            (missing.length ? ` (missing: ${missing.join(', ')})` : ''),
        );
      }
    }
  }
}

if (problems) {
  console.log(`\n${problems} drift problem(s) found.`);
  process.exit(1);
}
console.log(`\nNo drift. ${targets.length} schema(s) consistent with open-rooster-common.`);

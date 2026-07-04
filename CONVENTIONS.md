# open.rooster — shared conventions

Every standard in the open.rooster family (`open.rooster.cv`, `open.rooster.jobs`,
and future members) follows the same design rules so the family feels like one
thing. New standards MUST adopt these; changes to them are proposed here.

## 1. Protocol block
Every document begins with a `protocol` object whose `name` and `version` are
JSON Schema `const`s (e.g. `{ "name": "open.rooster.jobs", "version": "0.1" }`),
plus an optional `extensions: string[]`.

## 2. Closed objects
Core objects set `additionalProperties: false`. Anything outside the core lives
under a top-level `extensions` object. This makes documents unambiguous and
lets validators reject typos and vendor lock-in fields.

## 3. Extensions namespace
`extensions` keys (and entries in `protocol.extensions`) match
`^[a-z0-9][a-z0-9.-]*(/[0-9]+\.[0-9]+)?$`, e.g. `"academic.cv/0.1"`,
`"healthcare.credentialing/0.1"`. Consumers MUST ignore extensions they do not
understand.

## 4. Standard value formats
- **Dates/times:** ISO 8601 (`date` or `date-time`).
- **Country:** ISO 3166-1 alpha-2 (`^[A-Z]{2}$`).
- **Currency:** ISO 4217 (`^[A-Z]{3}$`).
- **Language:** BCP 47-style tag (`^[a-z]{2,3}(-[A-Z]{2})?$`).

## 5. Metadata
Every document carries a `metadata` object with at least `createdAt` and
`language`, and MAY carry `updatedAt`, `sourceSystem`, `schemaUrl`,
`payloadHash`, and a `signature` (format unspecified before `1.0`).

## 6. Provenance (canonical here)
The `provenance` object — how an assertion came to be and whether it was verified
— is defined once in [`schemas/provenance.schema.json`](schemas/provenance.schema.json)
and inlined **byte-for-byte** into every standard. Do not diverge it per standard.

## 7. Shared vocabularies (canonical here)
Enumerations used by more than one standard — employment type, remote preference,
compensation period, provenance source, and the CV-side vocabularies — are
defined once in [`vocabularies.json`](vocabularies.json). Standards inline the
enum **values** (labels are display-only, non-normative).

## 8. Self-contained schemas + drift guard
Published schemas are **self-contained**: they inline provenance and vocabulary
values rather than `$ref`-ing across domains, so an adopter can fetch one file
and validate with no external resolution. To keep the inlined copies honest,
[`check-drift.mjs`](check-drift.mjs) fails CI whenever a standard's provenance
object or shared enum values diverge from the canonical definitions here.

## 9. Versioning
Protocol changes bump `protocol.version` and publish a new schema at a new `$id`
while keeping old versions resolvable. Editorial releases never change the
contract. See each standard's `VERSIONING.md`.

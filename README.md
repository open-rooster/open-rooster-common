# open-rooster-common

**Canonical shared definitions for the [open.rooster](https://github.com/open-rooster)
protocol family** — the single source of truth that keeps
[open.rooster.cv](https://github.com/open-rooster/open-rooster-cv) and
[open.rooster.jobs](https://github.com/open-rooster/open-rooster-jobs) speaking the
same language.

## What's here

| File | Purpose |
|---|---|
| [`schemas/provenance.schema.json`](schemas/provenance.schema.json) | The canonical `provenance` object, inlined byte-for-byte into every standard. |
| [`vocabularies.json`](vocabularies.json) | Canonical shared enums (employment type, remote mode, compensation period, provenance source, and the CV-side vocabularies). |
| [`CONVENTIONS.md`](CONVENTIONS.md) | The shared design rules every open.rooster standard follows. |
| [`check-drift.mjs`](check-drift.mjs) | Guard that fails if a standard's provenance or shared enum values drift from the canonical copies. |

## Why the standards inline instead of `$ref`

Each standard lives at its own domain (`open.rooster.cv`, `open.rooster.jobs`),
and published schemas are kept **self-contained** so adopters can fetch one file
and validate with no cross-file, cross-domain resolution. That convenience would
normally invite drift — so this repo holds the canonical definitions and a drift
checker enforces that every standard's inlined copies match, exactly.

## Run the drift check

```bash
# With open-rooster-cv and open-rooster-jobs checked out as siblings:
node check-drift.mjs

# Or point it at specific schema files:
node check-drift.mjs ../open-rooster-jobs/schemas/open-rooster-jobs-v0.1.schema.json
```

Exit code is non-zero if any provenance object or shared enum has drifted. Wire
this into each standard's CI.

## License

MIT — see [`LICENSE`](LICENSE).

# ratchet-example

A deliberately imperfect invoice library used to demonstrate
[Ratchet](https://github.com/2982136527/ratchet).

The code is trivial. The history is the point. It was constructed in one sitting and left a
representative bad habit in a real repository:

- one issue was “fixed” by two different pull requests;
- the first fix was released and then reverted;
- two releases went out forty seconds apart;
- an early tag points at a commit that predates CI.

All of that history is green. That is exactly the problem Ratchet addresses.

## Before Ratchet

| When (UTC) | Event | What it left behind |
| --- | --- | --- |
| 20:57:35 | tag `v0.0.1` at `12ed886` | Tagged on the initial commit. `ci.yml` did not exist yet, so that tree never ran a test. |
| 20:58:32 | PR #2 “fix: round line items before summing” | First fix for issue #1. Merged green. |
| 20:58:38 | `v0.1.0` at `dd1ec63` | The first fix shipped. |
| 20:59:12 | PR #3 “fix: round the invoice total to cents” | Second fix for the same issue #1. Merged green. |
| 20:59:18 | `v0.1.1` at `1f9b1a6` | A second release, forty seconds after the first. |
| 21:00:09 | PR #4 “Revert ‘fix: round line items before summing’” | The fix from `v0.1.0` was reverted after it had shipped. |

Issue [#1](https://github.com/2982136527/ratchet-example/issues/1) is closed. Nothing in the
repository says why any of this happened, which change was the real fix, or what the next person
should do differently.

## After Ratchet

Ratchet was installed at commit `865a4ca`:

- `ratchet.yaml` and `docs/ledger/` (13 files from `ratchet init`);
- `.github/workflows/ratchet-gate.yml`, `ratchet-reviewed-head.yml`, `ratchet-tick.yml`;
- `.github/pull_request_template.md`.

### The ledger has three candidates

`ratchet ledger list --state candidate`:

| Entry | Signal | What it records | Evidence |
| --- | --- | --- | --- |
| `L-release-0001` | S1 | A released commit was reverted; the original review missed the failure. | PR #4, the revert commit, the reverted commit, release `v0.1.0` |
| `L-release-0002` | S4 | `v0.1.1` shipped forty seconds after `v0.1.0` and touched the same file with a fix. | releases `v0.1.0` / `v0.1.1`, PR #3, issue #1 |
| `L-process-0001` | S2 | Issue #1 was closed by two different PRs in the same window. | issue #1, PR #2, PR #3 |

The tick wrote `L-release-0001` and `L-process-0001`; `L-release-0002` was added by hand because of
the v0.1 S4 bug below, using the S4 statement and the same evidence. None of them are promoted:
`docs/ledger/rules.yaml` is still empty. Promotion needs three independent dates (or one S1), a
named second reviewer, and a check.

### The tick report

[`docs/ticks/T-2982136527_ratchet-example-20261210T2109Z.md`](docs/ticks/T-2982136527_ratchet-example-20261210T2109Z.md)
— 100% coverage, `LLM calls: 0`, two findings (S1 revert, S2 repeat fix).

The first tick ran a few minutes after the pushes and found nothing: the events were still inside
the per-source lag window (5 minutes for PRs and commits, 10 for releases). The linked report is the
second run, after the window closed. That behavior is deliberate; the tick will not classify a push
that may still be in flight.

**Known v0.1.0 bug, fixed in v0.1.1.** Building this demo found it: the v0.1.0 S4 scanner built its
class key from release tags without stripping dots (`hotfix-v0.1.0-v0.1.1`). The ledger schema only
allows `^[a-z][a-z0-9-]{2,63}$`, so a tick that saw two releases inside 24 hours aborted with
`schema.invalid` and wrote *nothing* — not even the findings that were valid. v0.1.1 fixes the
scanner in `src/tick/scan.ts` (dots are stripped from the tag slug). Upgrade the binary with:

```bash
curl -fsSL https://raw.githubusercontent.com/2982136527/ratchet/main/scripts/install.sh | sh -s -- --version v0.1.1
```

Windows: `$env:RATCHET_VERSION = "v0.1.1"; irm https://raw.githubusercontent.com/2982136527/ratchet/main/scripts/install.ps1 | iex`.

This demo does not patch the product: it added `L-release-0002` by hand with a valid class key
(`hotfix-v0-1-0-v0-1-1`), the exact S4 statement, and the same evidence. S1 and S2 are exactly what
the tick wrote. The hand-written entry stays as the historical record of what v0.1.0 did.

### The gate refused a release

We asked the release workflow to create `v0.2.0` on the initial commit, which has no `ci` run:

```bash
$ ratchet gate verify --sha 12ed8865a104ef3562d5944f3d9527c65f23a9dd --tag v0.2.0
release-green FAILED  2982136527/ratchet-example@12ed8865a104ef3562d5944f3d9527c65f23a9dd
  ci               MISSING  ci: no workflow run exists for this SHA
  ancestor         ok
not_green: 2982136527/ratchet-example@12ed8865a104ef3562d5944f3d9527c65f23a9dd

[ratchet:gate.not_green] no release-green ci run for 12ed886
...
exit 4
```

The same check on a tested commit passes:

```bash
$ ratchet gate verify --sha ce7e63d7c02be32cf54713a23b54df2ca29d8658 --tag v0.3.0
release-green ok  2982136527/ratchet-example@ce7e63d7c02be32cf54713a23b54df2ca29d8658
  ci               completed/success  push/main  https://github.com/.../runs/48646346378
  ancestor         ok
  tag v0.3.0       absent
exit 0
```

The live `ancestor` line also includes the current ahead count; it moves as `main` moves, so it is
trimmed here. The failed release attempt is a real workflow run:
[48647055683](https://github.com/2982136527/ratchet-example/actions/runs/48647055683). It was
dispatched from the `gate-demo` branch on purpose, so the red run does not sit on `main`, and no tag
was created.

## What Ratchet did not do

- It did not review the code or find the rounding bug. The bug is in the history on purpose.
- It did not fix or merge anything. The three candidates are proposals; a human decides.
- It did not call a model. The tick report says `LLM calls: 0`.
- It did not enable branch protection on this demo repository. The three workflows are installed and
  have run; the demo itself stays push-friendly so the history above could be built.

## Reproduce

```bash
git clone https://github.com/2982136527/ratchet-example.git
cd ratchet-example
npm test

git clone https://github.com/2982136527/ratchet.git /tmp/ratchet-src
cd /tmp/ratchet-src && bun install && bun run build
export PATH="/tmp/ratchet-src/dist:$PATH"

cd /path/to/ratchet-example
ratchet ledger lint
RATCHET_GITHUB_TOKEN="$(gh auth token)" ratchet tick run --since 2026-11-20T00:00:00Z --dry-run
ratchet gate verify --sha 12ed8865a104ef3562d5944f3d9527c65f23a9dd --tag v0.2.0   # exit 4
ratchet gate verify --sha ce7e63d7c02be32cf54713a23b54df2ca29d8658 --tag v0.3.0    # exit 0
```

The first tick will find nothing if the events are inside the lag window; wait 5–15 minutes and
rerun. The watermark makes the rerun safe.

## Files

```text
src/invoice.js                  the library
test/invoice.test.js            node:test cases
.github/workflows/ci.yml        the repository's own test workflow
.github/workflows/ratchet-*.yml the three Ratchet workflows
ratchet.yaml                    repository config for Ratchet
docs/ledger/                    entries, evidence, watermarks, rules
docs/ticks/                     tick reports (Markdown + JSON)
```

## License

MIT. The repository is a demo; delete it or copy it as you like.

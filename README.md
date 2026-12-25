<p align="center">
  <img src="assets/banner.svg" alt="html-to-code-handoff" width="880">
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT"></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A518-green.svg" alt="Node 18+">
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen.svg" alt="zero dependencies">
</p>

<p align="center"><b>English</b> · <a href="README.vi.md">Tiếng Việt</a></p>

# html-to-code-handoff

**Turns a design handoff into a reviewed parity table, plus a list of the places where the design's notes and its
code disagree - for the designer to decide.** A Claude Code plugin.

> **Demo GIF — not recorded yet.** Record a 15–20 second clip following
> [docs/demo-script.md](docs/demo-script.md), save it as `assets/demo.gif`, and replace this
> block with the image line that file shows.

## Why - three lines, with numbers

- **It leaves a record instead of a "done".** Each behaviour in the design becomes a row with a status that a person
  signs off. In the benchmark the plugin ended all 4 of its runs with "not done yet" and a list of what was unverified;
  a plain agent opened 3 of 6 runs with "done" (no run could execute tests - part of the reason).
- **Contradictions go to a person.** Where the design's notes and its own code disagreed, the plugin handed all 4 such
  places to a human in the benchmark; a plain agent picked a side itself in all 6 cases, and on the small screen (3 runs)
  said nothing about it. Not fully blind-judged; the 4 places were listed after seeing the runs.
- **It costs more, and it does not catch more.** On planted gaps it found nothing a plain agent missed, at ~7-8x the tokens
  for the full process, or ~3.8x in light mode. Small benchmark, n = 1-2 per screen - see [Benchmark](#benchmark).

## The problem

A design lands. Someone builds it. The build looks right, the linter is green, the type checker is
green, nothing is red anywhere.

Two weeks later a user reports that the row marked "rejected" never asks for a reason, that people
without edit permission can still edit, and that hitting "discard changes" by mistake wipes
everything with no confirmation.

None of that is bad code. It is **behaviour that was never carried across** — and no tool you
already run can see it, because there is nothing to compare against. The design is a file; the
code is a file; nobody ever put the two side by side and counted.

## What this does

Four phases, four commands. The method is the product; the scripts only make the gaps that the table
records hard to hide.

| Command | Phase | What it does |
|---|---|---|
| `/html-to-code-handoff:method` | — | The method itself: four phases, five statuses, how to read each kind of design source |
| `/html-to-code-handoff:scan <design.html>` | 1 — inventory | Builds a parity-table skeleton from the design. A zero-dependency Node scanner counts lookup-map **keys**, conditionals, handlers, messages and demo states |
| `/html-to-code-handoff:convert <screen>` | 2 — build | Builds against the filled table, tags each piece of logic with a `@parity` trace code, and records every cut in a deviation list instead of dropping it quietly |
| `/html-to-code-handoff:review <screen>` | 3 — grade | Hands each screen to a **separate, read-only** auditor agent that never saw why the builder cut anything, then exports `DIFF.md` for the designer |

Phase 4 has no command on purpose: **open every state and look at it.** A test only catches what
its author already thought of, which is exactly the blind spot this method exists to cover.

### The number that matters

The scanner reads the design and counts. On the worked example in this repo:

```
$ node scripts/scan-design.mjs examples/expense-claim/design/expense-claim.html --out-auto
Đã dò 57 dòng từ expense-claim.html:
  trường nhập 6 · bấm được 5 · bảng nhánh 2 (7 khoá)
  hàm xử lý 17 · điều kiện 14 · dữ liệu màn 5 · state demo 4 · thông báo 4
```

(The scanner prints in Vietnamese. In English: 57 rows from expense-claim.html - inputs 6 · clickables 5 · lookup maps 2
(7 keys) · handlers 17 · conditionals 14 · screen data 5 · demo states 4 · messages 4.)

**Seven keys across two lookup maps.** That count is something a machine gets right and a person
can easily get wrong - a four-key map covered by three branches runs fine, passes every check, and
loses a business rule. (The benchmark deliberately left lookup maps out, so this is not measured.)

The scanner **only ever reads the design file.** It never reads your code and never claims your
code is complete. Putting the two numbers side by side is a human step, by design.

## Install

```bash
claude plugin marketplace add datonefeed/html-to-code-handoff
claude plugin install html-to-code-handoff@handoff-marketplace
```

One step, Claude Code 2.1.275+ — inside a session:

```
/plugin install html-to-code-handoff --marketplace datonefeed/html-to-code-handoff
```

or from a shell:

```bash
claude plugin install html-to-code-handoff --marketplace datonefeed/html-to-code-handoff
```

Try it without installing:

```bash
git clone https://github.com/datonefeed/html-to-code-handoff
claude --plugin-dir ./html-to-code-handoff
```

Needs Node 18 or newer. No npm install — the scripts use only what ships with Node.

### "Host key verification failed" when installing or updating

Claude Code fetches the plugin with git. It tries SSH first and falls back to HTTPS when SSH fails -
but not when your machine has never seen GitHub's SSH host key: then it stops at
`No ED25519 host key is known for github.com … Host key verification failed`. Add the key once,
after checking its fingerprint against GitHub's official page ("GitHub's SSH key fingerprints"):

```bash
ssh-keyscan -t ed25519 github.com > github.key
ssh-keygen -lf github.key        # must print the ED25519 fingerprint published by GitHub
cat github.key >> ~/.ssh/known_hosts
```

Do not add the key if the fingerprint differs. Then run the install or `claude plugin update` again.

## Quick start

```bash
/html-to-code-handoff:scan design/checkout.html
```

Fill the **"what should it actually do"** column by reading the design's behaviour, not its markup.
That column is the expensive part and the only part a script cannot do for you.

```bash
/html-to-code-handoff:convert checkout
/html-to-code-handoff:review checkout
```

Then open every state listed at the bottom of the table and look at it.

**A small screen** (about 20 rows or fewer)? Whoever signs the table can change `| Quy trình | đủ |` to
`| Quy trình | nhẹ - <reason> |`: phase 3 is skipped, at ~43% of the full cost in one measured run (building directly is
cheaper still), and the self-check that replaces phase 3 was not exercised in that run. The skills tell the agent never
to change that row itself, and `check-parity` prints a reminder on every run that no second role has read the code
([decision 0006](docs/decisions/0006-che-do-nhe.md)).

**Got a link from a design tool's Hand off button?** Paste it. The plugin checks it is a design and offers
`/html-to-code-handoff:scan <link>` before any code is written - an experimental path; the guaranteed one is the design's
original files. See [Design sources](#design-sources).

There is a worked exercise in [`examples/expense-claim/`](examples/expense-claim/) with **four
deliberate gaps** planted in the converted code. Three are findable by reading. The fourth is only
findable by running — that one is the point.

## Trace codes

`convert` tags built logic with the matching table row:

```js
// @parity: M12
function onRemoveRow(id) { … }
```

One block serving several rows lists them all: `// @parity: M5, M18, M19`.

Then both directions can be checked:

```bash
node scripts/check-parity.mjs parity-checkout.md --trace src
```

- A code in the source with no row in the table → **error**: someone deleted a row while the code
  still points at it.
- A `DONE` row with no code carrying its id → **warning**: either not tagged yet, or the code is
  gone. `--trace-strict` promotes it to an error once your project commits to tagging everything.
- Several tables in one run (`parity-*.md --trace src`) share one code folder, so ids must differ between tables -
  generate each table with its own prefix (`scan-design.mjs … --id-prefix DON-`). An id found in two tables is never
  reported as matched: a warning, an error under `--trace-strict`.

Trace codes are **optional**. Skip them and nothing else changes.

## Benchmark

Small, and published with its method - [benchmarks/README.md](benchmarks/README.md). A plain agent against the plugin
on screens it had never seen, n = 1-2 per screen, one model, traps written by the maintainer. Planted gaps were
blind-judged; the contradiction row was judged by a model that could tell which run used the plugin, its 4 places were
listed after seeing the runs, and the "done" row was read from transcripts.

| | Plain agent | Plugin, full process | Plugin, light mode |
|---|---|---|---|
| Planted gaps found, outside design contradictions | all | all | all (one small screen) |
| Design contradictions handed to a person | 0 of 6 - picked a side itself | 4 of 4 | 1 of 1 |
| Opens by saying the screen is done | 3 of 6 runs | 0 of 3 | 0 of 1 |
| Tokens, relative to a plain agent | 1x | ~7-8x | ~3.8x |

What it does **not** show: that the plugin catches more gaps; that its second-role review (which did flag bugs outside
the planted traps in the plugin's own code) beats a plain agent, since the plain agent's code was not checked for those;
any value from `@parity` trace codes during maintenance (nothing was lost either way); anything about large real
codebases. No run could execute tests, which is part of why the plugin never said "done".

## Part of a trio

Three plugins that each run alone and connect through **versioned files**, never by calling each
other:

```
  design file
       │
       ▼
  ① scan  ② convert  ③ review   html-to-code-handoff   →  parity-table v1, DIFF.md
       │  ↘ a repeated mistake?
  ④ new                          rules-to-tests        →  rules.json v1
       │  ↘ a lesson worth keeping?
  ⑤ memory                       ai-rules-setup        →  lessons v1
```

| Repo | Use it when |
|---|---|
| **html-to-code-handoff** (this one) | A design has to become code, and every gap - including places where the design contradicts itself - must reach a person instead of being settled quietly |
| [rules-to-tests](https://github.com/datonefeed/rules-to-tests) | The same mistake keeps coming back and writing it down again has stopped working |
| [ai-rules-setup](https://github.com/datonefeed/ai-rules-setup) | Agent rules have sprawled, or two rule files have drifted apart |

Each arrow is **one two-line suggestion** (what to do next; how to install it and how to turn hints off), never an automatic call. Turn the suggestions off
with `PLUGIN_TRIO_HINTS=0`. File formats: [docs/interop.md](docs/interop.md) — identical in all
three repos. Install all three: [datonefeed/claude-plugins](https://github.com/datonefeed/claude-plugins).

> **About the cross-plugin hints.** `PLUGIN_TRIO_HINTS=0` turns off the **generated hint line**.
> It does not remove the prose in the skill that says a next step exists — that is instruction for
> the model, not a switch. Set the variable in the shell environment you launch Claude Code from.
>
> **Do not register two marketplaces for the same plugin.** Pick **one**: either this repo's own
> marketplace, or the shared `datonefeed/claude-plugins`.

## Design sources

| Source | Reference |
|---|---|
| Handoff from an AI design tool | [source-claude-design.md](references/source-claude-design.md) |
| HTML with embedded behaviour (a living prototype) | [source-embedded-behaviour.md](references/source-embedded-behaviour.md) |
| Static HTML, no behaviour | [source-static-mockup.md](references/source-static-mockup.md) |
| Screenshots or design-tool exports | [source-image-only.md](references/source-image-only.md) |

The **file** is the interface. Any tool that exports HTML with behaviour in a `<script>` works
today with no integration. From Claude, export the project as a `.zip` (*Share → Project HTML →
Project archive*) and unzip it into `design/` — that works everywhere, including CI. This package
does not depend on any design tool's MCP server, and nothing in it calls the network. Never commit
a `claude.ai` artifact link to a public repo: a link carrying a share key (`?sk=…`) opens for people
outside your organization too. `design-source.mjs import` drops everything from `?` or `#` before it
writes `design/sources.json`; if a keyed link was ever committed, change the share key - deleting the
file does not remove it from git history.

**Two ways in - one guaranteed, one experimental.**

- **Guaranteed: the original files.** Download the design's original files (or the project archive)
  into your repo and run `/html-to-code-handoff:scan <file.html>` on each screen.
- **Experimental: the design link.** Just paste the design's link into Claude Code - alone, inside the
  "Implement this design in this codebase: …" prompt of the hand-off button, or in your own words. The
  hand-off button is not always shown; **Copy link** is enough. The plugin notices the link, checks that it
  is a design (a doc or a slide deck is left alone, without a word), and asks you to run
  `/html-to-code-handoff:scan <link>` before any code is written. That command asks Claude Code to read the
  design from the link, save the files as they are, and import them into `design/` with
  `scripts/design-source.mjs`, which checks each file against the hash the source reports and records
  `design/sources.json`. The official docs say Claude can read a shared artifact from its URL; that the
  reading tool **saves files to disk and reports hashes** is observed behaviour, not documented - see
  [decision 0005](docs/decisions/0005-ngoai-le-duong-link-thiet-ke.md). When it cannot save files, the
  skill stops and points you to the original files. When there is no hash, the import says
  "not checked", and every parity table built from such a file carries that warning at the top.

## What the hook does, and how to turn it off

Two hooks.

- **`Stop`** checks whether a parity table in the working directory still has unfinished rows and
  prints a one-line reminder if so.
- **`UserPromptSubmit`** - when your message contains a `claude.ai` artifact link, it adds a short
  instruction to Claude's context (not shown to you): check whether the link is a design, and if so go
  through the parity table before writing code; if it is not a design, say nothing about it. It does
  not open the link and never blocks your message. Turn it off on its own with the environment variable
  `HTML_TO_CODE_HANDOFF_LINK_HINT=0`.

```bash
node "${CLAUDE_PLUGIN_ROOT}/hooks/parity-reminder.mjs"
```

Both **never block** (always exit 0, on every branch including errors), **never write** anything
into your project, and **never touch the network**. The `Stop` hook stays silent until a
`parity-*.md` file exists; the link hook stays silent unless a message contains an artifact link.

Turn it off: `/plugin disable html-to-code-handoff`, or delete `hooks/hooks.json` from your copy.

## Limits — read this before trusting it

- **The scanner matches text patterns, not a parsed syntax tree.** It fails *visibly* (odd rows in the table) rather than silently. See
  [references/limitations.md](references/limitations.md).
- **It only reads the design.** It cannot tell you your code is complete. It makes the gaps the
  table records hard to hide; it does not find them for you.
- **A green `check-parity` means the table has no holes.** It does not mean the screen is done.
- **Nothing forces phase 3 through a separate agent.** That is a rule of the process, not of the
  software - a model grading its own work reads back its own intent, not the code.
- `claude plugin eval` ships with 5 cases but **has never been run**; see `CHANGELOG.md`.

**Non-interactive runs (`claude -p`, CI, one agent calling another).** Nobody is there to approve
anything, so three things behave differently - seen in independent trial runs (CHANGELOG), not assumed:

- **Writing files is refused by default.** `scan` (filling in the table) and `convert` write into your project. Run with `--permission-mode acceptEdits`, or
  approve interactively. This plugin deliberately does **not** pre-grant `Write` or `Edit`: that
  would let it write anywhere in your project without asking, every time a skill runs.
- **Your project's own test command is refused** (`npm test`, `node --test`…). The plugin does not
  grant itself permission to run your code. To let a skill run your tests, grant exactly that, for
  example `--allowedTools "Bash(npm test *)"`.
- **The plugin's own scripts are pre-approved**, as single Bash commands. Its reference docs sit
  outside your working directory, so reading them directly is refused too; skills print them with
  `scripts/read-doc.mjs` instead.
- `convert` marks a row `DONE` only after its check has actually **run**. When it cannot run one,
  it marks the row `BLOCKED` and names the exact command, so the table does not turn green on an
  unrun test.

## Known issues

Open medium and minor issues for this version - each with what happens, why it is not fixed yet, and
how to work around it - are listed in [docs/known-issues.md](docs/known-issues.md). Severe issues
(a green result on something broken, lost or overwritten user data, a main command that does not run)
are fixed before a release, not listed there. Decisions behind recent changes, with the measurements
and the dissent, are in [docs/decisions/](docs/decisions/).

## Contributing

Start with [docs/issues-draft.md](docs/issues-draft.md) — five scoped tasks with the file to change
and the condition for done.

One rule above all others: **new behaviour needs a test, and the test must be able to fail.** Break
the thing your new test guards, run it, confirm it goes red, and paste that red run into the pull
request. `node --check` passing is not evidence.

- [CONTRIBUTING.md](CONTRIBUTING.md) · [AGENTS.md](AGENTS.md) (the real rules of this repo)
- [docs/roadmap.md](docs/roadmap.md) — ten things deliberately **not** built, each with its reason
- [SECURITY.md](SECURITY.md) · [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)

## Licence

MIT.

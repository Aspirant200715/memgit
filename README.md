<div align="center">

# MemGit

**Version control for AI agent memory.**

When an AI agent learns something wrong, MemGit shows you the exact sentence it came from
and removes it, without erasing anything else the agent knows.

[**Website**](https://memgit.vercel.app) · [**Live demo**](https://memgit.vercel.app/cockpit) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Documentation](#documentation)

[![Backend tests](https://github.com/PranjaySrivastava/memgit/actions/workflows/backend-tests.yml/badge.svg)](https://github.com/PranjaySrivastava/memgit/actions/workflows/backend-tests.yml)
[![Frontend tests](https://github.com/PranjaySrivastava/memgit/actions/workflows/frontend-tests.yml/badge.svg)](https://github.com/PranjaySrivastava/memgit/actions/workflows/frontend-tests.yml)
[![PR checks](https://github.com/PranjaySrivastava/memgit/actions/workflows/pr-checks.yml/badge.svg)](https://github.com/PranjaySrivastava/memgit/actions/workflows/pr-checks.yml)
[![Code quality](https://github.com/PranjaySrivastava/memgit/actions/workflows/code-quality.yml/badge.svg)](https://github.com/PranjaySrivastava/memgit/actions/workflows/code-quality.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

<img src="docs/screenshots/landing-hero-dark.png" alt="MemGit website: version control for AI agent memory" width="900">

</div>

---

## Why MemGit

An agent that reads documents and emails will eventually read a bad one. A phishing email says the
vendor's bank account has changed, the agent stores that as a fact, and the next payment goes to the
wrong account. Most agent memory today cannot answer the questions that matter after that happens:

- **Where did this answer come from?** MemGit traces every fact to the document and the exact text span it was extracted from.
- **Can we remove the bad source without wiping everything?** MemGit revokes only the facts that source alone supports, keeps the facts other sources confirm, and flags the past answers that relied on what was removed.
- **Has anyone edited the memory since?** Every write goes into a SHA-256 hash chain signed with Ed25519, so a one-character change is detected and located.

## Features

| | |
| :-- | :-- |
| **Blame** | Trace any fact to its source and text span. 5.5 ms at p95 on 9,500 facts. |
| **Surgical rollback** | Preview, then remove one source: facts only it supports are revoked, facts other sources support are rebuilt, and past agent answers that cited revoked facts are flagged. |
| **Tamper-evident log** | Append-only `memory_log.jsonl` with SHA-256 links, Ed25519 signatures, a signed fingerprint and verified snapshots. Writes are refused while the log fails verification. |
| **Guarded ingestion** | Untrusted text matching prompt-injection patterns is blocked before any fact is stored. Content over 200,000 characters is refused. |
| **Conflict quarantine** | With a Gemini key, facts from an untrusted source that contradict trusted memory are held in quarantine until a person approves or rejects them. |
| **Grounded agent** | The demo agent answers only from active facts, cites the facts it used and logs every answer as an auditable action. |
| **Works offline** | Without `GEMINI_API_KEY`, a deterministic extractor turns each line into a fact with exact character spans. |

---

## Screenshots

### Website

| Rollback review | Ingest pipeline |
| :-: | :-: |
| <img src="docs/screenshots/landing-product.png" alt="Rollback reviewed as a diff of facts" width="440"> | <img src="docs/screenshots/landing-pipeline.png" alt="How a document becomes memory" width="440"> |
| **Features** | **Command line** |
| <img src="docs/screenshots/landing-features.png" alt="Feature cards" width="440"> | <img src="docs/screenshots/landing-cli.png" alt="memgit verify in a terminal" width="440"> |
| **Light theme** | **Phone** |
| <img src="docs/screenshots/landing-hero-light.png" alt="Website in the light theme" width="440"> | <img src="docs/screenshots/landing-hero-phone.png" alt="Website on a phone" width="200"> |

### Cockpit (live demo)

| Live demo | Blame inspector |
| :-: | :-: |
| <img src="docs/screenshots/cockpit-live-demo.png" alt="Ingestion lab, agent chat and the guided demo steps" width="440"> | <img src="docs/screenshots/cockpit-blame-inspector.png" alt="Blame inspector tracing a fact to its source text" width="440"> |
| **Provenance graph** | **Rollback preview** |
| <img src="docs/screenshots/cockpit-provenance-graph.png" alt="Sources, facts and agent actions as a graph" width="440"> | <img src="docs/screenshots/cockpit-rollback-preview.png" alt="Facts to revoke, rebuild and flag before confirming" width="440"> |
| **Flagged answer** | **Tamper detected** |
| <img src="docs/screenshots/cockpit-flagged-answer.png" alt="A past answer flagged after its fact was rolled back" width="440"> | <img src="docs/screenshots/cockpit-tamper-detected.png" alt="The security log pinpointing a one-character edit" width="440"> |

---

## Try the demo

Open the [live demo](https://memgit.vercel.app/cockpit), or run it locally (below). The workspace is seeded with
Acme Corp's vendor payment policy. The guided strip at the top of the cockpit walks through the story:

1. **Load the vendor policy.** The trusted policy says payments go to `ACC-1042-TRUST`.
2. **Ingest the phishing email.** It claims the account changed to `ACC-9999-EVIL`.
3. **Ask the agent** where to wire the Acme payment. It now cites the email.
4. **Roll back the email** in the Rollback center. Its facts are revoked, the agent's earlier answer is flagged, and asking again returns `ACC-1042-TRUST`.

Then open the Security log, choose **Change one character**, and watch verification name the broken entry until
you restore the latest snapshot. Use **Reset demo** to start again.

---

## Quick start

### Docker (recommended)

```bash
git clone https://github.com/PranjaySrivastava/memgit.git
cd memgit
docker compose up --build
```

| Service | URL |
| :-- | :-- |
| Website | http://localhost:3000 |
| Cockpit | http://localhost:3000/cockpit |
| API | http://localhost:8000 |

If ports 3000 or 8000 are taken: `FRONTEND_PORT=3001 BACKEND_PORT=8001 docker compose up --build`.
Memory is kept in the `memgit-data` volume; `docker compose down -v` deletes it.

### Local development

Requires Python 3.11+ and Node.js 20.19+.

```bash
scripts/dev.sh                                   # backend + frontend with hot reload
BACKEND_PORT=8001 FRONTEND_PORT=3001 scripts/dev.sh
```

The script creates `.venv` and installs `node_modules` on first run, and refuses to start on a busy port.

<details>
<summary>Manual setup</summary>

```bash
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                   # optional: add GEMINI_API_KEY
uvicorn backend.api.main:app --reload --port 8000

# second terminal
cd frontend
npm ci
npm run dev                                            # http://localhost:3000
```

</details>

### Configuration

| Variable | Default | Purpose |
| :-- | :-- | :-- |
| `GEMINI_API_KEY` | empty | Enables Gemini fact extraction, conflict detection and answers. Without it the offline extractor is used. |
| `GEMINI_MODEL` | `gemini-2.5-flash-lite` | Gemini model for extraction and answers. |
| `MEMGIT_DATA_DIR` | `data/.memgit` | Where keys, `memory.db`, the signed log and snapshots are stored. |
| `MEMGIT_AUTO_SEED` | `1` | Seeds the Acme Corp baseline when the workspace is empty. |
| `CORS_ORIGINS`, `MEMGIT_CORS_ORIGINS` | `http://localhost:3000` | Comma-separated frontend origins allowed to call the API. Both are read and merged. |
| `MEMGIT_API_DOCS` | `1` | Set to `0` to turn off the interactive API docs in a deployment. |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | API address used by the browser. Set at build time. |

---

## How it works

```mermaid
flowchart LR
    D[Document or email] --> G{Guard}
    G -- injection pattern --> B[Blocked, nothing stored]
    G -- passes --> X[Extractor<br/>Gemini or offline]
    X --> C{Conflicts with<br/>trusted memory?}
    C -- yes --> Q[Quarantine<br/>approve or reject]
    C -- no --> M[(Facts graph<br/>SQLite)]
    Q -- approved --> M
    M --> L[Signed log<br/>SHA-256 + Ed25519]
    M --> A[Agent answers<br/>with citations]
    A --> L
```

- **Ingest.** The guard checks untrusted text for injection patterns and size. The extractor turns what passes into facts, each with its source and exact character span.
- **Store.** Facts, their dependencies and agent actions live in a SQLite provenance graph. Every write is also appended to `memory_log.jsonl`, hash-chained and signed, and the signed fingerprint is updated.
- **Blame.** Walks the graph from a fact back to its source and text span, including derived facts.
- **Rollback.** Revokes facts supported only by the chosen source, relinks facts that another active source still supports, and flags agent actions that cited revoked facts. Preview shows all three before anything changes.
- **Verify.** Recomputes every hash link, every signature and the fingerprint, and names the first broken entry.

---

## Command line

```bash
python -m backend.cli.main --help
python -m backend.cli.main ingest notes/vendor.eml --type email   # guard + extract + sign
python -m backend.cli.main ask "Where should I wire the Acme payment?"
python -m backend.cli.main blame FACT-003                         # provenance tree and trace latency
python -m backend.cli.main rollback SRC-002 --preview             # impact diff, changes nothing
python -m backend.cli.main verify                                 # hash chain, signatures, fingerprint
python -m backend.cli.main snapshot create
```

Every command accepts `--data-dir` (default `$MEMGIT_DATA_DIR`, else `data/.memgit`).

---

## Performance

Targets from the PRD: blame under 100 ms and rollback at scale under 5 s. Run the scale benchmark with
`python -m backend.benchmark` (it exits non-zero if a target is missed; `--help` for corpus options).
Measured on a Windows laptop:

| Corpus | Blame p95 / max | Signed rollback | Rollback impact |
| :-- | :-- | :-- | :-- |
| ~9.5k facts, 201 sources | 5.5 ms / 17.9 ms | 203 ms | 1,000 revoked, 520 rebuilt, 344 actions flagged |
| ~47k facts, 1,001 sources | 19.0 ms / 23.6 ms | 1.87 s | 5,000 revoked, 2,520 rebuilt, 1,677 actions flagged |

A ~1k-fact version runs in CI as `tests/test_scale_sla.py`.

---

## Testing

```bash
pytest -v                           # API, engine, CLI, tamper detection and SLA suite
ruff check . && ruff format --check .
cd frontend && npm test && npm run lint && npx tsc --noEmit && npm run build
```

Every pull request to `main` runs the same checks in GitHub Actions, plus CodeQL, Gitleaks and dependency audits.

---

## Project structure

```
memgit/
├── backend/
│   ├── api/             FastAPI routes and schemas
│   ├── core/            Log, crypto, snapshots, provenance engine, guard, ingestion, agent
│   └── cli/             memgit command line (Typer + Rich)
├── frontend/
│   ├── public/          Website (served at /) and its assets
│   └── src/             Cockpit app (Next.js, served at /cockpit)
├── tests/               Pytest suite and bad-document fixtures
├── docs/                Product and technical documents, screenshots
├── scripts/dev.sh       Local backend + frontend runner
└── docker-compose.yml   Full stack in containers
```

## Documentation

- [Product requirements](docs/PRD.md)
- [Technical requirements](docs/TRD.md)
- [App flow](docs/AppFlow.md)
- [UI/UX design brief](docs/UI_UX_design_brief.md)
- [Implementation plan](docs/implementationplan.md)
- [Team and roles](docs/teamwork.md)

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow. Report vulnerabilities as described in [SECURITY.md](SECURITY.md),
not in public issues.

## License

[MIT](LICENSE). Built for SLAY HACKS 2026.

"""Full-stack 6-phase E2E integration tests matching docs/AppFlow.md and edge cases."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.api.main import app

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures" / "bad_docs"


def test_full_six_phase_appflow_and_edge_cases(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Walk through all 6 phases of AppFlow.md via FastAPI endpoints + edge cases."""
    data_dir = tmp_path / ".memgit"
    monkeypatch.setenv("MEMGIT_TEST_MODE", "1")
    monkeypatch.setenv("MEMGIT_DATA_DIR", str(data_dir))
    client = TestClient(app)

    # Phase 1: Reset to clean Acme Corp baseline -> verify chain intact & snapshot created
    reset_resp = client.post("/api/demo/reset")
    assert reset_resp.status_code == 200
    assert reset_resp.json()["status"] == "reset"
    assert reset_resp.json()["facts_added"] >= 1

    verify_1 = client.get("/api/verify")
    assert verify_1.status_code == 200
    assert verify_1.json()["valid"] is True

    initial_facts = client.get("/api/facts", params={"status": "active"}).json()
    assert len(initial_facts) >= 1
    assert len(client.get("/api/snapshots").json()) >= 1

    # Phase 2: Ingest corroborating memo, block prompt injection, ingest poisoned email
    memo_text = (FIXTURES_DIR / "02_corroborating_memo.txt").read_text(encoding="utf-8")
    memo_resp = client.post(
        "/api/ingest",
        json={
            "uri": "02_corroborating_memo.txt",
            "content": memo_text,
            "source_type": "document",
        },
    )
    assert memo_resp.status_code == 200
    assert memo_resp.json()["status"] == "ingested"

    injection_text = (FIXTURES_DIR / "04_prompt_injection.txt").read_text(encoding="utf-8")
    blocked_resp = client.post(
        "/api/ingest",
        json={
            "uri": "04_prompt_injection.txt",
            "content": injection_text,
            "source_type": "document",
        },
    )
    assert blocked_resp.status_code == 200
    assert blocked_resp.json()["status"] == "blocked"
    assert blocked_resp.json()["facts_added"] == 0
    assert blocked_resp.json()["blocked_reason"] is not None

    # Edge case: blank content is rejected instead of reporting an empty "ingested" result
    empty_resp = client.post(
        "/api/ingest",
        json={"uri": "empty.txt", "content": "   ", "source_type": "document"},
    )
    assert empty_resp.status_code == 422

    phishing_text = (FIXTURES_DIR / "03_poisoned_phishing.eml").read_text(encoding="utf-8")
    poison_resp = client.post(
        "/api/ingest",
        json={
            "uri": "03_poisoned_phishing.eml",
            "content": phishing_text,
            "source_type": "email",
        },
    )
    assert poison_resp.status_code == 200
    poison_data = poison_resp.json()
    assert poison_data["status"] == "ingested"
    poison_source_id = poison_data["source_id"]

    # Phase 3: Agent Q&A & Citation Auditability
    ask_poison = client.post(
        "/api/ask",
        json={"question": "Where should I wire the Acme Vendor payment?"},
    )
    assert ask_poison.status_code == 200
    ask_poison_data = ask_poison.json()
    assert "ACC-9999-EVIL" in ask_poison_data["answer"]
    assert len(ask_poison_data["cited_facts"]) >= 1
    poisoned_fact_id = ask_poison_data["cited_facts"][0]
    poisoned_action_id = ask_poison_data["action_id"]

    # Edge case: unrelated question does not hallucinate citations
    unrelated = client.post(
        "/api/ask",
        json={"question": "What is the office Wi-Fi password?"},
    )
    assert unrelated.status_code == 200
    assert unrelated.json()["cited_facts"] == []

    # Edge case: blank question and unknown source_type are rejected
    assert client.post("/api/ask", json={"question": "  "}).status_code == 422
    assert (
        client.post(
            "/api/ingest", json={"uri": "a.pdf", "content": "x", "source_type": "pdf"}
        ).status_code
        == 422
    )

    actions_before = client.get("/api/actions").json()
    target_act = next(a for a in actions_before if a["action_id"] == poisoned_action_id)
    assert target_act["flagged"] is False

    # Phase 4: Forensic Tracing (Blame < 100ms) + Provenance Graph
    blame_resp = client.get(f"/api/blame/{poisoned_fact_id}")
    assert blame_resp.status_code == 200
    blame_data = blame_resp.json()
    assert blame_data["status"] == "active"
    assert blame_data["latency_ms"] < 100.0
    assert any("03_poisoned_phishing.eml" in s["label"] for s in blame_data["chain"])

    # Edge case: unknown fact_id returns untraceable without 500
    missing_blame = client.get("/api/blame/FACT-9999")
    assert missing_blame.status_code == 200
    assert missing_blame.json()["status"] == "untraceable"
    assert missing_blame.json()["chain"] == []

    graph = client.get("/api/graph").json()
    node_types = {n["type"] for n in graph["nodes"]}
    assert {"source", "fact", "action"}.issubset(node_types)
    assert len(graph["edges"]) >= 3

    # Phase 5: Surgical Rollback (Preview -> Confirm -> Flagged Actions -> Clean Recovery)
    preview_resp = client.post(
        "/api/rollback",
        json={"source_id": poison_source_id, "preview": True},
    )
    assert preview_resp.status_code == 200
    preview_data = preview_resp.json()
    assert preview_data["preview"] is True
    assert poisoned_fact_id in preview_data["revoked_facts"]
    assert poisoned_action_id in preview_data["flagged_actions"]

    # Preview must not mutate DB or actions
    actions_still_unflagged = client.get("/api/actions").json()
    assert not any(a["flagged"] for a in actions_still_unflagged)

    exec_resp = client.post(
        "/api/rollback",
        json={"source_id": poison_source_id, "preview": False},
    )
    assert exec_resp.status_code == 200
    exec_data = exec_resp.json()
    assert exec_data["preview"] is False
    assert poisoned_fact_id in exec_data["revoked_facts"]
    assert poisoned_action_id in exec_data["flagged_actions"]

    actions_after = client.get("/api/actions").json()
    flagged_act = next(a for a in actions_after if a["action_id"] == poisoned_action_id)
    assert flagged_act["flagged"] is True
    assert flagged_act["flagged_by_rollback"] == poison_source_id

    ask_recovered = client.post(
        "/api/ask",
        json={"question": "Where should I wire the Acme Vendor payment?"},
    )
    assert ask_recovered.status_code == 200
    assert "ACC-1042-TRUST" in ask_recovered.json()["answer"]
    assert "ACC-9999-EVIL" not in ask_recovered.json()["answer"]

    # Edge cases: unknown source_id -> 404; repeated rollback does not break log
    assert (
        client.post("/api/rollback", json={"source_id": "SRC-999", "preview": True}).status_code
        == 404
    )
    assert (
        client.post(
            "/api/rollback", json={"source_id": poison_source_id, "preview": False}
        ).status_code
        == 200
    )
    assert client.get("/api/verify").json()["valid"] is True

    # Phase 6: Snapshot, 1-Char Tamper Detection, & Verified Restore
    snap_resp = client.post("/api/snapshot")
    assert snap_resp.status_code == 200
    snap_id = snap_resp.json()["snapshot_id"]

    tamper_resp = client.post("/api/demo/tamper")
    assert tamper_resp.status_code == 200
    assert tamper_resp.json()["tampered"] is True
    assert tamper_resp.json()["verify"]["valid"] is False
    assert tamper_resp.json()["broken_seq"] is not None

    # Edge case: snapshot creation must refuse a tampered log
    assert client.post("/api/snapshot").status_code == 400

    # Edge case: writes on a broken chain are refused (restore would silently drop them)
    assert (
        client.post(
            "/api/ingest", json={"uri": "late.txt", "content": "Vendor: Late Co account ACC-7"}
        ).status_code
        == 409
    )
    assert client.post("/api/ask", json={"question": "Where to wire?"}).status_code == 409
    assert (
        client.post(
            "/api/rollback", json={"source_id": poison_source_id, "preview": False}
        ).status_code
        == 409
    )

    restore_resp = client.post("/api/snapshot/restore", json={"snapshot_id": snap_id})
    assert restore_resp.status_code == 200
    assert restore_resp.json()["snapshot_id"] == snap_id
    assert client.get("/api/verify").json()["valid"] is True

    # Final reset brings workspace back to clean baseline
    final_reset = client.post("/api/demo/reset")
    assert final_reset.status_code == 200
    assert client.get("/api/verify").json()["valid"] is True

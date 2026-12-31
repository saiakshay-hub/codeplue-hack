import json
import os
import threading
from unittest.mock import patch, MagicMock

from django.test import SimpleTestCase, override_settings

from backend.views import RagPipeline


class AgentApiTests(SimpleTestCase):
    endpoint = "/api/agent/"

    def post_agent(self, payload):
        return self.client.post(
            self.endpoint,
            data=json.dumps(payload),
            content_type="application/json",
        )

    def test_requires_project_information(self):
        response = self.post_agent({"project_info": " "})

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["status"], "error")

    @patch("backend.views.RagPipeline.retrieval", return_value=[])
    @patch(
        "backend.views.RagPipeline.generate",
        return_value=json.dumps({
            "status": "needs_information",
            "message": "I need a little more detail.",
            "questions": ["Who is the primary user?"],
            "analysis": None,
        }),
    )
    @patch.dict(os.environ, {"DEEPSEEK_API_KEY": "test-key"})
    def test_returns_conditional_follow_up_questions(self, generate, retrieval):
        response = self.post_agent({
            "project_info": "A tool that helps neighborhood clinics coordinate care.",
            "answers": {},
            "previous_questions": [],
        })

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "needs_information")
        self.assertEqual(response.json()["questions"], ["Who is the primary user?"])
        retrieval.assert_called_once()
        generate.assert_called_once()

    @patch("backend.views.RagPipeline.retrieval", return_value=[])
    @patch(
        "backend.views.RagPipeline.generate",
        return_value=json.dumps({
            "status": "analysis_completed",
            "message": "Analysis complete.",
            "questions": [],
            "analysis": "The project should begin with a small clinic pilot.",
        }),
    )
    @patch.dict(os.environ, {"DEEPSEEK_API_KEY": "test-key"})
    def test_returns_final_analysis_after_answers(self, generate, retrieval):
        response = self.post_agent({
            "project_info": "A clinic coordination app.",
            "answers": {"Who uses it?": "Community nurses"},
            "previous_questions": ["Who uses it?"],
        })

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "analysis_completed")
        self.assertEqual(
            response.json()["analysis"],
            "The project should begin with a small clinic pilot.",
        )
        self.assertIn("Community nurses", generate.call_args.args[0])

    @patch.dict(os.environ, {"DEEPSEEK_API_KEY": "test-key"})
    @patch("backend.views.RagPipeline.retrieval", return_value=[])
    @patch(
        "backend.views.RagPipeline.generate",
        side_effect=[
            json.dumps({
                "status": "needs_information",
                "message": "A little more context will help.",
                "questions": ["Which users should the first version support?"],
                "analysis": None,
            }),
            json.dumps({
                "status": "analysis_completed",
                "message": "Analysis complete.",
                "questions": [],
                "analysis": "Start with a focused clinic pilot.",
            }),
        ],
    )
    def test_follow_up_cycle_returns_final_analysis(self, generate, retrieval):
        project_info = "A coordination app for small community clinics."
        first = self.post_agent({"project_info": project_info})
        question = first.json()["questions"][0]
        second = self.post_agent({
            "project_info": project_info,
            "answers": {question: "Community nurses and clinic coordinators"},
            "previous_questions": [question],
        })

        self.assertEqual(first.json()["status"], "needs_information")
        self.assertEqual(second.json()["status"], "analysis_completed")
        self.assertEqual(second.json()["analysis"], "Start with a focused clinic pilot.")
        final_prompt = generate.call_args_list[1].args[0]
        self.assertIn("Community nurses and clinic coordinators", final_prompt)
        self.assertIn(question, final_prompt)
        self.assertEqual(retrieval.call_count, 2)

    def test_rejects_malformed_json(self):
        response = self.client.post(
            self.endpoint,
            data="{",
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 400)

    def test_reports_missing_backend_api_key_without_retrieval(self):
        with patch.dict(os.environ, {}, clear=False):
            os.environ.pop("DEEPSEEK_API_KEY", None)
            response = self.post_agent({"project_info": "A clinic coordination app."})

        self.assertEqual(response.status_code, 503)
        self.assertIn("DEEPSEEK_API_KEY", response.json()["message"])

    def test_allows_configured_frontend_cors_preflight(self):
        response = self.client.options(
            self.endpoint,
            HTTP_ORIGIN="http://localhost:5173",
            HTTP_ACCESS_CONTROL_REQUEST_METHOD="POST",
            HTTP_ACCESS_CONTROL_REQUEST_HEADERS="content-type",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response["Access-Control-Allow-Origin"],
            "http://localhost:5173",
        )


class RagIndexTests(SimpleTestCase):
    """Tests for the Chroma RAG index initialization: concurrency, idempotency,
    partial failure recovery, and corrupted collection recovery."""

    def setUp(self):
        self.rag = RagPipeline()

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------
    def _mock_client_with_empty_index(self, mock_client_cls):
        """Mock a client where the collection is missing -> needs build."""
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        mock_client.list_collections.return_value = []
        mock_client.get_collection.return_value = None
        return mock_client

    def _mock_client_with_valid_index(self, mock_client_cls):
        """Mock a client where the collection exists with docs -> valid index."""
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        collection = MagicMock()
        collection.count.return_value = 5
        mock_client.list_collections.return_value = [collection]
        mock_client.get_collection.return_value = collection
        return mock_client, collection

    # ------------------------------------------------------------------
    # 1. Concurrent indexing (thread safety / double-check locking)
    # ------------------------------------------------------------------
    @patch("backend.views.chromadb.PersistentClient")
    @patch.object(RagPipeline, "_build_index")
    def test_concurrent_ensure_index_only_builds_once(
        self, mock_build, mock_client_cls
    ):
        """Multiple threads calling ensure_index() should result in only one build."""
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client

        build_call_count = {"n": 0}
        phase = {"value": "fast"}  # "fast" -> "locked" after first build

        def counting_build(client):
            build_call_count["n"] += 1
            phase["value"] = "locked"  # After build, index is valid

        mock_build.side_effect = counting_build

        # Fast path: all threads see "needs build". Inside the lock:
        # first thread builds (phase stays "fast" during its _needs_reindex),
        # subsequent threads see "index_valid" and skip.
        def fake_needs_reindex(client):
            if phase["value"] == "fast":
                return (True, "collection_missing")
            return (False, "index_valid")

        with patch.object(RagPipeline, "_needs_reindex", side_effect=fake_needs_reindex):
            errors = []
            threads = []

            def worker():
                try:
                    self.rag.ensure_index()
                except Exception as exc:  # pragma: no cover - should not happen
                    errors.append(exc)

            for _ in range(8):
                t = threading.Thread(target=worker)
                threads.append(t)

            for t in threads:
                t.start()
            for t in threads:
                t.join()

        self.assertEqual(len(errors), 0, f"Unexpected errors: {errors}")
        self.assertEqual(build_call_count["n"], 1,
                         f"Expected exactly 1 build, got {build_call_count['n']}")

    # ------------------------------------------------------------------
    # 2. Duplicate indexing (idempotency via stable IDs)
    # ------------------------------------------------------------------
    @patch("backend.views.chromadb.PersistentClient")
    @patch("backend.views.Chroma")
    def test_build_index_skips_existing_chunk_ids(self, mock_chroma_cls, mock_client_cls):
        """Calling _build_index() twice should not re-add chunks already present."""
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client

        collection = MagicMock()
        # First call: no existing IDs
        # Second call: all IDs already exist
        collection.get.side_effect = [
            {"ids": []},                                   # first build: nothing exists
            {"ids": ["file1.pdf#0", "file1.pdf#1"]},       # second build: all exist
        ]
        mock_client.get_or_create_collection.return_value = collection

        mock_vs = MagicMock()
        mock_chroma_cls.return_value = mock_vs

        add_texts_calls = {"n": 0}

        def counting_add_texts(**kwargs):
            add_texts_calls["n"] += 1
            return None

        mock_vs.add_texts = counting_add_texts

        # Create fake chunks
        from langchain_core.documents import Document
        chunks = [
            Document(page_content="chunk 0",
                     metadata={"source": "file1.pdf", "category": "test"}),
            Document(page_content="chunk 1",
                     metadata={"source": "file1.pdf", "category": "test"}),
        ]
        self.rag.get_all_docs = MagicMock(return_value=chunks)

        # Also mock _corpus_file_state so metadata save doesn't read real files
        self.rag._corpus_file_state = MagicMock(return_value={})
        self.rag._save_metadata = MagicMock()

        # First build
        self.rag._build_index(mock_client)
        # Second build - all IDs should be skipped
        self.rag._build_index(mock_client)

        self.assertEqual(add_texts_calls["n"], 1,
                         f"Expected add_texts called once, got {add_texts_calls['n']} times")

    # ------------------------------------------------------------------
    # 3. Partial failure — indexing failure raises clear error, does not
    #    mark incomplete index as valid
    # ------------------------------------------------------------------
    @patch("backend.views.chromadb.PersistentClient")
    @patch.object(RagPipeline, "_needs_reindex", return_value=(True, "collection_missing"))
    def test_indexing_failure_raises_clear_error(self, mock_needs_reindex, mock_client_cls):
        """If _build_index raises, ensure_index() re-raises a clear RuntimeError."""
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client

        # Make _build_index fail
        self.rag._build_index = MagicMock(side_effect=RuntimeError("disk full"))

        with self.assertRaises(RuntimeError) as ctx:
            self.rag.ensure_index()

        self.assertIn("Indexing failed", str(ctx.exception))

    # ------------------------------------------------------------------
    # 4. Corrupted collection recovery — delete only the affected collection
    # ------------------------------------------------------------------
    @patch("backend.views.chromadb.PersistentClient")
    @patch.object(RagPipeline, "_recover_collection")
    @patch.object(RagPipeline, "_build_index")
    @patch.object(RagPipeline, "_needs_reindex")
    def test_corrupted_collection_is_recovered(
        self, mock_needs_reindex, mock_build, mock_recover, mock_client_cls
    ):
        """A corrupted collection should be deleted and recreated, not the whole DB."""
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client

        # _needs_reindex reports corruption on the first ensure_index call,
        # then valid on the second ensure_index call (after recovery).
        call_count = {"n": 0}

        def fake_needs_reindex(client):
            call_count["n"] += 1
            if call_count["n"] <= 2:
                return (True, "collection_corrupt")
            return (False, "index_valid")

        mock_needs_reindex.side_effect = fake_needs_reindex

        # First build call fails (simulating corruption during indexing),
        # triggering _recover_collection. Then RuntimeError is raised.
        build_attempts = {"n": 0}

        def counting_build(client):
            build_attempts["n"] += 1
            if build_attempts["n"] == 1:
                raise RuntimeError("build failed due to corruption")
            return None

        mock_build.side_effect = counting_build

        # First ensure_index: detects corruption, _build_index fails,
        # _recover_collection is called, RuntimeError is raised.
        with self.assertRaises(RuntimeError):
            self.rag.ensure_index()
        self.assertEqual(mock_build.call_count, 1,
                         "Expected build called once before failure")

        # Verify _recover_collection was called (which deletes the corrupted collection)
        self.assertTrue(mock_recover.called,
                        "Expected _recover_collection to be called for corrupted collection")

        # Second ensure_index: should see valid index, no rebuild
        self.rag.ensure_index()
        self.assertEqual(mock_build.call_count, 1, "Should not rebuild on second call")

    # ------------------------------------------------------------------
    # 5. Idempotency — already valid index is never rebuilt
    # ------------------------------------------------------------------
    @patch("backend.views.chromadb.PersistentClient")
    @patch.object(RagPipeline, "_needs_reindex", return_value=(False, "index_valid"))
    @patch.object(RagPipeline, "_build_index")
    def test_valid_index_never_rebuilt(
        self, mock_build, mock_needs_reindex, mock_client_cls
    ):
        """If _needs_reindex returns False, _build_index must not be called."""
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client

        self.rag.ensure_index()

        mock_build.assert_not_called()

    # ------------------------------------------------------------------
    # 6. Changed PDF triggers re-index
    # ------------------------------------------------------------------
    @patch("backend.views.chromadb.PersistentClient")
    def test_changed_pdf_triggers_reindex(self, mock_client_cls):
        """If a corpus PDF changes, _needs_reindex reports needs_reindex=True."""
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client

        collection = MagicMock()
        collection.name = "rag_collection"
        collection.count.return_value = 5
        collection.metadata = {"embedding_model": "sentence-transformers/all-MiniLM-L6-v2"}
        mock_client.list_collections.return_value = [collection]
        mock_client.get_collection.return_value = collection

        # Stored metadata has old hash; current state has new hash for same file
        self.rag._save_metadata = MagicMock()
        self.rag._corpus_file_state = MagicMock(return_value={
            "file1.pdf": {"hash": "newhash", "mtime": 1.0, "size": 100}
        })
        original_load = self.rag._load_metadata
        self.rag._load_metadata = MagicMock(return_value={
            "files": {"file1.pdf": {"hash": "oldhash", "mtime": 0.0, "size": 100}},
            "embedding_model": "sentence-transformers/all-MiniLM-L6-v2",
        })

        needs, reason = self.rag._needs_reindex(mock_client)
        self.assertTrue(needs, f"Expected reindex for changed file, got reason={reason}")
        self.assertIn("changed_file", reason)

        # Restore
        self.rag._load_metadata = original_load

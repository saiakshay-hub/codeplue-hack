import json
import os
from unittest.mock import patch

from django.test import SimpleTestCase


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

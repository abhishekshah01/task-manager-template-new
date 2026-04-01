"""Tests for do.it project and issue management."""
from fastapi.testclient import TestClient


def _signup_and_get_token(client: TestClient, email="test@doit.io") -> str:
    resp = client.post("/api/auth/signup", json={
        "email": email,
        "password": "password123",
        "name": "Test User",
    })
    return resp.json()["access_token"]


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


class TestProjects:
    def test_create_project(self, client):
        token = _signup_and_get_token(client)
        resp = client.post("/api/projects", json={
            "name": "Test Project",
            "key": "TP",
            "description": "A test project",
        }, headers=_auth(token))
        assert resp.status_code == 200
        data = resp.json()
        assert data["name"] == "Test Project"
        assert data["key"] == "TP"

    def test_list_projects(self, client):
        token = _signup_and_get_token(client)
        client.post("/api/projects", json={"name": "P1", "key": "PA"}, headers=_auth(token))
        client.post("/api/projects", json={"name": "P2", "key": "PB"}, headers=_auth(token))
        resp = client.get("/api/projects", headers=_auth(token))
        assert resp.status_code == 200
        assert len(resp.json()) == 2

    def test_delete_project(self, client):
        token = _signup_and_get_token(client)
        proj = client.post("/api/projects", json={"name": "Del", "key": "DL"}, headers=_auth(token)).json()
        resp = client.delete(f"/api/projects/{proj['project_id']}", headers=_auth(token))
        assert resp.status_code == 200

    def test_project_shared_visibility(self, client):
        """Projects are shared across all users (cross-user workspace)."""
        token1 = _signup_and_get_token(client, "user1@doit.io")
        token2 = _signup_and_get_token(client, "user2@doit.io")
        proj = client.post("/api/projects", json={"name": "Shared", "key": "SH"}, headers=_auth(token1)).json()
        resp = client.get(f"/api/projects/{proj['project_id']}", headers=_auth(token2))
        assert resp.status_code == 200


class TestIssues:
    def test_create_issue(self, client):
        token = _signup_and_get_token(client)
        proj = client.post("/api/projects", json={"name": "Proj", "key": "PR"}, headers=_auth(token)).json()
        resp = client.post(f"/api/projects/{proj['project_id']}/issues", json={
            "title": "Test Issue",
            "issue_type": "FRONTEND",
            "priority": "high",
        }, headers=_auth(token))
        assert resp.status_code == 200
        data = resp.json()
        assert data["issue_key"] == "PR-1"
        assert data["issue_type"] == "FRONTEND"

    def test_create_initiative_with_children(self, client):
        token = _signup_and_get_token(client)
        proj = client.post("/api/projects", json={"name": "Init", "key": "IN"}, headers=_auth(token)).json()
        resp = client.post(f"/api/projects/{proj['project_id']}/initiatives", json={
            "title": "Big Feature",
            "priority": "critical",
            "release_date": "2026-06-01",
            "create_design": True,
            "create_frontend": True,
            "create_backend": True,
            "create_qa": True,
        }, headers=_auth(token))
        assert resp.status_code == 200
        data = resp.json()
        assert data["issue_type"] == "INITIATIVE"
        assert len(data["children"]) == 4
        assert data["children"][0]["issue_type"] == "DESIGN"

    def test_update_issue_status(self, client):
        token = _signup_and_get_token(client)
        proj = client.post("/api/projects", json={"name": "P", "key": "PS"}, headers=_auth(token)).json()
        issue = client.post(f"/api/projects/{proj['project_id']}/issues", json={
            "title": "Move Me",
            "issue_type": "BUG",
        }, headers=_auth(token)).json()
        resp = client.put(f"/api/issues/{issue['issue_id']}/status", json={
            "status": "in_progress",
        }, headers=_auth(token))
        assert resp.status_code == 200
        assert resp.json()["status"] == "in_progress"

    def test_get_issue(self, client):
        token = _signup_and_get_token(client)
        proj = client.post("/api/projects", json={"name": "G", "key": "GT"}, headers=_auth(token)).json()
        issue = client.post(f"/api/projects/{proj['project_id']}/issues", json={
            "title": "Get Me",
            "issue_type": "DESIGN",
        }, headers=_auth(token)).json()
        resp = client.get(f"/api/issues/{issue['issue_id']}", headers=_auth(token))
        assert resp.status_code == 200
        assert resp.json()["title"] == "Get Me"

    def test_board_issues(self, client):
        token = _signup_and_get_token(client)
        proj = client.post("/api/projects", json={"name": "Board", "key": "BD"}, headers=_auth(token)).json()
        client.post(f"/api/projects/{proj['project_id']}/issues", json={
            "title": "FE Task",
            "issue_type": "FRONTEND",
        }, headers=_auth(token))
        client.post(f"/api/projects/{proj['project_id']}/issues", json={
            "title": "BE Task",
            "issue_type": "BACKEND",
        }, headers=_auth(token))
        resp = client.get("/api/projects/key/BD/board/frontend", headers=_auth(token))
        assert resp.status_code == 200
        data = resp.json()
        assert len(data) == 1
        assert data[0]["issue_type"] == "FRONTEND"


class TestComments:
    def test_create_and_list_comments(self, client):
        token = _signup_and_get_token(client)
        proj = client.post("/api/projects", json={"name": "C", "key": "CM"}, headers=_auth(token)).json()
        issue = client.post(f"/api/projects/{proj['project_id']}/issues", json={
            "title": "Comment Target",
            "issue_type": "BUG",
        }, headers=_auth(token)).json()

        client.post(f"/api/issues/{issue['issue_id']}/comments", json={
            "content": "First comment",
        }, headers=_auth(token))
        client.post(f"/api/issues/{issue['issue_id']}/comments", json={
            "content": "Second comment",
        }, headers=_auth(token))

        resp = client.get(f"/api/issues/{issue['issue_id']}/comments", headers=_auth(token))
        assert resp.status_code == 200
        assert len(resp.json()) == 2


class TestDashboard:
    def test_dashboard_stats(self, client):
        token = _signup_and_get_token(client)
        proj = client.post("/api/projects", json={"name": "D", "key": "DS"}, headers=_auth(token)).json()
        client.post(f"/api/projects/{proj['project_id']}/issues", json={
            "title": "Task 1",
            "issue_type": "FRONTEND",
            "status": "backlog",
        }, headers=_auth(token))
        client.post(f"/api/projects/{proj['project_id']}/issues", json={
            "title": "Task 2",
            "issue_type": "BUG",
            "status": "done",
        }, headers=_auth(token))

        resp = client.get("/api/dashboard", headers=_auth(token))
        assert resp.status_code == 200
        data = resp.json()
        assert data["total_issues"] == 2
        assert data["backlog"] == 1
        assert data["done"] == 1


class TestSearch:
    def test_search_issues(self, client):
        token = _signup_and_get_token(client)
        proj = client.post("/api/projects", json={"name": "S", "key": "SR"}, headers=_auth(token)).json()
        client.post(f"/api/projects/{proj['project_id']}/issues", json={
            "title": "Login bug fix",
            "issue_type": "BUG",
        }, headers=_auth(token))
        client.post(f"/api/projects/{proj['project_id']}/issues", json={
            "title": "Dashboard redesign",
            "issue_type": "DESIGN",
        }, headers=_auth(token))

        resp = client.get("/api/search?q=Login", headers=_auth(token))
        assert resp.status_code == 200
        assert len(resp.json()) == 1
        assert "Login" in resp.json()[0]["title"]


class TestSharedWorkspaceAccess:
    """Shared workspace: any user can create/edit; only owner can delete."""

    def test_cross_user_create_issue(self, client):
        owner = _signup_and_get_token(client, "sw_owner1@doit.io")
        other = _signup_and_get_token(client, "sw_other1@doit.io")
        proj = client.post("/api/projects", json={"name": "Shared", "key": "SW"}, headers=_auth(owner)).json()
        resp = client.post(f"/api/projects/{proj['project_id']}/issues", json={
            "title": "Created by other",
            "issue_type": "FRONTEND",
        }, headers=_auth(other))
        assert resp.status_code == 200

    def test_cross_user_create_comment(self, client):
        owner = _signup_and_get_token(client, "sw_owner2@doit.io")
        other = _signup_and_get_token(client, "sw_other2@doit.io")
        proj = client.post("/api/projects", json={"name": "ComProj", "key": "CP"}, headers=_auth(owner)).json()
        issue = client.post(f"/api/projects/{proj['project_id']}/issues", json={
            "title": "Commentable",
            "issue_type": "BUG",
        }, headers=_auth(owner)).json()
        resp = client.post(f"/api/issues/{issue['issue_id']}/comments", json={
            "content": "Comment from other user",
        }, headers=_auth(other))
        assert resp.status_code == 200

    def test_cross_user_update_project(self, client):
        owner = _signup_and_get_token(client, "sw_owner3@doit.io")
        other = _signup_and_get_token(client, "sw_other3@doit.io")
        proj = client.post("/api/projects", json={"name": "Editable", "key": "EX"}, headers=_auth(owner)).json()
        resp = client.put(f"/api/projects/{proj['project_id']}", json={
            "name": "Renamed by other",
        }, headers=_auth(other))
        assert resp.status_code == 200
        assert resp.json()["name"] == "Renamed by other"

    def test_cross_user_delete_project_blocked(self, client):
        owner = _signup_and_get_token(client, "sw_owner4@doit.io")
        other = _signup_and_get_token(client, "sw_other4@doit.io")
        proj = client.post("/api/projects", json={"name": "Protected", "key": "PX"}, headers=_auth(owner)).json()
        resp = client.delete(f"/api/projects/{proj['project_id']}", headers=_auth(other))
        assert resp.status_code == 403

    def test_cross_user_delete_issue_blocked(self, client):
        owner = _signup_and_get_token(client, "sw_owner5@doit.io")
        other = _signup_and_get_token(client, "sw_other5@doit.io")
        proj = client.post("/api/projects", json={"name": "IssDel", "key": "IX"}, headers=_auth(owner)).json()
        issue = client.post(f"/api/projects/{proj['project_id']}/issues", json={
            "title": "Cannot delete",
            "issue_type": "QA",
        }, headers=_auth(owner)).json()
        resp = client.delete(f"/api/issues/{issue['issue_id']}", headers=_auth(other))
        assert resp.status_code == 403


class TestBodyLimit:
    def test_malformed_content_length(self, client):
        """Malformed Content-Length header returns 400, not 500."""
        resp = client.post(
            "/api/auth/login",
            content=b'{"email":"a@b.c","password":"x"}',
            headers={"content-type": "application/json", "content-length": "abc"},
        )
        assert resp.status_code == 400
        assert "Invalid Content-Length" in resp.json()["detail"]

    def test_negative_content_length(self, client):
        resp = client.post(
            "/api/auth/login",
            content=b'{"email":"a@b.c","password":"x"}',
            headers={"content-type": "application/json", "content-length": "-1"},
        )
        assert resp.status_code == 400


class TestDeterministicOrdering:
    def test_concurrent_creates_deterministic_order(self, client):
        """Issues created with the same order value sort deterministically by created_at."""
        token = _signup_and_get_token(client, "order_test@doit.io")
        proj = client.post("/api/projects", json={"name": "Order", "key": "OR"}, headers=_auth(token)).json()
        pid = proj["project_id"]

        # Create multiple issues of the same type (they'll get sequential order values)
        titles = ["First", "Second", "Third"]
        for t in titles:
            client.post(f"/api/projects/{pid}/issues", json={
                "title": t, "issue_type": "FRONTEND",
            }, headers=_auth(token))

        resp = client.get("/api/projects/key/OR/board/frontend", headers=_auth(token))
        assert resp.status_code == 200
        issues = resp.json()
        assert len(issues) == 3
        # Order should be deterministic — sorted by (order, created_at)
        returned_titles = [i["title"] for i in issues]
        assert returned_titles == titles

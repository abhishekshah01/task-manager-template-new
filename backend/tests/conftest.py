"""Pytest fixtures and FakeCollection stubs for do.it backend tests."""
from __future__ import annotations

from typing import Any
from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient

import backend.database as db
from backend.core.jwt_tokens import create_access_token
from backend.server import app


class FakeCollection:
    """In-memory replacement for a Motor collection."""

    def __init__(self):
        self._docs: list[dict] = []
        self._indexes: list[Any] = []

    async def insert_one(self, doc: dict):
        self._docs.append({**doc})

    async def insert_many(self, docs: list[dict]):
        for doc in docs:
            self._docs.append({**doc})

    async def find_one(self, query: dict, projection: dict | None = None):
        for doc in self._docs:
            if all(doc.get(k) == v for k, v in query.items()):
                result = dict(doc)
                if projection:
                    if "_id" in projection and projection["_id"] == 0:
                        result.pop("_id", None)
                    filtered = {}
                    for key in projection:
                        if key == "_id":
                            continue
                        if projection[key] == 1 and key in result:
                            filtered[key] = result[key]
                    if any(v == 1 for k, v in projection.items() if k != "_id"):
                        return filtered if filtered else None
                result.pop("_id", None)
                return result
        return None

    def find(self, query: dict = None, projection: dict | None = None):
        query = query or {}
        results = []
        for doc in self._docs:
            match = True
            for k, v in query.items():
                if k == "$or":
                    or_match = False
                    for cond in v:
                        if all(self._match_cond(doc, ck, cv) for ck, cv in cond.items()):
                            or_match = True
                            break
                    if not or_match:
                        match = False
                elif isinstance(v, dict) and "$in" in v:
                    if doc.get(k) not in v["$in"]:
                        match = False
                elif isinstance(v, dict) and "$regex" in v:
                    import re
                    flags = re.IGNORECASE if v.get("$options") == "i" else 0
                    if not re.search(v["$regex"], str(doc.get(k, "")), flags):
                        match = False
                else:
                    if doc.get(k) != v:
                        match = False
            if match:
                result = dict(doc)
                result.pop("_id", None)
                results.append(result)
        return FakeCursor(results)

    def _match_cond(self, doc, key, value):
        if isinstance(value, dict) and "$regex" in value:
            import re
            flags = re.IGNORECASE if value.get("$options") == "i" else 0
            return bool(re.search(value["$regex"], str(doc.get(key, "")), flags))
        return doc.get(key) == value

    async def update_one(self, query: dict, update: dict):
        for doc in self._docs:
            if all(doc.get(k) == v for k, v in query.items()):
                if "$set" in update:
                    doc.update(update["$set"])
                if "$inc" in update:
                    for k, v in update["$inc"].items():
                        doc[k] = doc.get(k, 0) + v
                return
        return None

    async def find_one_and_update(self, query, update, return_document=None, projection=None):
        for doc in self._docs:
            if all(doc.get(k) == v for k, v in query.items()):
                if "$inc" in update:
                    for k, v in update["$inc"].items():
                        doc[k] = doc.get(k, 0) + v
                result = dict(doc)
                if projection:
                    result.pop("_id", None)
                    filtered = {k: result[k] for k in projection if k != "_id" and k in result}
                    return filtered
                result.pop("_id", None)
                return result
        return None

    async def delete_one(self, query: dict):
        for i, doc in enumerate(self._docs):
            if all(doc.get(k) == v for k, v in query.items()):
                self._docs.pop(i)
                return
        return None

    async def delete_many(self, query: dict):
        if not query:
            self._docs.clear()
            return
        key = list(query.keys())[0]
        val = query[key]
        if isinstance(val, dict) and "$in" in val:
            self._docs = [d for d in self._docs if d.get(key) not in val["$in"]]
        else:
            self._docs = [d for d in self._docs if d.get(key) != val]

    async def count_documents(self, query: dict) -> int:
        count = 0
        for doc in self._docs:
            match = True
            for k, v in query.items():
                if isinstance(v, dict) and "$in" in v:
                    if doc.get(k) not in v["$in"]:
                        match = False
                else:
                    if doc.get(k) != v:
                        match = False
            if match:
                count += 1
        return count

    async def aggregate(self, pipeline: list):
        docs = list(self._docs)
        for stage in pipeline:
            if "$match" in stage:
                query = stage["$match"]
                filtered = []
                for doc in docs:
                    match = True
                    for k, v in query.items():
                        if isinstance(v, dict) and "$in" in v:
                            if doc.get(k) not in v["$in"]:
                                match = False
                        else:
                            if doc.get(k) != v:
                                match = False
                    if match:
                        filtered.append(doc)
                docs = filtered
            elif "$group" in stage:
                groups: dict[str, Any] = {}
                group_spec = stage["$group"]
                id_field = group_spec["_id"]
                for doc in docs:
                    key = doc.get(id_field.lstrip("$")) if isinstance(id_field, str) else str(id_field)
                    if key not in groups:
                        groups[key] = {"_id": key}
                    for field, op in group_spec.items():
                        if field == "_id":
                            continue
                        if isinstance(op, dict) and "$sum" in op:
                            groups[key][field] = groups[key].get(field, 0) + 1
                docs = list(groups.values())
        for doc in docs:
            yield doc

    async def create_index(self, *args, **kwargs):
        pass


class FakeCursor:
    def __init__(self, results):
        self._results = results
        self._sort_key = None
        self._sort_dir = 1
        self._limit_val = None

    def sort(self, key, direction=1):
        if isinstance(key, str):
            self._sort_key = key
            self._sort_dir = direction
        return self

    def limit(self, n):
        self._limit_val = n
        return self

    async def to_list(self, length=None):
        results = list(self._results)
        if self._sort_key:
            results.sort(
                key=lambda x: x.get(self._sort_key, ""),
                reverse=(self._sort_dir == -1),
            )
        limit = self._limit_val or length or len(results)
        return results[:limit]


@pytest.fixture(autouse=True)
def patch_collections(monkeypatch):
    """Replace all database collection accessors with FakeCollections."""
    users = FakeCollection()
    projects = FakeCollection()
    issues = FakeCollection()
    comments = FakeCollection()

    monkeypatch.setattr(db, "get_users_collection", lambda: users)
    monkeypatch.setattr(db, "get_projects_collection", lambda: projects)
    monkeypatch.setattr(db, "get_issues_collection", lambda: issues)
    monkeypatch.setattr(db, "get_comments_collection", lambda: comments)
    monkeypatch.setattr(db, "ensure_indexes", AsyncMock())

    # Disable rate limiter in tests (20/min is too tight for test suites)
    from backend.rate_limit import limiter
    limiter.enabled = False
    yield {"users": users, "projects": projects, "issues": issues, "comments": comments}
    limiter.enabled = True


@pytest.fixture
def client():
    return TestClient(app, raise_server_exceptions=False)


@pytest.fixture
def auth_token():
    return create_access_token("test-user-id", "ADMIN", ["ADMIN"])

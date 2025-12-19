# Tests for Comment CRUD APIs
from modules.task.types import TaskErrorCode
from tests.modules.task.base_test_task import BaseTestTask


class TestCommentApi(BaseTestTask):

    def get_comment_url(self, account_id: str, task_id: str) -> str:
        return f"http://127.0.0.1:8080/api/accounts/{account_id}/tasks/{task_id}/comments"

    def get_comment_by_id_url(self, account_id: str, task_id: str, comment_id: str) -> str:
        return f"http://127.0.0.1:8080/api/accounts/{account_id}/tasks/{task_id}/comments/{comment_id}"

    def make_comment_request(self, method: str, account_id: str, token: str, task_id: str, comment_id: str = None, data: dict = None):
        from server import app
        import json
        url = self.get_comment_by_id_url(account_id, task_id, comment_id) if comment_id else self.get_comment_url(account_id, task_id)
        headers = {**self.HEADERS, "Authorization": f"Bearer {token}"}
        with app.test_client() as client:
            if method == "POST":
                return client.post(url, headers=headers, data=json.dumps(data))
            elif method == "PATCH":
                return client.patch(url, headers=headers, data=json.dumps(data))
            elif method == "DELETE":
                return client.delete(url, headers=headers)

    def test_add_comment(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        response = self.make_comment_request("POST", account.id, token, task.id, data={"content": "Test comment"})
        assert response.status_code == 201
        assert response.json["content"] == "Test comment"
        assert response.json["id"] is not None

    def test_add_comment_missing_content(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        response = self.make_comment_request("POST", account.id, token, task.id, data={})
        self.assert_error_response(response, 400, TaskErrorCode.BAD_REQUEST)

    def test_update_comment(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        create_resp = self.make_comment_request("POST", account.id, token, task.id, data={"content": "Original"})
        comment_id = create_resp.json["id"]
        response = self.make_comment_request("PATCH", account.id, token, task.id, comment_id, data={"content": "Updated"})
        assert response.status_code == 200
        assert response.json["content"] == "Updated"

    def test_update_comment_not_found(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        response = self.make_comment_request("PATCH", account.id, token, task.id, "nonexistent", data={"content": "Updated"})
        self.assert_error_response(response, 404, TaskErrorCode.COMMENT_NOT_FOUND)

    def test_delete_comment(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        create_resp = self.make_comment_request("POST", account.id, token, task.id, data={"content": "To delete"})
        comment_id = create_resp.json["id"]
        response = self.make_comment_request("DELETE", account.id, token, task.id, comment_id)
        assert response.status_code == 204

    def test_delete_comment_not_found(self) -> None:
        account, token = self.create_account_and_get_token()
        task = self.create_test_task(account_id=account.id)
        response = self.make_comment_request("DELETE", account.id, token, task.id, "nonexistent")
        self.assert_error_response(response, 404, TaskErrorCode.COMMENT_NOT_FOUND)

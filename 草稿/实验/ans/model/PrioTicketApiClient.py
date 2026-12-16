import base64
import json
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone


PASS_ALLOWED_STATUSES = {"REDEEMED", "CHARGED", "CHECKED_IN", "CHECKED_OUT"}
FORCE_RETRY_STATUSES = {"TOO_EARLY", "TOO_LATE"}


class PrioTicketApiClient:
    """PrioTicket Supplier API V3.2 客户端（优先真实 HTTP 调用，不可达时平滑回退本地 Mock）。"""

    def __init__(self, api_cfg: dict, mock_db: dict):
        self.base_url = api_cfg["base_url"].rstrip("/")
        self.client_id = api_cfg.get("client_id", "")
        self.client_secret = api_cfg.get("client_secret", "")
        self.api_key = api_cfg.get("api_key", "")
        self.mock_token_resp = api_cfg.get("mock_token_response", {})
        self.mock_db = mock_db
        self.access_token: str | None = None
        self.token_expires_at: float = 0.0
        self._fallback_mock: bool = False

    def _request_json(self, req: urllib.request.Request) -> dict:
        ssl_ctx = ssl.create_default_context() if req.full_url.startswith("https://") else None
        try:
            with urllib.request.urlopen(req, timeout=8, context=ssl_ctx) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as err:
            raw = err.read().decode("utf-8", errors="replace")
            if err.code == 404:
                raise ConnectionError(f"HTTP 404（服务端未启用 {req.full_url}）") from err
            try:
                body = json.loads(raw)
            except json.JSONDecodeError as json_err:
                raise ConnectionError(f"HTTP {err.code}: {raw[:120]}") from json_err
            if isinstance(body, dict) and "error" in body:
                if err.code == 401:
                    self.access_token = None
                    self.token_expires_at = 0.0
                return body
            raise ConnectionError(f"HTTP {err.code}: {raw[:120]}") from err
        except (urllib.error.URLError, TimeoutError, OSError) as err:
            raise ConnectionError(str(err)) from err

    def _enter_fallback(self, reason: str) -> None:
        if not self._fallback_mock:
            self._fallback_mock = True
            print(f"  [Prio API 降级Mock] 无法连接 {self.base_url}（{reason}），改用 test.json 本地模拟票库")

    # --- 真实 HTTP API 实现 1：POST /oauth2/token 获取 Bearer Token ---
    def _real_get_token(self) -> dict:
        url = f"{self.base_url}/oauth2/token"
        if self.api_key:
            url += f"?key={urllib.parse.quote(self.api_key)}"
        cred = f"{urllib.parse.quote(self.client_id)}:{urllib.parse.quote(self.client_secret)}"
        auth_b64 = base64.b64encode(cred.encode("utf-8")).decode("ascii")
        body = urllib.parse.urlencode({
            "grant_type": "client_credentials",
            "scope": "https://www.prioticketapis.com/auth/supplier.redemption",
        }).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=body,
            method="POST",
            headers={
                "Authorization": f"Basic {auth_b64}",
                "Content-Type": "application/x-www-form-urlencoded",
            },
        )
        return self._request_json(req)

    # --- 真实 HTTP API 实现 2：GET /redemption/{passcode} 查票状态 ---
    def _real_get_status(self, passcode: str) -> dict:
        url = f"{self.base_url}/redemption/{urllib.parse.quote(passcode)}"
        req = urllib.request.Request(
            url,
            method="GET",
            headers={"Authorization": f"Bearer {self.access_token}"},
        )
        return self._request_json(req)

    # --- 真实 HTTP API 实现 3：POST /redemption 正式核销 ---
    def _real_redeem(self, passcode: str, tx_ref: str, force_entry: bool = False, user_id: str = "GATE_01") -> dict:
        url = f"{self.base_url}/redemption"
        payload = {
            "api_version": "3.2",
            "data": {
                "kind": "redemption",
                "redemption": {
                    "passcode": passcode,
                    "user_id": user_id,
                    "force_entry": force_entry,
                    "group_checkin": False,
                    "transaction_reference": tx_ref,
                    "location": {"location_id": "SINGLE_GATE_1"},
                },
            },
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            method="POST",
            headers={
                "Authorization": f"Bearer {self.access_token}",
                "Content-Type": "application/json; charset=utf-8",
            },
        )
        return self._request_json(req)

    def ensure_token(self, force_refresh: bool = False) -> str:
        # 上位机进程级缓存 JWT，直至临近过期前 30s 再向认证端点换取
        if not force_refresh and self.access_token and time.monotonic() < self.token_expires_at - 30:
            return self.access_token
        if self._fallback_mock:
            return self._use_mock_token()

        # 若切换为官方测试站 https://test-api.prioticket.com/v3.2/supplier 且网络/凭据不可用，
        # 自动降级回本地 test.json Mock；当本地 3D 仿真服务已启动时，此处真实发出 HTTP 请求。
        try:
            token_resp = self._real_get_token()
            if "access_token" not in token_resp:
                raise ConnectionError(token_resp.get("error_description") or token_resp.get("error") or "OAuth2 鉴权失败")
            self.access_token = token_resp["access_token"]
            expires_in = float(token_resp.get("expires_in", 3600))
            self.token_expires_at = time.monotonic() + expires_in
            print(
                f"  [Prio API 真HTTP] Token 已缓存 (url={self.base_url}, "
                f"type={token_resp.get('token_type', 'Bearer')}, expires_in={int(expires_in)}s)"
            )
            return self.access_token
        except ConnectionError as err:
            self._enter_fallback(str(err))
            return self._use_mock_token()

    def _use_mock_token(self) -> str:
        token_resp = self.mock_token_resp
        self.access_token = token_resp["access_token"]
        expires_in = float(token_resp.get("expires_in", 3600))
        self.token_expires_at = time.monotonic() + expires_in
        print(f"  [Prio API] Mock Token 就绪 (type={token_resp['token_type']}, expires_in={int(expires_in)}s)")
        return self.access_token

    def get_status(self, passcode: str) -> dict:
        self.ensure_token()
        if not self._fallback_mock:
            try:
                resp = self._real_get_status(passcode)
                if resp.get("error") in ("invalid_token", "invalid_client") and not self.access_token:
                    self.ensure_token(force_refresh=True)
                    resp = self._real_get_status(passcode)
                return resp
            except ConnectionError as err:
                self._enter_fallback(str(err))

        rec = self.mock_db.get(passcode)
        if not rec:
            return {"api_version": "3.2", "error": "INVALID_CODE", "error_description": "Passcode not found"}
        return {"api_version": "3.2", "data": {"passcode": dict(rec)}}

    def redeem(self, passcode: str, tx_ref: str, force_entry: bool = False, user_id: str = "GATE_01") -> dict:
        self.ensure_token()
        if not self._fallback_mock:
            try:
                resp = self._real_redeem(passcode=passcode, tx_ref=tx_ref, force_entry=force_entry, user_id=user_id)
                if resp.get("error") in ("invalid_token", "invalid_client") and not self.access_token:
                    self.ensure_token(force_refresh=True)
                    resp = self._real_redeem(passcode=passcode, tx_ref=tx_ref, force_entry=force_entry, user_id=user_id)
                return resp
            except ConnectionError as err:
                self._enter_fallback(str(err))

        rec = self.mock_db.get(passcode)
        if not rec:
            return {"api_version": "3.2", "error": "INVALID_CODE", "error_description": "Passcode not found"}
        result = dict(rec)
        status = rec["redeem_status"]
        if status in PASS_ALLOWED_STATUSES:
            result["redeem_status"] = "ALREADY_REDEEMED"
        elif status == "PENDING" or (
            status in FORCE_RETRY_STATUSES and force_entry and rec.get("force_entry_allowed", True)
        ):
            redeemed_at = datetime.now(timezone(timedelta(hours=8))).isoformat(timespec="seconds")
            result.update(
                redeem_status="REDEEMED",
                redeem_count=rec.get("redeem_count", 0) + 1,
                redeem_date_time_latest=redeemed_at,
                transaction_reference=tx_ref,
            )
            self.mock_db[passcode] = result.copy()
        return {"api_version": "3.2", "data": {"passcode": result}}

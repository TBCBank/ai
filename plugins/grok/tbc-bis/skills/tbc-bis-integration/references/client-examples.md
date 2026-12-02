# Minimal BIS clients

All examples read credentials from environment variables and default to the **sandbox**:

```bash
export TBC_BIS_BASE_URL="https://test-api.tbcbank.ge"   # production: https://api.tbcbank.ge
export TBC_BIS_CLIENT_ID="..."                          # never commit
export TBC_BIS_CLIENT_SECRET="..."                      # never commit
```

## curl

```bash
# 1) Token (HTTP Basic + form body). Request only the scopes you need.
TOKEN=$(curl -s -X POST "$TBC_BIS_BASE_URL/oauth/token" \
  -u "$TBC_BIS_CLIENT_ID:$TBC_BIS_CLIENT_SECRET" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data-urlencode "grant_type=client_credentials" \
  --data-urlencode "scope=bab_accounts bab_transfers" | jq -r .access_token)

# 2) Account movements, first page
curl -s "$TBC_BIS_BASE_URL/bab/v1/accounts/movements?PeriodFrom=2026-06-01&PeriodTo=2026-06-30&PageIndex=0&PageSize=700" \
  -H "Authorization: Bearer $TOKEN" -H "Accept: application/json"

# 3) Balance
curl -s "$TBC_BIS_BASE_URL/bab/v1/accounts/GE48TB7873440574631292/balances/GEL" \
  -H "Authorization: Bearer $TOKEN"
```

## Python (requests)

```python
import os, time, base64, threading
from decimal import Decimal
import requests

class TbcBisClient:
    def __init__(self, base_url=None, client_id=None, client_secret=None,
                 scopes=("bab_accounts",), timeout=30):
        self.base_url = (base_url or os.environ.get("TBC_BIS_BASE_URL", "https://test-api.tbcbank.ge")).rstrip("/")
        self._client_id = client_id or os.environ["TBC_BIS_CLIENT_ID"]
        self._client_secret = client_secret or os.environ["TBC_BIS_CLIENT_SECRET"]
        self.scopes = " ".join(scopes)
        self.timeout = timeout
        self._token, self._expires_at = None, 0.0
        self._lock = threading.Lock()
        self.session = requests.Session()

    def _get_token(self, force=False):
        with self._lock:
            if not force and self._token and time.time() < self._expires_at - 60:
                return self._token
            basic = base64.b64encode(f"{self._client_id}:{self._client_secret}".encode()).decode()
            r = self.session.post(f"{self.base_url}/oauth/token",
                                  headers={"Authorization": f"Basic {basic}"},
                                  data={"grant_type": "client_credentials", "scope": self.scopes},
                                  timeout=self.timeout)
            r.raise_for_status()
            body = r.json()
            self._token = body["access_token"]
            self._expires_at = body.get("issued_at", time.time()) + body["expires_in"]
            return self._token

    def request(self, method, path, **kw):
        for attempt in (1, 2):
            headers = {"Authorization": f"Bearer {self._get_token(force=attempt == 2)}",
                       "Accept": "application/json"}
            r = self.session.request(method, f"{self.base_url}{path}", headers=headers,
                                     timeout=self.timeout, **kw)
            if r.status_code != 401:
                break
        if r.status_code >= 400:
            raise TbcBisError(r)
        return r.json(parse_float=Decimal)

    def iter_movements(self, period_from, period_to, account=None, currency=None, page_size=700):
        params = {"PeriodFrom": period_from, "PeriodTo": period_to, "PageSize": page_size}
        if account:
            params |= {"AccountNumber": account, "AccountCurrencyCode": currency}
        page, seen = 0, 0
        while True:
            data = self.request("GET", "/bab/v1/accounts/movements", params={**params, "PageIndex": page})
            items = data.get("transactions") or []
            yield from items
            seen += len(items)
            if not items or seen >= data.get("total", 0):
                return
            page += 1

class TbcBisError(Exception):
    def __init__(self, response):
        try:
            p = response.json()
        except ValueError:
            p = {}
        self.status = response.status_code
        self.code, self.title = p.get("code"), p.get("title")
        self.trace_id, self.errors = p.get("traceId"), p.get("errors")
        super().__init__(f"{self.status} {self.code} {self.title} traceId={self.trace_id} {self.errors or ''}")
```

## TypeScript (Node 18+, built-in fetch)

```ts
type Problem = { type?: string; title?: string; status: number; detail?: string | null;
  code?: string; traceId?: string; errors?: Record<string, string[]> | null };

export class TbcBisError extends Error {
  constructor(public problem: Problem) {
    super(`${problem.status} ${problem.code ?? ""} ${problem.title ?? ""} traceId=${problem.traceId ?? "-"}`);
  }
}

export class TbcBisClient {
  private token?: string;
  private expiresAt = 0;
  private pending?: Promise<string>;

  constructor(
    private baseUrl = process.env.TBC_BIS_BASE_URL ?? "https://test-api.tbcbank.ge",
    private clientId = process.env.TBC_BIS_CLIENT_ID!,
    private clientSecret = process.env.TBC_BIS_CLIENT_SECRET!,
    private scopes: string[] = ["bab_accounts"],
  ) {}

  private async getToken(force = false): Promise<string> {
    if (!force && this.token && Date.now() / 1000 < this.expiresAt - 60) return this.token;
    this.pending ??= (async () => {
      const res = await fetch(`${this.baseUrl}/oauth/token`, {
        method: "POST",
        headers: {
          Authorization: "Basic " + Buffer.from(`${this.clientId}:${this.clientSecret}`).toString("base64"),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ grant_type: "client_credentials", scope: this.scopes.join(" ") }),
      });
      if (!res.ok) throw new TbcBisError({ status: res.status, title: await res.text() });
      const t = await res.json();
      this.token = t.access_token;
      this.expiresAt = (t.issued_at ?? Date.now() / 1000) + t.expires_in;
      return this.token!;
    })().finally(() => (this.pending = undefined));
    return this.pending;
  }

  async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    let res!: Response;
    for (const force of [false, true]) {
      res = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${await this.getToken(force)}`,
          Accept: "application/json",
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (res.status !== 401) break;
    }
    if (!res.ok) throw new TbcBisError(await res.json().catch(() => ({ status: res.status })));
    return res.json() as Promise<T>;
  }
}
```

## C# (.NET 8, HttpClient)

```csharp
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;

public sealed class TbcBisClient(HttpClient http, string clientId, string clientSecret, string scopes = "bab_accounts")
{
    private readonly SemaphoreSlim _lock = new(1, 1);
    private string? _token;
    private DateTimeOffset _expiresAt;

    private async Task<string> GetTokenAsync(bool force, CancellationToken ct)
    {
        if (!force && _token is not null && DateTimeOffset.UtcNow < _expiresAt.AddSeconds(-60)) return _token;
        await _lock.WaitAsync(ct);
        try
        {
            if (!force && _token is not null && DateTimeOffset.UtcNow < _expiresAt.AddSeconds(-60)) return _token;
            using var req = new HttpRequestMessage(HttpMethod.Post, "/oauth/token")
            {
                Content = new FormUrlEncodedContent(new Dictionary<string, string>
                {
                    ["grant_type"] = "client_credentials",
                    ["scope"] = scopes,
                }),
            };
            req.Headers.Authorization = new AuthenticationHeaderValue("Basic",
                Convert.ToBase64String(Encoding.UTF8.GetBytes($"{clientId}:{clientSecret}")));
            using var res = await http.SendAsync(req, ct);
            res.EnsureSuccessStatusCode();
            var t = (await res.Content.ReadFromJsonAsync<TokenResponse>(cancellationToken: ct))!;
            _token = t.access_token;
            _expiresAt = DateTimeOffset.FromUnixTimeSeconds(t.issued_at).AddSeconds(t.expires_in);
            return _token;
        }
        finally { _lock.Release(); }
    }

    public async Task<T> SendAsync<T>(HttpMethod method, string path, object? body = null, CancellationToken ct = default)
    {
        HttpResponseMessage? res = null;
        foreach (var force in new[] { false, true })
        {
            res?.Dispose();
            using var req = new HttpRequestMessage(method, path);
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", await GetTokenAsync(force, ct));
            if (body is not null) req.Content = JsonContent.Create(body);
            res = await http.SendAsync(req, ct);
            if (res.StatusCode != HttpStatusCode.Unauthorized) break;
        }
        using (res)
        {
            if (!res!.IsSuccessStatusCode)
                throw new TbcBisException((int)res.StatusCode, await res.Content.ReadAsStringAsync(ct));
            return (await res.Content.ReadFromJsonAsync<T>(cancellationToken: ct))!;
        }
    }

    private sealed record TokenResponse(string access_token, string token_type, string scope, long issued_at, int expires_in);
}

public sealed class TbcBisException(int status, string problemJson)
    : Exception($"TBC BIS error {status}: {problemJson}")
{
    public int Status { get; } = status;
    public string ProblemJson { get; } = problemJson;
}

// Registration (credentials from configuration / secret store, never hardcoded):
// services.AddHttpClient("tbc-bis", c => c.BaseAddress = new Uri(config["TbcBis:BaseUrl"] ?? "https://test-api.tbcbank.ge"));
// services.AddSingleton(sp => new TbcBisClient(
//     sp.GetRequiredService<IHttpClientFactory>().CreateClient("tbc-bis"),
//     config["TbcBis:ClientId"]!, config["TbcBis:ClientSecret"]!, "bab_accounts bab_transfers"));
```

Notes:

- Use a decimal type for `amount`, balances and sums.
- The token is shared by all requests until ~60 s before expiry (validity is 1 hour); one forced refresh is attempted on `401`.
- Do not retry `POST /bab/v1/transfers/*` blindly - see the `tbc-bis-transfers` skill for the idempotent recovery flow.

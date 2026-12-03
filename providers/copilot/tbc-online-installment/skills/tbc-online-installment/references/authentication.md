# Online Installment – authentication

Source: https://developers.tbcbank.ge/docs/installment-get-access-token.md

OAuth 2.0 **Client Credentials** flow. The developer app Key is the `client_id` and the Secret is the `client_secret`. Send both in an HTTP Basic header.

```http
POST {BASE_URL}/oauth/token
Authorization: Basic base64(<API_KEY>:<API_SECRET>)
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials&scope=online_installments
```

Response fields: `access_token`, `token_type` (the docs show `BearerToken`), `scope`, `issued_at`, `expires_in`.

Send the token on every installment call as `Authorization: Bearer <access_token>`.

> ⚠️ The docs describe `expires_in` as milliseconds, but the example value (`7775999`) looks like seconds (about 90 days). Don't rely on the unit. Cache the token, refresh it on the first `401`, and retry once.

## Example (C# / .NET)

```csharp
public sealed class TbcInstallmentAuth(HttpClient http, IConfiguration cfg)
{
    private string? _token;

    public async Task<string> GetTokenAsync(bool forceRefresh = false)
    {
        if (_token is not null && !forceRefresh) return _token;
        var basic = Convert.ToBase64String(Encoding.UTF8.GetBytes(
            $"{cfg["TbcInstallment:ClientId"]}:{cfg["TbcInstallment:ClientSecret"]}"));
        using var req = new HttpRequestMessage(HttpMethod.Post, $"{cfg["TbcInstallment:BaseUrl"]}/oauth/token")
        {
            Content = new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["grant_type"] = "client_credentials",
                ["scope"] = "online_installments"
            })
        };
        req.Headers.Authorization = new AuthenticationHeaderValue("Basic", basic);
        using var res = await http.SendAsync(req);
        res.EnsureSuccessStatusCode();
        using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync());
        return _token = doc.RootElement.GetProperty("access_token").GetString()!;
    }
}
```

Keep the configuration values in user secrets, environment variables, or a vault, never in `appsettings.json` checked into git.

# Smoke test for public access + admin-only security. Usage: ./scripts/smoke-test.ps1 -AdminPassword <pw> [-Base http://localhost:8080]
param([string]$AdminPassword = $env:ADMIN_PASSWORD, [string]$Base = "http://localhost:8080", [string]$AdminUser = "admin")
$ErrorActionPreference = "Continue"
$script:fail = 0
function Req($method, $path, $token, $body) {
  $h = @{}; if ($token) { $h.Authorization = "Bearer $token" }
  try {
    $p = @{ Method = $method; Uri = "$Base$path"; Headers = $h; ContentType = "application/json" }
    if ($body) { $p.Body = ($body | ConvertTo-Json -Depth 5) }
    $r = Invoke-RestMethod @p; return @{ code = 200; body = $r }
  } catch { return @{ code = [int]$_.Exception.Response.StatusCode; body = $null } }
}
function Check($name, $cond) { if ($cond) { "PASS  $name" } else { "FAIL  $name"; $script:fail++ } }

$a = Req POST /api/auth/login $null @{ username = $AdminUser; password = $AdminPassword }
Check "admin login" ($a.code -eq 200); $at = $a.body.token
Check "bad password -> 401" ((Req POST /api/auth/login $null @{ username = $AdminUser; password = "wrong" }).code -eq 401)
Check "guest reads products" ((Req GET /api/products $null).code -eq 200)
Check "guest reads categories" ((Req GET /api/categories $null).code -eq 200)
Check "guest reads filters" ((Req GET /api/filters $null).code -eq 200)
Check "guest reads preview rooms" ((Req GET /api/preview/templates $null).code -eq 200)
Check "guest blocked from admin templates list" ((Req GET /api/admin/templates $null).code -eq 401)
Check "guest blocked from admin product create" ((Req POST /api/admin/products $null @{ name = "x"; categoryId = 1 }).code -eq 401)
Check "bad token blocked from admin API" ((Req GET /api/admin/templates "not-a-token").code -eq 401)
Check "customer-account API removed" ((Req GET /api/admin/users $at).code -ne 200)
Check "admin reads admin templates" ((Req GET /api/admin/templates $at).code -eq 200)
Check "admin /me" ((Req GET /api/auth/me $at).code -eq 200)
Check "wrong OTP rejected" ((Req POST /api/auth/admin/verify-otp $null @{ email = "nobody@example.com"; code = "123456" }).code -eq 400)
Check "reset with fake token rejected" ((Req POST /api/auth/admin/reset-password $null @{ resetToken = "fake"; newPassword = "Abcdefgh1234" }).code -eq 400)
$lo = Req POST /api/auth/logout $at
Check "logout" ($lo.code -eq 200)
Check "token invalid after logout" ((Req GET /api/admin/templates $at).code -eq 401)
"`nFailures: $script:fail"; exit $script:fail

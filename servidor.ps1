# Servidor simples para abrir a agenda no navegador do computador.
# Uso:  powershell -ExecutionPolicy Bypass -File servidor.ps1
# Depois abra http://localhost:8080 no Chrome. Para parar: Ctrl+C.
# Só responde ao próprio computador (localhost), ninguém de fora acessa.

$porta = 8080
$pasta = $PSScriptRoot
$tipos = @{
  ".html" = "text/html; charset=utf-8"; ".css" = "text/css; charset=utf-8"
  ".js" = "text/javascript; charset=utf-8"; ".json" = "application/json; charset=utf-8"
  ".webmanifest" = "application/manifest+json"; ".png" = "image/png"; ".svg" = "image/svg+xml"
  ".woff2" = "font/woff2"; ".ico" = "image/x-icon"
}

$servidor = New-Object System.Net.HttpListener
$servidor.Prefixes.Add("http://localhost:$porta/")
$servidor.Start()
Write-Host "Agenda em http://localhost:$porta  (Ctrl+C para parar)"

try {
  while ($servidor.IsListening) {
    $ctx = $servidor.GetContext()
    $resp = $ctx.Response
    try {
      $caminho = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart("/")
      if ($caminho -eq "") { $caminho = "index.html" }
      $arquivo = [IO.Path]::GetFullPath((Join-Path $pasta $caminho))
      $resp.Headers.Add("Cache-Control", "no-store")
      if ($arquivo.StartsWith($pasta) -and (Test-Path $arquivo -PathType Leaf)) {
        $ext = [IO.Path]::GetExtension($arquivo).ToLower()
        $resp.ContentType = if ($tipos[$ext]) { $tipos[$ext] } else { "application/octet-stream" }
        $bytes = [IO.File]::ReadAllBytes($arquivo)
        $resp.ContentLength64 = $bytes.Length
        if ($ctx.Request.HttpMethod -ne "HEAD") { $resp.OutputStream.Write($bytes, 0, $bytes.Length) }
      } else {
        $resp.StatusCode = 404
      }
    } catch {
      Write-Host "Erro: $_"
    } finally {
      try { $resp.Close() } catch {}
    }
  }
} finally {
  $servidor.Stop()
}

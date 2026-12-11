param(
  [int]$Port = 8080
)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

# Descobre o IP local na rede Wi-Fi/LAN para acesso pelo celular
$LocalIp = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
  Where-Object {
    $_.IPAddress -notlike '127.*' -and
    $_.IPAddress -notlike '169.254.*' -and
    $_.PrefixOrigin -ne 'WellKnown' -and
    $_.InterfaceAlias -notmatch 'vEthernet|WSL|Loopback|VirtualBox|VMware'
  } |
  Select-Object -First 1 -ExpandProperty IPAddress)

# TcpListener em 0.0.0.0 funciona sem precisar de privilégios de Administrador no Windows
$Listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any, $Port)
$Listener.Start()

Write-Host ""
Write-Host "Servidor iniciado para Football Runners!" -ForegroundColor Green
Write-Host "  Computador: http://localhost:$Port/" -ForegroundColor Cyan
if ($LocalIp) {
  Write-Host "  Celular (mesmo Wi-Fi): http://${LocalIp}:$Port/" -ForegroundColor Yellow
} else {
  Write-Host "  Celular (mesmo Wi-Fi): http://<IP-DO-SEU-PC>:$Port/" -ForegroundColor Yellow
}
Write-Host "Pressione Ctrl+C para encerrar."
Write-Host ""

$MimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.svg'  = 'image/svg+xml'
}

function Send-HttpResponse {
  param(
    [System.Net.Sockets.NetworkStream]$Stream,
    [int]$StatusCode,
    [string]$StatusText,
    [string]$ContentType,
    [byte[]]$Body
  )
  $Header = "HTTP/1.1 $StatusCode $StatusText`r`nContent-Type: $ContentType`r`nContent-Length: $($Body.Length)`r`nCache-Control: no-cache`r`nConnection: close`r`n`r`n"
  $HeaderBytes = [System.Text.Encoding]::ASCII.GetBytes($Header)
  $Stream.Write($HeaderBytes, 0, $HeaderBytes.Length)
  if ($Body.Length -gt 0) {
    $Stream.Write($Body, 0, $Body.Length)
  }
  $Stream.Flush()
}

try {
  while ($true) {
    if (-not $Listener.Pending()) {
      Start-Sleep -Milliseconds 50
      continue
    }
    $Client = $Listener.AcceptTcpClient()
    try {
      $Stream = $Client.GetStream()
      $Reader = New-Object System.IO.StreamReader($Stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $RequestLine = $Reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($RequestLine)) { continue }

      # Lê cabeçalhos até a linha em branco
      while ($true) {
        $Line = $Reader.ReadLine()
        if ([string]::IsNullOrEmpty($Line)) { break }
      }

      $Parts = $RequestLine.Split(' ')
      if ($Parts.Length -lt 2) { continue }

      $RawPath = $Parts[1].Split('?')[0]
      if ($RawPath -eq '/') { $RawPath = '/index.html' }

      $Relative = [System.Uri]::UnescapeDataString($RawPath).TrimStart('/').Replace('/', '\')
      $FullPath = [System.IO.Path]::GetFullPath((Join-Path $Root $Relative))

      if (-not $FullPath.StartsWith($Root, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $FullPath -PathType Leaf)) {
        $NotFound = [System.Text.Encoding]::UTF8.GetBytes('404 Not Found')
        Send-HttpResponse -Stream $Stream -StatusCode 404 -StatusText 'Not Found' -ContentType 'text/plain; charset=utf-8' -Body $NotFound
        continue
      }

      $Ext = [System.IO.Path]::GetExtension($FullPath).ToLowerInvariant()
      $Mime = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { 'application/octet-stream' }
      $Bytes = [System.IO.File]::ReadAllBytes($FullPath)
      Send-HttpResponse -Stream $Stream -StatusCode 200 -StatusText 'OK' -ContentType $Mime -Body $Bytes
    } catch {
      # Ignora desconexões abruptas do cliente
    } finally {
      $Client.Close()
    }
  }
} finally {
  $Listener.Stop()
}

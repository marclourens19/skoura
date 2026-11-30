param(
  [Parameter(Mandatory = $true)]
  [string] $TargetPath
)

$ErrorActionPreference = "Stop"
Import-Module Microsoft.PowerShell.Security -ErrorAction Stop
$signature = Get-AuthenticodeSignature -LiteralPath $TargetPath -ErrorAction Stop
[pscustomobject]@{
  Path = $TargetPath
  Status = [string] $signature.Status
  StatusMessage = $signature.StatusMessage
  Subject = $signature.SignerCertificate.Subject
  Thumbprint = $signature.SignerCertificate.Thumbprint
} | ConvertTo-Json -Compress

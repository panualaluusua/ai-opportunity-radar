# Creates the five Brightwater sample projects on a site via REST (approved by Panu 3 Dec 2026).
# Usage: .\scripts\create-sample-projects.ps1 [-Site panualaluusua.atlassian.net]
# Uses FORGE_EMAIL / FORGE_API_TOKEN from the environment; never prints them. Skips keys that already exist.
param([string]$Site = 'one-atlas-qtdv.atlassian.net')
$ErrorActionPreference = 'Stop'
$site = "https://$Site"
$pair = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("$($env:FORGE_EMAIL):$($env:FORGE_API_TOKEN)"))
$h = @{ Authorization = "Basic $pair"; Accept = 'application/json' }
$me = Invoke-RestMethod -Uri "$site/rest/api/3/myself" -Headers $h
$projects = @(
  @{ key = 'BWIT'; name = 'IT Service Desk (sample)' },
  @{ key = 'BWHR'; name = 'People HR (sample)' },
  @{ key = 'BWFIN'; name = 'Finance (sample)' },
  @{ key = 'BWPRC'; name = 'Procurement (sample)' },
  @{ key = 'BWSAL'; name = 'Sales Operations (sample)' }
)
foreach ($p in $projects) {
  try {
    Invoke-RestMethod -Uri "$site/rest/api/3/project/$($p.key)" -Headers $h | Out-Null
    Write-Output "$($p.key) exists, skipped"
    continue
  } catch { }
  $body = @{
    key = $p.key; name = $p.name; leadAccountId = $me.accountId; projectTypeKey = 'business'
    projectTemplateKey = 'com.atlassian.jira-core-project-templates:jira-core-simplified-task-tracking'
    description = 'Synthetic sample data for AI Opportunity Radar (Codegeist 2026).'
  } | ConvertTo-Json
  try {
    $r = Invoke-RestMethod -Method Post -Uri "$site/rest/api/3/project" -Headers $h -ContentType 'application/json' -Body $body
    Write-Output "$($p.key) created (id $($r.id))"
  } catch {
    Write-Output "$($p.key) FAILED: $($_.Exception.Message) $($_.ErrorDetails.Message)"
  }
}

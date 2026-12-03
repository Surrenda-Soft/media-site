param(
  [string]$ProjectId = "good-deed-day-au",
  [string]$DisplayName = "Good Deed Day Australia",
  [string]$BillingAccountId = "",
  [string]$AdminEmail = "",
  [string]$AdminPassword = "",
  [string]$Region = "australia-southeast1"
)

$ErrorActionPreference = "Stop"

Write-Host "==> Checking gcloud authentication..."
$activeAccount = (gcloud auth list --filter="status:ACTIVE" --format="value(account)" 2>$null)
if (-not $activeAccount) {
  throw "No active gcloud account. Run 'gcloud auth login' first."
}
Write-Host "    Active account: $activeAccount"

Write-Host "==> Ensuring GCP project '$ProjectId' exists..."
$prevPref = $ErrorActionPreference
$ErrorActionPreference = "Continue"
$existingProject = (gcloud projects describe $ProjectId --format="value(projectId)" 2>$null)
$describeExit = $LASTEXITCODE
$ErrorActionPreference = $prevPref
if ($describeExit -ne 0 -or -not $existingProject) {
  gcloud projects create $ProjectId --name="$DisplayName" | Out-Null
  Write-Host "    Created project $ProjectId"
} else {
  Write-Host "    Project $ProjectId already exists"
}

if (-not $BillingAccountId) {
  $BillingAccountId = (gcloud billing accounts list --filter="open=true" --format="value(name)" --limit=1 2>$null)
}
if (-not $BillingAccountId) {
  throw "No open billing account found. Pass -BillingAccountId <ACCOUNT_ID> for Blaze."
}
Write-Host "==> Linking Blaze billing account $BillingAccountId..."
gcloud billing projects link $ProjectId --billing-account="$BillingAccountId" | Out-Null

Write-Host "==> Enabling Firebase, Firestore, Identity Toolkit, Storage, and App Check APIs..."
gcloud services enable `
  firebase.googleapis.com `
  firestore.googleapis.com `
  identitytoolkit.googleapis.com `
  firebasestorage.googleapis.com `
  firebaseappcheck.googleapis.com `
  --project=$ProjectId | Out-Null

$saName = "gdd-automation"
$saEmail = "$saName@$ProjectId.iam.gserviceaccount.com"
Write-Host "==> Ensuring service account $saEmail exists..."
$prevPref = $ErrorActionPreference
$ErrorActionPreference = "Continue"
$existingSa = (gcloud iam service-accounts describe $saEmail --project=$ProjectId --format="value(email)" 2>$null)
$saDescribeExit = $LASTEXITCODE
$ErrorActionPreference = $prevPref
if ($saDescribeExit -ne 0 -or -not $existingSa) {
  gcloud iam service-accounts create $saName `
    --display-name="Good Deed Day Automation" `
    --project=$ProjectId | Out-Null
}

$roles = @(
  "roles/firebase.admin",
  "roles/datastore.owner",
  "roles/storage.admin",
  "roles/firebaseauth.admin",
  "roles/serviceusage.serviceUsageAdmin"
)
foreach ($role in $roles) {
  gcloud projects add-iam-policy-binding $ProjectId `
    --member="serviceAccount:$saEmail" `
    --role="$role" `
    --quiet | Out-Null
}

$keyPath = Join-Path (Get-Location) "service-account.json"
if (-not (Test-Path $keyPath)) {
  Write-Host "==> Creating git-ignored service-account.json..."
  gcloud iam service-accounts keys create $keyPath `
    --iam-account=$saEmail `
    --project=$ProjectId | Out-Null
} else {
  Write-Host "==> Using existing service-account.json"
}

$env:GOOGLE_APPLICATION_CREDENTIALS = $keyPath

$setupArgs = @("scripts/setup-firebase-backend.mjs", "--region", $Region)
if ($AdminEmail) { $setupArgs += @("--admin-email", $AdminEmail) }
if ($AdminPassword) { $setupArgs += @("--admin-password", $AdminPassword) }

Write-Host "==> Provisioning Firebase, Firestore, Auth, and initial snapshots..."
node @setupArgs

Write-Host "==> Building frontend and deploying rules, indexes, storage, and hosting..."
npm run build
npx --yes firebase-tools@latest deploy --project $ProjectId

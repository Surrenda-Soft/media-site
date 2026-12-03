# Client Production Deployment Notifications

Good Deed Day uses GitHub Actions to email the client automatically **only when a production deployment from `main` succeeds**.

## Flow

```text
Push to main
    ↓
verify (tests, lint, UAT, production build)
    ↓
deploy (Firebase production: good-deed-day-au)
    ↓ (only if verify & deploy both succeed)
notify_client_production
    ↓
Email client:
"Good Deed Day production deployment completed successfully"
```

## Why Clients Never Receive Development Noise

The `notify_client_production` job in [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) is guarded by:

- `needs: [verify, deploy]`
- `success()` — skipped if verification or production deployment fails (or if `deploy` was skipped because no Firebase targets changed)
- `github.event_name == 'push'` and `github.ref == 'refs/heads/main'` — never runs on `develop` (staging), feature branches, or pull requests.

## Required GitHub Repository Secrets

Add these in **GitHub → Settings → Secrets and variables → Actions**:

| Secret | Required | Description |
| --- | --- | --- |
| `SMTP_HOST` | Yes | SMTP server hostname (e.g. `smtp.gmail.com`, `smtp.office365.com`, `smtp-relay.brevo.com`, `smtp.resend.com`, `smtp.sendgrid.net`) |
| `SMTP_USERNAME` | Yes | SMTP login username |
| `SMTP_PASSWORD` | Yes | SMTP password or app-specific password |
| `CLIENT_NOTIFY_EMAIL` | Yes | Recipient email address (comma-separated for multiple) |
| `SMTP_PORT` | No | SMTP port (defaults to `587`; set `465` for implicit TLS) |
| `SMTP_FROM` | No | Sender display name and address (defaults to `Good Deed Day Deployments <admin@surrendasoft.com>`) |

## Graceful Behaviour Before Secrets Are Configured

If any of the four required secrets are not yet configured, `notify_client_production` logs a `::notice::` and records a skip note in the GitHub Actions job summary **without failing the production deployment**.

## Google Workspace / Gmail (`admin@surrendasoft.com`) Setup

1. Ensure **2-Step Verification** is enabled on `admin@surrendasoft.com`.
2. Generate a **Google App Password** in Google Account Security → App Passwords.
3. Add these GitHub Secrets:
   - `SMTP_HOST`: `smtp.gmail.com`
   - `SMTP_PORT`: `465`
   - `SMTP_USERNAME`: `admin@surrendasoft.com`
   - `SMTP_PASSWORD`: `<16-character App Password, no spaces>`
   - `SMTP_FROM`: `Good Deed Day Deployments <admin@surrendasoft.com>` *(optional — already the default)*
   - `CLIENT_NOTIFY_EMAIL`: `<recipient1@example.com, recipient2@example.com>`

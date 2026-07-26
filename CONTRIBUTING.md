# Contributing to IKE

Thank you for your interest in improving the Investigation Knowledge Engine.

## Ground rules

- **No real case data.** Every record in this repository — FIR 142/2026, the seeded offenders, locations, and transactions — is synthetic, built to exercise the reasoning engine, not to represent real people or ongoing investigations. Contributions must preserve this: never commit real police data, personal data, or anything resembling it.
- **Every fact the AI states must be traceable.** The core guarantee of this platform is that a chatbot or analytics answer never states something the Reasoning Ledger or a deterministic query function didn't actually compute. Changes to `chat_service.py`, `chat_tools.py`, or the analytics services must preserve this — no free-text generation of facts.
- **Explainability is not optional.** Any new analytics endpoint should return a `basis` (or equivalent) field describing how its result was computed, following the pattern already used in `analytics_service.py`.

## Development setup

See [README.md § Installation](README.md#15-installation) and [§ Local Development](README.md#16-local-development).

## Making a change

1. Fork the repository and create a branch from `main`.
2. Backend changes: keep new endpoints behind the existing `require_role()` / `get_current_user()` dependencies unless the data is genuinely public within the app.
3. Frontend changes: match the existing page structure (`frontend/src/pages/`) and reuse the shared API client (`frontend/src/api/client.ts`) rather than adding ad-hoc fetch calls.
4. Run the existing type checks before submitting:
   ```bash
   cd frontend && npx tsc --noEmit
   ```
5. Open a pull request describing what changed and why. Screenshots or a short description of the tested flow are appreciated for UI changes.

## Reporting issues

Open a GitHub issue with:
- What you expected to happen
- What actually happened
- Steps to reproduce (which role you were signed in as, if relevant — role affects what data you can see)

## Code of Conduct

This project follows the [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you agree to uphold it.

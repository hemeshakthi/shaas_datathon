# Security Policy

## Scope

IKE is a Datathon prototype. It is **not** currently connected to any real crime database, real personal data, or production law-enforcement system — every case, offender, and transaction in this repository is synthetic seed data. This policy covers the security of the prototype codebase and its intended production deployment path.

## Reporting a Vulnerability

If you find a security issue in this repository (authentication bypass, injection vulnerability, an RBAC check that can be circumvented, a secret committed by mistake, etc.), please report it privately rather than opening a public issue:

- Open a [GitHub Security Advisory](../../security/advisories/new) on this repository, **or**
- Contact the team lead directly (see repository owner profile) with a description of the issue and reproduction steps.

Please do not include real personal data in any report, even hypothetically.

We aim to acknowledge reports within a reasonable timeframe and will credit reporters in the fix, unless anonymity is requested.

## Current Security Model

- **Authentication:** JWT-based officer sessions, passwords hashed with bcrypt.
- **Authorization:** every API route requires a valid session; sensitive routes additionally require specific roles, enforced server-side (not just hidden in the UI).
- **Audit trail:** access denials and sensitive administrative actions are logged to a dedicated audit table, queryable by Admin/SCRB roles only.
- **Secrets:** `backend/.env` (containing `JWT_SECRET` and, optionally, `ANTHROPIC_API_KEY`) is git-ignored and must never be committed. `backend/.env.example` contains only placeholder values with an explicit "change before production" warning.

## Before Any Real Deployment

This prototype's defaults (the example JWT secret, the demo account passwords, the seeded dataset) are for evaluation only. A production deployment handling real case data must, at minimum:

- Replace `JWT_SECRET` with a securely generated, environment-specific value.
- Replace or disable every demo account (`priya.nair`, `acp`, `dcp`, `scrb`, `admin`, `court`, `forensics`) and its shared password.
- Review data-retention and access-logging requirements against applicable data protection and law-enforcement governance frameworks before ingesting real records.

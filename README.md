# UI5application — Insurance Claims Management

SAPUI5 / OpenUI5 application for creating, submitting and tracking insurance claims with role-based access and realistic mock data.

## What's included

- **Three roles with restricted screens and data:** Insurance Company, Service Provider, Policy Holder. Demo credentials are shown on the Login screen with one-click sign-in.
- **Confirmation popup before submission:** Validated claims open a summary confirmation dialog requiring explicit confirmation and declaration before a claim is created.
- **Claim tracking for Service Providers and Policy Holders:** A **My Claims** tab lists only the claims raised by that provider / on that policy. Selecting a claim shows full claim information, line items and a timestamped status timeline inline, with an option to open the full tracker.
- **Expanded validations:** Policy and provider master-data verification, coverage eligibility, age and policy validity checks, date ordering, ICD-10 format, benefit-type compatibility, duplicate item detection, amount limits and remaining sum-insured checks.
- **Role-specific policy holder flow:** Mock policy holders with existing coverage types (Medical, Opto, Dental) can submit claims only against their own locked policy details and track their claim status.
- **Live mock data store** (`webapp/model/ClaimStore.js`) with 15 seeded claims, status histories, 5 policies and 4 registered providers, persisted in `localStorage` with a **Reset Data** option.

## Run locally

```bash
npm install
npm start
```

Open `http://localhost:8080`.

## Documentation

See [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) for roles, demo credentials, validation rules, mock data and the additional specifications required for a real-time claims creation application.

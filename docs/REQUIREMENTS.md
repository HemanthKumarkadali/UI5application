# Insurance Claims Management — Functional & Technical Specifications

This document describes the role-based UI5 claims creation and tracking application, the mock data set, and the additional specifications required to turn this mock prototype into a real-time insurance claims platform.

---

## 1. Roles and Screen Restrictions

Screen access is enforced in three places: sidebar visibility (`app` model flags), route guards (`Component._onBeforeRouteMatched`), and data-level authorization in controllers (a user can only open claims linked to their own provider ID or policy number).

| Screen / Route | Insurance Company | Service Provider | Policy Holder |
| --- | :---: | :---: | :---: |
| Login (`""`) | ✓ | ✓ | ✓ |
| Home (`home`) | — | ✓ | — |
| My Policy (`policy-home`) | — | — | ✓ |
| Dashboard (`dashboard`) | ✓ | — | — |
| All Claims (`all-claims`) | ✓ | — | — |
| Claim Tracker (`claim-tracker/{claimId}`) | ✓ (all claims + status update) | ✓ (own provider claims) | ✓ (own policy claims) |
| My Claims (`my-claims`) | — | ✓ (claims raised by provider) | ✓ (claims on own policy) |
| Create Claim (`create-claim`) | ✓ | ✓ | ✓ (own policy only) |
| Query Claim (`query-claim`) | — | ✓ | — |
| Certificate Search (`certificate-search`) | — | ✓ | — |
| Contact Us (`contact-us`) | — | ✓ | ✓ |

### Demo credentials (also available as one-click sign-in on the Login screen)

| Role | Email | Password | Scope |
| --- | --- | --- | --- |
| Insurance Company | `claims.admin@insurance.com` | `Company@123` | All claims, status updates |
| Service Provider | `provider@service.com` | `Provider@123` | `PRV1001` — Apollo Care Hospital |
| Service Provider | `diagnostics@service.com` | `Provider@123` | `PRV1002` — MedScan Diagnostics |
| Policy Holder | `rahul.sharma@gmail.com` | `Holder@123` | `POL2024001` — Medical, Opto |
| Policy Holder | `priya.nair@gmail.com` | `Holder@123` | `POL2024002` — Medical, Dental, Opto |
| Policy Holder | `kiran.reddy@holders.com` | `Holder@123` | `POL2024003` — Medical |

A **Reset Data** button on the Login screen restores the original mock claims after local testing.

---

## 2. Confirmation Before Claim Submission

Clicking **Submit Claim** never writes a claim immediately:

1. All field, item, cross-field and coverage validations run.
2. On success, a **Confirm Claim Submission** dialog opens showing policy, holder, claim type, incident/claim dates, provider, item count and total billed amount.
3. The user must tick the declaration checkbox to enable **Confirm & Submit**.
4. **Edit Claim** closes the dialog without saving.
5. **Confirm & Submit** creates the claim with status `Submitted`, generates a `CLMxxxx` reference, writes the first status-history entry, clears the form, and offers **Track Claim** / **Create Another**.

---

## 3. Service Provider & Policy Holder Claim Tracking

**My Claims** lists only claims belonging to the logged-in user:

- Service Provider: claims where `providerId == logged-in provider ID`.
- Policy Holder: claims where `policyNumber == logged-in policy number`.

Search (claim ID, holder, policy, provider, claim type, status), status filter, and refresh are available. Selecting any row expands an inline **Claim Details & Status Tracker** panel with:

- Complete claim header, policy holder, provider and financial information.
- All claim line items and billed amounts.
- Current status with description and a timestamped **Status Tracking Timeline** (status, date/time, actor, remarks).
- **Open Full Tracker** for the dedicated full-screen tracker route.

For the insurance company role, the tracker also exposes a status-update form so reviewers can move a claim through `Submitted → Under Review → Document Verification → Approved → Settled` (or `On Hold`, `Rejected`, `Cancelled`), appending to the history immediately.

---

## 4. Claim Creation Validations

Live validation on change, full validation on submit, error states on controls, and a consolidated summary of missing/invalid fields.

### Header & policy validations
- Policy number required, 6–20 alphanumeric characters (hyphen allowed), must exist in the policy master and be `Active`.
- Incident date must be within policy validity; claim date must not be in the future and must be on/after the incident date.
- First/last name (2–60 letters, spaces, `-`, `'`), gender and date of birth are cross-checked with the policy holder master; age must be 18–120 at incident date.
- Policy holder role cannot edit policy or holder details; claim type options are restricted to the policy's covered benefits (`Medical`, `Opto`, `Dental`).

### Provider validations
- Provider ID must be registered in the provider directory; name, type, contact number (10-digit mobile or STD landline) and email are cross-checked with the directory.
- Picking a policy or provider from suggestions auto-fills validated master data.

### Line-item validations
- Minimum 1, maximum 20 items.
- Service/treatment: 3–100 characters starting with a letter.
- Service date: valid, not in the future, between incident date and claim date and within policy validity.
- ICD code: ICD-10 format (`K219`, `K21.9`, etc.).
- Benefit type: must be compatible with claim type (`Medical` → Inpatient/Outpatient/Pharmacy; `Opto` → Outpatient/Pharmacy; `Dental` → Dental).
- Unit: whole number 1–99; billed amount: > 0, max 2 decimals, ≤ ₹5,00,000 per item.
- Duplicate detection on (service + service date + ICD code).
- Aggregate: total claim must not exceed remaining policy sum insured (excluding rejected/cancelled claims).

---

## 5. Mock Data

`webapp/model/ClaimStore.js` holds the single source of truth (persisted in `localStorage` under `claimsManagementMockData_v2`):

- **6 users** across 3 roles.
- **5 policies** with coverage types and sum insured (`POL2024001`–`POL2024005`, including one expired policy for validation testing).
- **4 registered providers** (`PRV1001`–`PRV1004`).
- **15 seeded claims** (`CLM1001`–`CLM1015`) covering all lifecycle states with complete item lists and multi-step status history.
- **Status lifecycle metadata** (`Submitted`, `Under Review`, `Document Verification`, `On Hold`, `Approved`, `Settled`, `Rejected`, `Cancelled`) with UI state, icon and description.

---

## 6. Additional Specifications for a Real-Time Claims Creation Application

The mock data layer is intentionally isolated behind `ClaimStore.js` so it can be replaced by real services without changing the views. For production real-time operation, add the following:

1. **Backend API & contract**
   - `GET /policies/{policyNumber}` — policy master, coverage, sub-limits, sum insured and remaining balance.
   - `GET /providers/{providerId}` — registered provider directory and empanelment status.
   - `POST /claims` — create claim with `Idempotency-Key` header; returns `201` + claim ID + initial workflow state.
   - `GET /claims?scope=provider|policy&id=...` — role-scoped claim list with pagination, sorting and filters.
   - `GET /claims/{claimId}` and `GET /claims/{claimId}/history` — full claim and immutable audit timeline.
   - `PATCH /claims/{claimId}/status` — workflow transition with remarks, actor and reason code.
   - OpenAPI 3.1 specification, versioned endpoints, correlation IDs and standard error envelopes.

2. **Authentication & authorization**
   - Replace mock credentials with OAuth 2.0 / OIDC + SSO; short-lived tokens, refresh rotation and MFA for adjudicators.
   - Server-side RBAC and row-level security (provider ID / policy holder ID claims in token); never rely only on UI hiding.
   - Explicit consent and audit logging for access to PHI/medical records.

3. **Workflow engine & state machine**
   - Server-enforced allowed transitions (e.g. `Approved` cannot revert to `Submitted`), SLA timers per state, escalation rules, and assignment/queue routing.
   - Configurable rules for sub-limits, co-pay, deductibles, waiting periods, pre-existing condition exclusions and network/hospital empanelment.

4. **Real-time updates**
   - WebSocket / Server-Sent Events or push notifications so a provider or policy holder sees status changes immediately without refreshing.
   - Optimistic locking (`ETag` / version number) when multiple reviewers act on the same claim.

5. **Documents & attachments**
   - Secure upload of bills, prescriptions, discharge summaries and diagnostic reports (PDF/JPEG, virus scan, size/type checks, object-store retention).
   - OCR / document verification integration and mandatory document checklists per benefit type.

6. **Data integrity & fraud controls**
   - Idempotency and duplicate-claim detection (provider + policy + incident date + ICD + amount hash).
   - Amount sanity checks, provider empanelment checks, policy validity checks at service date, and anomaly scoring before submission.

7. **Payments & reconciliation**
   - Settlement instructions, approved vs billed amount split (co-pay/deductible/exclusion), payment gateway/NEFT integration, and settlement reconciliation records.

8. **Notifications & communications**
   - Email/SMS templates for submission acknowledgement, document requests, approval, rejection and settlement; preference management and delivery logs.

9. **Audit, compliance & observability**
   - Immutable append-only audit log of every create/view/status event with actor, timestamp, IP and correlation ID.
   - Data retention/anonymization policy, encryption at rest and in transit, structured logging, metrics and alerting.

10. **Non-functional requirements**
    - P95 latency targets, availability SLA, rate limiting, input/output validation on the server as well as client, accessibility (WCAG 2.1 AA), responsive/mobile layout, localization and currency/date formatting by locale.

---

## 7. Running Locally

```bash
npm install
npm start
# open http://localhost:8080
```

The static Node server serves `webapp/` at `/` and OpenUI5 libraries installed from npm at `/resources`. In an SAP Fiori / ABAP / Neo deployment, copy `webapp/` and point `/resources` to the SAPUI5 service as configured in `neo-app.json`.

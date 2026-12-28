# WARD Firestore Security Specification

## Roles & Principals
- **Public visitor**: Unauthenticated browser visitor. Can read public catalog data (`campaigns`, `calendarEvents`), run read-only `test/connection` check, and submit a validated `newsletterSubscribers` sign-up document.
- **Authenticated user (`request.auth != null`)**: Signed in via Google OAuth (`signInWithPopup`). Can read/write strictly their own `/users/{uid}` document and private subcollections (`saved`, `progress`, `claims`), and submit `reports` attributed to their own `uid`.
- **Admin (`isAdmin()`)**: Verified email `daviesdemilade34@gmail.com` with `request.auth.token.email_verified == true`, OR UID present in `/admins/{uid}`. Full CRUD on `campaigns`, `calendarEvents`, `admins`, moderation updates on `reports`, and read/delete access to `newsletterSubscribers`.

## Core Invariants
1. Default-deny catch-all closes all unlisted paths.
2. No unauthenticated writes except strictly validated `newsletterSubscribers` document creation (email format + size <= 160 + `subscribedAt == request.time`).
3. No unverified email-claim admin bypass: `request.auth.token.email_verified == true` is mandatory.
4. Ownership integrity: `reports.reporterUid == request.auth.uid` on create and immutable on update; `/users/{uid}` paths restricted to `request.auth.uid == uid` or admin.
5. Schema enforcement: `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update, strict primitive types, enum membership, and string length caps.
6. Immutable audit records: `users/{uid}/claims/{claimId}` cannot be updated or deleted by regular users.
7. PII isolation: user emails and newsletter subscriber lists are never publicly readable or listable.

## Dirty Dozen Test Payloads (Expected: DENY)
1. Unauthenticated write to `/campaigns/new-drop`.
2. Non-admin authenticated user mutating `/campaigns/ward-season-01`.
3. Admin-email token with `email_verified: false` writing to `/campaigns/ward-season-01`.
4. User A reading `/users/userB/saved/ward-season-01`.
5. User A creating `/reports/r1` with `reporterUid: "userB"`.
6. User A creating `/reports/r1` with `status: "resolved"`.
7. User A updating `/reports/r1` to resolve their own report.
8. Non-admin listing `/newsletterSubscribers`.
9. Oversized payload (`details.size() > 2000`) on `/reports/r1`.
10. Invalid email string (`"not-an-email"`) on `/newsletterSubscribers/sub1`.
11. User trying to inject `role: "admin"` on `/users/{uid}`.
12. User trying to delete an immutable claim receipt in `/users/{uid}/claims/{claimId}`.

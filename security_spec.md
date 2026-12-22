# Rogha (روغه) Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: No document in Firestore is readable or writable unless explicitly matched and permitted.
2. **Verified Organizer RBAC**: Only verified admins (`request.auth.token.email_verified == true` and either matching the bootstrapped owner email `qazithekingston@gmail.com` or existing in `/admins/{uid}`) may create, update, or delete events, gallery photos, site settings, or admin entries, or read/manage attendee registrations.
3. **Strict PII Isolation**: `/registrations/{registrationId}` stores attendee `fullName`, `email`, `phone`, and `paymentReference`. Public users can only `create` a valid registration for a published upcoming event; `get`, `list`, `update`, and `delete` are strictly restricted to `isAdmin()`.
4. **Public Registration Integrity**: A guest registration must reference an existing `published == true` and `status == 'upcoming'` event in `/events/{eventSlug}`, must start with `paymentStatus == 'pending'` (for paid events) or `'free'` (for free events), must have `adminNote == ''`, must match server `request.time` for `createdAt` and `updatedAt`, and must reject shadow fields.
5. **Query-Level Enforcement**: `allow list` on `/events` and `/gallery` enforces `resource.data.published == true || isAdmin()`, preventing unauthenticated scraping of unpublished drafts.
6. **Immutable Metadata**: `createdAt` and `createdBy` cannot be altered after creation. All document IDs are validated by `isValidId()`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unverified Admin Email Spoof**: Signed-in user with `email: "qazithekingston@gmail.com"` and `email_verified: false` tries to create `/events/spoof-event`.
2. **Self-Assigned Admin**: Normal signed-in user tries to write `/admins/{theirUid}` with their own email.
3. **PII Scraping (`list`)**: Unauthenticated or non-admin signed-in user runs `list` on `/registrations`.
4. **PII Direct Read (`get`)**: Non-admin user tries to `get` `/registrations/reg-123`.
5. **Payment Status Escalation**: Guest creates `/registrations/reg-hack` with `paymentStatus: "verified"`.
6. **Shadow Field Injection**: Guest creates `/registrations/reg-shadow` including extra key `isAdmin: true` or `discountApplied: true`.
7. **Orphan Registration**: Guest creates `/registrations/reg-orphan` pointing to non-existent `eventSlug: "does-not-exist"`.
8. **Registration to Past/Unpublished Event**: Guest creates `/registrations/reg-closed` for an event with `status: "past"` or `published: false`.
9. **Client Timestamp Forgery**: Guest creates registration with `createdAt` set to a past client date instead of `request.time`.
10. **Draft Event Scraping**: Unauthenticated user tries to `get` or `list` `/events` where `published == false`.
11. **Resource Poisoning via Oversized ID / String**: Attacker attempts to create `/registrations/` with a 200-char ID or 10,000-char `whyAttend` string.
12. **Free-Event Payment Fraud / Seat Overbooking**: Guest submits paid-event registration with `paymentStatus: "free"` or `seatsRequested: 99`.

## 3. Verification Matrix
All 12 payloads are blocked by `DRAFT_firestore.rules` via `isAdmin()` (requiring `email_verified == true`), `isValidId()`, `isValidRegistration()`, `isValidEvent()`, `exists()` / `get()` relational parent checks on `eventSlug`, exact `keys().hasAll(...) && keys().hasOnly(...)` guards, `request.time` timestamp checks, and `resource.data.published == true` list filters.

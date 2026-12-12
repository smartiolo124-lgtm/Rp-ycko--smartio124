# Security Specification — Uber Drive Onboarding Portal (Firestore)

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: `/driverApplications/{uid}` contains PII (`firstName`, `lastName`, `email`, `phone`, `vehiclePlate`). Only the authenticated, email-verified owner (`request.auth.uid == uid`) or a verified admin may read or write the application. No blanket `list` is permitted for non-admins.
2. **Master Gate & Atomicity**: A document in `/driverApplications/{uid}/documents/{docKey}` can only be created if the parent `/driverApplications/{uid}` exists or is created atomically in the same batch (`existsAfter`) and belongs to `request.auth.uid`. Reads and updates verify the parent document via `get()`.
3. **Strict Schema & Zero Shadow Fields**: Both `DriverApplication` and `DriverDocument` enforce `hasAll` + `hasOnly`, strict type checks, regex patterns, and `.size()` upper bounds on every string.
4. **Immutable Identity & Server Timestamps**: `uid`, `applicationNumber`, `docKey`, and `createdAt` are immutable after creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
5. **Terminal State Lock**: Once `DriverApplication.status == 'approved'`, non-admin updates to the application are blocked.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Anonymous client calls `get(/driverApplications/user_1)`.
2. **Cross-User PII Leak**: Authenticated `user_2` calls `get(/driverApplications/user_1)`.
3. **Unscoped Collection Scrape**: Authenticated `user_2` calls `list(/driverApplications)`.
4. **Identity Spoofing on Create**: Authenticated `user_1` creates `/driverApplications/user_1` with `{ uid: "user_2", ... }`.
5. **Shadow Field Injection**: Authenticated `user_1` creates `/driverApplications/user_1` with extra field `isAdmin: true`.
6. **State Shortcutting on Create**: Authenticated `user_1` creates `/driverApplications/user_1` directly with `status: "approved"`.
7. **Client Timestamp Forgery**: Authenticated `user_1` creates `/driverApplications/user_1` with client-forged `createdAt` instead of `request.time`.
8. **Path ID Poisoning**: Authenticated `user_1` writes `/driverApplications/user_1/documents/invalid$doc$id` or >128 char doc ID.
9. **Orphaned Document Write**: Authenticated `user_1` creates `/driverApplications/user_1/documents/profile_photo` without creating parent `/driverApplications/user_1`.
10. **Value Poisoning on Update**: Authenticated `user_1` updates `vehiclePlate` with a 500-char string or non-string type.
11. **Terminal State Tampering**: Authenticated `user_1` updates `/driverApplications/user_1` after `status == "approved"`.
12. **Unverified Admin Email Spoof**: User with admin email string but `email_verified: false` attempts to read another user's application.

# TaskFlow Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and `/users/{userId}/tasks/{taskId}` can only be read or written by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. **PII Isolation**: User email addresses and display names live exclusively inside `/users/{userId}` with owner-only `get`, `create`, and `update` (no `list`, no public read).
3. **Immutability**: `uid`, `ownerId`, and `createdAt` can never change after creation.
4. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`.
5. **Bounded Schema**: No shadow/ghost keys allowed on create or update; every string field enforces strict `.size()` boundaries matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Task Read** (`GET /users/alice/tasks/t1` with `auth: null`) -> `PERMISSION_DENIED`.
2. **Cross-User Task Read** (`GET /users/alice/tasks/t1` with `auth: bob`) -> `PERMISSION_DENIED`.
3. **Cross-User Task Create** (`CREATE /users/alice/tasks/t2` with `auth: bob, ownerId: "bob"`) -> `PERMISSION_DENIED`.
4. **Owner Spoofing** (`CREATE /users/bob/tasks/t2` with `auth: bob, ownerId: "alice"`) -> `PERMISSION_DENIED`.
5. **Shadow Ghost Field** (`CREATE /users/bob/tasks/t2` adding `isAdmin: true`) -> `PERMISSION_DENIED`.
6. **Unverified Email Write** (`CREATE /users/bob/tasks/t2` with `email_verified: false`) -> `PERMISSION_DENIED`.
7. **Invalid Priority Enum** (`CREATE /users/bob/tasks/t2` with `priority: "urgent"`) -> `PERMISSION_DENIED`.
8. **Oversized Title Poisoning** (`CREATE /users/bob/tasks/t2` with `title: "a".repeat(200)`) -> `PERMISSION_DENIED`.
9. **Malformed Due Date** (`CREATE /users/bob/tasks/t2` with `dueDate: "next-week"`) -> `PERMISSION_DENIED`.
10. **Path ID Poisoning** (`CREATE /users/bob/tasks/bad$id!...`) -> `PERMISSION_DENIED`.
11. **Backdated Timestamp** (`CREATE /users/bob/tasks/t2` with `createdAt: 2020-01-01`) -> `PERMISSION_DENIED`.
12. **PII List Scraping** (`LIST /users` with `auth: bob`) -> `PERMISSION_DENIED`.

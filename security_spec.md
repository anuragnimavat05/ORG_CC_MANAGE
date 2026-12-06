# Security Specification — Esports Command Center (Phase 0 TDD)

## 1. Data Invariants
1. **Authentication & Verification Gate**: Every read or write across `/scripts/{scriptId}`, `/videos/{videoId}`, and `/calendarPosts/{postId}` requires an authenticated user (`request.auth != null`), and all write operations require a verified email (`request.auth.token.email_verified == true`).
2. **Strict Ownership Isolation**: Every document stores an immutable `ownerId` matching `request.auth.uid`. Users can only read (`get` and `list`), create, update, or delete their own documents (`resource.data.ownerId == request.auth.uid`).
3. **Path Variable Hardening**: Every single-document operation (`get`, `create`, `update`, `delete`) validates `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
4. **Anti-Update-Gap & Strict Key Allowlisting**: Every `create` and `update` invokes the entity blueprint validator (`isValidScript`, `isValidVideoAsset`, `isValidCalendarPost`) and enforces `hasAll` + `hasOnly` on `create` and action-scoped `affectedKeys().hasOnly(...)` on `update`.
5. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time` on `create`; `createdAt` and `ownerId` are immutable on `update`, while `updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Create**: Creating `/scripts/scr_1` with `ownerId: "victim_uid"` while authenticated as `"attacker_uid"`. -> `PERMISSION_DENIED`
2. **Unverified Email Write**: Creating `/scripts/scr_1` when `request.auth.token.email_verified == false`. -> `PERMISSION_DENIED`
3. **Shadow Field Injection on Create**: Creating `/scripts/scr_1` with an extra key `"isAdmin": true`. -> `PERMISSION_DENIED`
4. **Shadow Field Injection on Update**: Updating `/scripts/scr_1` with `"isVerified": true`. -> `PERMISSION_DENIED`
5. **Immutable Owner Mutation**: Updating `/videos/vid_1` to change `ownerId` from `"user_1"` to `"user_2"`. -> `PERMISSION_DENIED`
6. **Immutable Timestamp Mutation**: Updating `/videos/vid_1` with a modified `createdAt` timestamp. -> `PERMISSION_DENIED`
7. **Forged Client Timestamp**: Creating `/calendarPosts/post_1` with a past/future `createdAt` instead of `request.time`. -> `PERMISSION_DENIED`
8. **Path ID Poisoning**: Creating `/scripts/invalid$id!with@spaces` that fails `^[a-zA-Z0-9_\-]+$`. -> `PERMISSION_DENIED`
9. **Denial of Wallet (Oversized String)**: Updating `/scripts/scr_1` with a 50,000-character `voiceover` string (exceeding `maxLength: 4000`). -> `PERMISSION_DENIED`
10. **Enum Violation**: Creating `/scripts/scr_1` with `durationSeconds: 120` (outside `[15, 30, 45, 60]`) or `gameCategory: "Arcade"`. -> `PERMISSION_DENIED`
11. **Unauthorized Cross-Tenant List Scraping**: Listing `/scripts` without filtering by `ownerId == request.auth.uid`. -> `PERMISSION_DENIED`
12. **Value Poisoning on Update**: Updating `/calendarPosts/post_1` with `scheduledDate: "not-a-date"` (violating regex `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`). -> `PERMISSION_DENIED`

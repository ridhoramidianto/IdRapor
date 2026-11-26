# Security Specification — E-Rapor Merdeka Firestore Rules

## 1. Data Invariants
1. **Strict Workspace Ownership & Active Subscription/Access Gate**: Every workspace (`/workspaces/{userId}`) and its subcollections (`students`, `subjects`, `extracurriculars`, `assessments`) belong exclusively to `userId == request.auth.uid` with a verified email (`request.auth.token.email_verified == true`), AND the caller must be either the bootstrapped administrator (`juin.mobilelegend@gmail.com`) or an active, non-expired user in `/managedUsers/{emailKey}` (`status == 'active' && (!hasExpiry || expiresAt > request.time)`).
2. **Admin-Only User Management (`/managedUsers/{accessId}`)**: Only verified admins (`isBootstrappedAdmin()` or active non-expired `role == 'admin'` in `managedUsers`) can create, update, delete, or list `/managedUsers` records. Non-admin users can only `get` their own `/managedUsers/{accessId}` record where `email == request.auth.token.email.lower()`, and can never write or self-promote their role or `expiresAt`.
3. **PII Isolation**: User profiles (`/users/{userId}`), `/managedUsers/{accessId}`, and student/parent records (`/workspaces/{userId}/students/{studentId}`) contain PII and are strictly isolated to `isOwner(userId)` or `isAdmin()`.
4. **Subcollection Parent Integrity**: Every child document in `students`, `subjects`, `extracurriculars`, and `assessments` MUST have `ownerId == request.auth.uid` and verify parent workspace ownership via `getAfter(/databases/$(database)/documents/workspaces/$(userId)).data.ownerId == request.auth.uid`.
5. **Immutable Ownership & Creation Timestamps**: `ownerId`, `uid`, `accessId`, `email`, `studentId`, `createdByUid`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` MUST equal `request.time`.
6. **Bounded Types & No Ghost Fields**: Every entity validates exact required and allowed keys (`hasAll` + `hasOnly`), string length limits, bounded arrays (`units.size() <= 30`, `extras.size() <= 20`), and enum constraints.
7. **Single Active Session Lock (`/activeSessions/{accessId}`)**: Only one active device `sessionId` can hold a lease (`active == true && expiresAt > request.time`) per user email. A second device authenticating with the same email cannot overwrite or delete an active non-expired session belonging to another `sessionId`. Only admins can forcibly delete/reset a stuck session.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unverified Email Spoof**: Authenticated user with `email_verified: false` attempts to read `/managedUsers/{accessId}` or write `/workspaces/{uid}`. -> `PERMISSION_DENIED`.
2. **Expired Guru Workspace Write**: Guru whose `/managedUsers/{emailKey}.expiresAt <= request.time` attempts to read/write `/workspaces/{uid}` or `/workspaces/{uid}/students/stu-1`. -> `PERMISSION_DENIED`.
3. **Suspended Guru Workspace Write**: Guru whose `/managedUsers/{emailKey}.status == 'suspended'` attempts to write `/workspaces/{uid}`. -> `PERMISSION_DENIED`.
4. **Guru Self-Promotion / Expiry Extension**: Guru attempts to create or update their own `/managedUsers/{emailKey}` record to `role: 'admin'` or extend `expiresAt`. -> `PERMISSION_DENIED`.
5. **Cross-Tenant Read & User Directory Enumeration**: Non-admin user B attempts `get` on `/workspaces/{userA}/students/stu-1` or `list` on `/managedUsers` / `/users` / `/activeSessions`. -> `PERMISSION_DENIED`.
6. **Identity Spoofing on Create**: User A attempts to create `/workspaces/{userA}/students/stu-9` with `ownerId: userB` or `/activeSessions/{otherEmailKey}`. -> `PERMISSION_DENIED`.
7. **Shadow / Ghost Field Injection**: User creates student, managedUser, or activeSession payload with extra undeclared field (e.g., `superAdmin: true`). -> `PERMISSION_DENIED`.
8. **ID Poisoning (1KB+ or Invalid Path ID)**: Caller attempts to write `/managedUsers/bad$id` or `/workspaces/{userA}/students/{150_char_id}`. -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Caller sends `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`. -> `PERMISSION_DENIED`.
10. **Immutable Field Tampering on Update**: Admin/User attempts to mutate `createdAt`, `createdByUid`, `email`, `accessId`, or `ownerId`. -> `PERMISSION_DENIED`.
11. **Enum Poisoning**: Caller sets `role: "superadmin"` or `status: "deleted"` or `jenisKelamin: "X"`. -> `PERMISSION_DENIED`.
12. **Orphaned Subcollection Write**: User attempts to create `/workspaces/{userA}/students/stu-1` when parent `/workspaces/{userA}` does not exist. -> `PERMISSION_DENIED`.
13. **Session Hijack / Overwrite from Second Device**: Device B signs in with same verified email and attempts to overwrite or delete Device A's active non-expired `/activeSessions/{accessId}` lock with a different `sessionId`. -> `PERMISSION_DENIED`.

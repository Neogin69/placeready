# PlaceReady Security Specification

## 1. Data Invariants
- A user profile at `/users/{userId}` can only be read, created, updated, or deleted by the authenticated user where `request.auth.uid == userId`.
- A user profile cannot contain unexpected shadow fields or privilege escalation fields (`isAdmin`, `role`).
- A prediction at `/users/{userId}/predictions/{predictionId}` requires the parent user profile to exist (or matching `userId == request.auth.uid`), strictly enforces `probability` within `[5, 95]`, and can only be read/written/deleted by the owning user.
- Company records at `/companies/{companyId}` are readable by signed-in users only and writable (`create`, `update`, `delete`) exclusively by admins verified via `exists(/databases/$(database)/documents/admins/$(request.auth.uid))`.
- `/admins/{uid}` documents are never writable by any client SDK call; only a user checking their own admin status may `get` `/admins/$(request.auth.uid)`.

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/companies/sample-a`
2. Authenticated non-owner read of `/users/otherUserId`
3. Authenticated user attempting to create `/users/myUid` with shadow field `isAdmin: true`
4. Authenticated user attempting to create `/users/myUid` with mismatched `uid: "otherUid"`
5. Authenticated user attempting to list `/users` collection
6. Authenticated user attempting to create `/users/myUid/predictions/p1` with `probability: 100` (out of `[5, 95]` range)
7. Authenticated user attempting to create `/users/myUid/predictions/p2` with `userId: "otherUid"`
8. Authenticated non-owner attempting to list `/users/otherUid/predictions`
9. Authenticated non-admin attempting to create `/companies/hack`
10. Authenticated non-admin attempting to update `/companies/sample-a`
11. Authenticated user attempting to write `/admins/myUid` to self-promote
12. Authenticated admin attempting to inject a 1.5KB document ID or missing required field into `/companies/{oversizedId}`

## 3. Rules Coverage
Every collection listed in `firebase-blueprint.json` has an explicit match block in `firestore.rules`, preceded by a default-deny catch-all.

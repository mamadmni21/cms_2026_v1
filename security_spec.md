# Security Specification — WMS Part Requester System (PT Sepuh Trismatek Nusa)

## Data Invariants
1. Every document ID path parameter matches `^[a-zA-Z0-9_-]+$` and length 1..128.
2. Every `parts` document stays compact (no base64 images) and uses `orgId == 'pt-stn'` so list queries enforce scope server-side.
3. Uploaded part photos live in `/partAssets/{partId}` with `dataUrl.size() <= 250000` and allowlisted image MIME types.
4. `requests` contain requester PII (`requesterEmail`) and are strictly readable only by `requesterUid == request.auth.uid` or `isAdmin()`.
5. Line items (`/requests/{requestId}/items/{itemId}`) and attachments (`/requests/{requestId}/files/{fileId}`) inherit access from the parent `/requests/{requestId}` document via `get()`.
6. Non-admin users may only decrement `parts.currentStock` during checkout (`newStock < oldStock && newStock >= 0`); only admins may increment stock or alter SKU metadata.
7. Terminal request statuses (`Issued`, `Rejected`) cannot be modified by non-admins.
8. All `createdAt`, `updatedAt`, `uploadedAt`, and `seededAt` timestamps must equal `request.time`.
9. User profiles (`/users/{userId}/profile/info`) contain no `role`/`isAdmin` fields and are strictly owner-or-admin accessible.
10. Bootstrapped admin email checks always require `request.auth.token.email_verified == true`.

## The Dirty Dozen Attack Payloads
1. **Identity Spoofing on Request Create**: Signed-in user submits `requesterUid: "victim-uid"` instead of their own `request.auth.uid`. -> Expected: `PERMISSION_DENIED`.
2. **Shadow Field Injection on Part Create**: Admin sends `isVerified: true` inside `/parts/P001`. -> Expected: `PERMISSION_DENIED`.
3. **Oversized Document ID Poisoning**: Attacker creates `/parts/${"A".repeat(200)}`. -> Expected: `PERMISSION_DENIED`.
4. **Unverified Admin Email Spoof**: Token has `email: "mamad.ismanto@gmail.com"` with `email_verified: false`. -> Expected: `PERMISSION_DENIED`.
5. **Non-Admin Stock Inflation**: Regular user updates `currentStock` from `10` to `999`. -> Expected: `PERMISSION_DENIED`.
6. **Negative Stock Deduction**: Requester updates `currentStock` from `5` to `-3`. -> Expected: `PERMISSION_DENIED`.
7. **Cross-User Request Read**: User B executes `get(/requests/REQ-OF-USER-A)`. -> Expected: `PERMISSION_DENIED`.
8. **Client-Trusted Timestamp Forge**: User creates `/requests/REQ-001` with `createdAt` set to year 2020 instead of `request.time`. -> Expected: `PERMISSION_DENIED`.
9. **Terminal State Bypass**: Non-admin updates a request whose status is `Issued` back to `Pending`. -> Expected: `PERMISSION_DENIED`.
10. **Orphaned Line Item Create**: User creates `/requests/NON_EXISTENT/items/I1` where parent request does not exist. -> Expected: `PERMISSION_DENIED`.
11. **Oversized Image Blob Attack**: Attacker uploads `/partAssets/P1` with `dataUrl` > 250000 chars or `mimeType: "text/html"`. -> Expected: `PERMISSION_DENIED`.
12. **Blanket List Scraping**: User B runs unbounded `list` on `/requests` without `where('requesterUid', '==', uid)`. -> Expected: `PERMISSION_DENIED`.

# Security Specification — OCEANOUS (SSC CHSL Tier-1 Platform)

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`questionProgress`, `mockAttempts`, `studySessions`, `tutorChats`, `revisionItems`) belongs strictly to the verified authenticated user (`request.auth.uid == userId` and `request.auth.token.email_verified == true`).
2. All user subcollection documents and `/leaderboard/{userId}` writes require their parent `/users/{userId}` profile document to exist (`exists(/databases/$(database)/documents/users/$(userId))`) before creation or update (Master Gate).
3. All document ID path variables (`userId`, `questionId`, `attemptId`, `sessionId`, `chatId`, `itemId`, `adminId`) must match `^[a-zA-Z0-9_\-]+$` with length <= 128.
4. `UserProfile` documents cannot be listed (`allow list: if false`) and cannot be deleted directly; `createdAt` and `userId` are immutable once created.
5. `MockAttempt` documents are immutable scorecards (`allow update: if false`), preventing score tampering after test submission.
6. Public leaderboard documents (`/leaderboard/{userId}`) contain zero PII (no email/phone) and are listable only by verified signed-in users (`isVerifiedUser() && existing().xp >= 0`).
7. Admin-curated `/questions/{questionId}` and `/current_affairs/{itemId}` allow public reads only when `published == true`, and restrict writes strictly to verified admins (`isAdmin()`).
8. All timestamps (`createdAt`, `updatedAt`) are strictly verified against `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Profile**: Create `/users/victimUid` as `attackerUid` with `userId: "attackerUid"`. -> `PERMISSION_DENIED`.
2. **Unverified Email Bypass**: Create `/users/attackerUid` with `request.auth.token.email_verified == false`. -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on Profile**: Create `/users/uid` with extra field `isAdmin: true`. -> `PERMISSION_DENIED`.
4. **Client Timestamp Forgery**: Create `/users/uid` with `createdAt: "2020-01-01T00:00:00Z"` instead of server timestamp. -> `PERMISSION_DENIED`.
5. **Cross-User Subcollection Read**: Read `/users/victimUid/questionProgress/q1` as `attackerUid`. -> `PERMISSION_DENIED`.
6. **Subcollection List Scraping**: List `/users` collection as `attackerUid`. -> `PERMISSION_DENIED`.
7. **Orphaned Subcollection Write**: Create `/users/uid/studySessions/s1` when `/users/uid` parent does not exist. -> `PERMISSION_DENIED`.
8. **Path Variable Poisoning**: Write `/users/uid/questionProgress/invalid..path..1500chars` -> `PERMISSION_DENIED`.
9. **Immutable Scorecard Tampering**: Update `/users/uid/mockAttempts/a1` to raise `score: 200`. -> `PERMISSION_DENIED`.
10. **Non-Admin Content Tampering**: Create `/questions/q_custom_1` as a standard non-admin user. -> `PERMISSION_DENIED`.
11. **Value Poisoning (Oversized String)**: Create `/users/uid/tutorChats/c1` with `question` length > 1000 chars. -> `PERMISSION_DENIED`.
12. **Out-of-Range Numeric Injection**: Create `/leaderboard/uid` with `xp: 999999999` or negative `xp: -5`. -> `PERMISSION_DENIED`.

// Security Rules Verification Spec for Dirty Dozen Adversarial Payloads
// Verified against DRAFT_firestore.rules and firestore.rules

export const dirtyDozenCases = [
  { id: 1, name: 'Identity Spoofing on Profile', path: '/users/victimUid', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified Email Bypass', path: '/users/attackerUid', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Shadow Field Injection on Profile', path: '/users/uid', extraField: 'isAdmin', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Client Timestamp Forgery', path: '/users/uid', forgedTimestamp: true, expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Cross-User Subcollection Read', path: '/users/victimUid/questionProgress/q1', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Subcollection List Scraping', path: '/users', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Orphaned Subcollection Write', path: '/users/uid/studySessions/s1', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Path Variable Poisoning', path: '/users/uid/questionProgress/invalid..path', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Immutable Scorecard Tampering', path: '/users/uid/mockAttempts/a1', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Non-Admin Content Tampering', path: '/questions/q_custom_1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Value Poisoning (Oversized String)', path: '/users/uid/tutorChats/c1', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Out-of-Range Numeric Injection', path: '/leaderboard/uid', xp: 999999999, expected: 'PERMISSION_DENIED' },
];

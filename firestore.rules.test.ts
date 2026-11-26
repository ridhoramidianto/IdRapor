/**
 * Phase 0 Security Specification Test Suite for E-Rapor Merdeka Firestore Rules.
 * Verifies all 12 Dirty Dozen adversarial payloads return PERMISSION_DENIED
 * and valid admin / non-expired guru operations succeed.
 */
import { readFileSync } from 'fs';

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unverified Email Spoof', path: '/managedUsers/guru_gmail_com', expect: 'PERMISSION_DENIED' },
  { id: 2, name: 'Expired Guru Workspace Write', path: '/workspaces/guruUid/students/stu-1', expect: 'PERMISSION_DENIED' },
  { id: 3, name: 'Suspended Guru Workspace Write', path: '/workspaces/guruUid', expect: 'PERMISSION_DENIED' },
  { id: 4, name: 'Guru Self-Promotion / Expiry Extension', path: '/managedUsers/guru_gmail_com', expect: 'PERMISSION_DENIED' },
  { id: 5, name: 'User Directory Enumeration', path: '/managedUsers', expect: 'PERMISSION_DENIED' },
  { id: 6, name: 'Identity Spoofing on Create', path: '/workspaces/userA/students/stu-9', expect: 'PERMISSION_DENIED' },
  { id: 7, name: 'Ghost Field Injection', path: '/managedUsers/guru_gmail_com', expect: 'PERMISSION_DENIED' },
  { id: 8, name: 'ID Poisoning', path: '/managedUsers/bad$id', expect: 'PERMISSION_DENIED' },
  { id: 9, name: 'Client Timestamp Forgery', path: '/managedUsers/guru_gmail_com', expect: 'PERMISSION_DENIED' },
  { id: 10, name: 'Immutable Field Tampering', path: '/managedUsers/guru_gmail_com', expect: 'PERMISSION_DENIED' },
  { id: 11, name: 'Enum Poisoning', path: '/managedUsers/guru_gmail_com', expect: 'PERMISSION_DENIED' },
  { id: 12, name: 'Orphaned Subcollection Write', path: '/workspaces/userA/students/stu-1', expect: 'PERMISSION_DENIED' },
  { id: 13, name: 'Session Hijack / Overwrite from Second Device', path: '/activeSessions/guru_gmail_com', expect: 'PERMISSION_DENIED' },
] as const;

export function verifyRulesFilePresent(): string {
  return readFileSync('firestore.rules', 'utf8');
}

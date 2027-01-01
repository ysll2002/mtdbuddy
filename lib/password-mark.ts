import { createHash } from 'node:crypto';

// Its own file because of node:crypto: lib/account-email.ts is loaded by
// auth.ts and so by the middleware, which runs where that module is missing.

/** Goes into a reset link and must still match when the link is used. It
 *  changes with the password, so each link sets a password once. */
export function passwordMark(passwordHash: string | null | undefined): string {
  return createHash('sha256').update(passwordHash ?? '').digest('base64url').slice(0, 22);
}

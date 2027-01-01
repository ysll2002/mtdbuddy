// National Insurance numbers: two letters, six numbers and a final letter A to
// D. No server-only imports: the forms and the API use the same check.
//
// The letters follow HMRC's own rule: D, F, I, Q, U and V are never used, O is
// never the second letter, and BG, GB, KN, NK, NT, TN and ZZ are never issued.
// Until 1 January 2027 any nine characters were accepted ("123456789" was saved
// with a green tick), and the mistake only surfaced later as HMRC refusing the
// customer's whole account.

export const NINO_RE = /^((?!(BG|GB|KN|NK|NT|TN|ZZ)|(D|F|I|Q|U|V)[A-Z]|[A-Z](D|F|I|O|Q|U|V))[A-Z]{2})[0-9]{6}[A-D]$/;

/** "qq 12 34 56 a" → "QQ123456A". Spaces, dots and dashes go; anything else stays and fails the check. */
export function normaliseNino(raw: unknown): string {
  return typeof raw === 'string' ? raw.replace(/[\s.\-–]/g, '').toUpperCase() : '';
}

export const isNino = (raw: unknown): boolean => NINO_RE.test(normaliseNino(raw));

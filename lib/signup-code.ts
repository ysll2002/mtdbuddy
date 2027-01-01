// What the sign-up code looks like, for the browser and the server.

export const CODE_LENGTH = 6;

/** The digits in what someone typed or pasted. Phone keyboards can give
 *  full-width or Arabic digits, and a pasted code may have a space in it. */
export function cleanCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .normalize('NFKC')
    .replace(/[\u0660-\u0669\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) & 0xf))
    .replace(/\D/g, '');
}

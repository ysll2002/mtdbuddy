/** Answers to "How did you hear about us?". Labels: messages `heardFrom.options`. */
export const HEARD_FROM_OPTIONS = ['google', 'ai', 'friend', 'accountant', 'govuk', 'xiaohongshu', 'social', 'other'] as const;
export type HeardFrom = (typeof HEARD_FROM_OPTIONS)[number];

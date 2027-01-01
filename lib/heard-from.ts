import { supabaseAdmin as supabase } from '@/lib/supabase-admin';
import { EVENTS } from '@/lib/analytics';
import { HEARD_FROM_OPTIONS, type HeardFrom } from '@/lib/heard-from-options';

// "How did you hear about us?", asked once after sign-up.
//
// Links opened from inside another app often arrive with no referrer, and some
// places (Xiaohongshu, word of mouth) never carry a link at all. Asking is the
// only way to count those.

/** Stored when someone closes the question, so it is not asked again. */
export const HEARD_FROM_SKIPPED = 'skipped';

export const isHeardFromAnswer = (v: unknown): v is HeardFrom | typeof HEARD_FROM_SKIPPED =>
  v === HEARD_FROM_SKIPPED || (HEARD_FROM_OPTIONS as readonly unknown[]).includes(v);

const ASK_WITHIN_DAYS = 30;

export async function hasAnsweredHeardFrom(profileId: string): Promise<boolean> {
  const { count, error } = await supabase
    .from('analytics_events')
    .select('id', { head: true, count: 'exact' })
    .eq('name', EVENTS.heardFrom)
    .eq('user_id', profileId);
  // On an error, say "answered": better to miss an answer than to keep asking.
  return !!error || (count ?? 0) > 0;
}

/** True for an account up to 30 days old that has not answered or skipped. */
export async function shouldAskHeardFrom(profileId: string | null | undefined): Promise<boolean> {
  if (!profileId) return false;
  try {
    const { data } = await supabase.from('profiles').select('created_at').eq('id', profileId).maybeSingle();
    if (!data?.created_at) return false;
    if (Date.now() - new Date(data.created_at).getTime() > ASK_WITHIN_DAYS * 86_400_000) return false;
    return !(await hasAnsweredHeardFrom(profileId));
  } catch {
    return false;
  }
}

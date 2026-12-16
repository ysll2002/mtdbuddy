import { NextRequest } from 'next/server';
import { POST as webPost } from '@/app/api/records/ai-classify/route';
import { withMobileUser } from '@/lib/mobile-session';

// Sorts a bank statement's new lines into business income, business expense
// or personal, as the website's quarter page does after an upload.
export function POST(req: NextRequest) { return withMobileUser(req, () => webPost(req)); }

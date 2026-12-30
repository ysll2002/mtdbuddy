// Proves to OpenAI that we own the domain when we list the MCP server. The
// token is public by design and comes from the owner's submission page.
export const dynamic = 'force-dynamic';

export function GET() {
  const token = process.env.OPENAI_APPS_CHALLENGE;
  return token
    ? new Response(token, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
    : new Response('Not found', { status: 404 });
}

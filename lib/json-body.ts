/**
 * The request's JSON body if it is an object, otherwise {}. An empty, broken or
 * null body then fails the route's own checks with a 400, instead of crashing
 * it with a 500.
 */
export async function jsonObject<T extends object>(req: Request): Promise<Partial<T>> {
  const b: unknown = await req.json().catch(() => null);
  return (b && typeof b === 'object' && !Array.isArray(b) ? b : {}) as Partial<T>;
}

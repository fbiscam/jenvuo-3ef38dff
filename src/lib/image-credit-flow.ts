/** Reserve before paid work; never replay or discard an unknown outcome's hold. */
export async function reservedImageFlow<T,U>(steps: {
  reserve: () => Promise<string | null>;
  generate: () => Promise<T>;
  settle: (result: T) => Promise<U>;
}) {
  const error = await steps.reserve();
  if (error) return { ok: false as const, error };
  const result = await steps.generate();
  return { ok: true as const, result: await steps.settle(result) };
}

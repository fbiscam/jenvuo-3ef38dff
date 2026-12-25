type Auth = {
  getUser: (token: string) => Promise<{ data: { user: { id: string } | null }; error: unknown }>;
  admin: { signOut: (token: string, scope: "global") => Promise<{ error: unknown }> };
};
/** Never use an arbitrary caller's token to revoke a different account's sessions. */
export async function revokeEmailChangeSessions(auth: Auth, token: string | undefined, userId: string): Promise<boolean> {
  if (!token) return false;
  try {
    const owner = await auth.getUser(token);
    if (owner.error || owner.data.user?.id !== userId) return false;
    const result = await auth.admin.signOut(token, "global");
    return !result.error;
  } catch { return false; }
}

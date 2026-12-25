/** A media token never overrides the current reply/parent visibility. */
export async function visibleCommunityMediaPost(db: any, owner: string, path: string): Promise<boolean> {
  const { data: post, error } = await db.from("community_posts")
    .select("id,parent_post_id")
    .eq("author_id", owner)
    .is("deleted_at", null)
    .contains("media_urls", [path])
    .limit(1).maybeSingle();
  if (error || !post) return false;
  if (!post.parent_post_id) return true;
  const { data: parent, error: parentError } = await db.from("community_posts")
    .select("id").eq("id", post.parent_post_id).is("deleted_at", null).maybeSingle();
  return !parentError && !!parent;
}
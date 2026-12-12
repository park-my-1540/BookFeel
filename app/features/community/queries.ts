import type { SupabaseClient } from "@supabase/supabase-js";

export const COMMUNITY_PAGE_SIZE = 10;

const sortColumns = {
  newest: "created_at",
  popular: "upvotes",
  discussed: "replies",
} as const;

export type PostSorting = keyof typeof sortColumns;

export const getPosts = async (
  client: SupabaseClient,
  {
    sorting,
    keyword,
    topic,
    page,
  }: { sorting: PostSorting; keyword?: string; topic?: string; page: number }
) => {
  const query = client
    .from("community_post_list_view")
    .select("*", { count: "exact" })
    .order(sortColumns[sorting], { ascending: false, nullsFirst: false });

  if (sorting !== "newest") query.order("created_at", { ascending: false });
  query.order("post_id", { ascending: false });

  if (keyword) {
    const literal = keyword.replace(/[\\%_]/g, "\\$&");
    query.ilike("title", `%${literal}%`);
  }
  if (topic) query.eq("topic_slug", topic);

  const start = (page - 1) * COMMUNITY_PAGE_SIZE;
  const { data, count, error } = await query.range(
    start,
    start + COMMUNITY_PAGE_SIZE - 1
  );
  if (error && error.code !== "PGRST103") throw new Error(error.message);

  // PostgREST can return 416 for a page that no longer exists after deletions.
  return {
    posts: data ?? [],
    total: count ?? 0,
    outOfRange: error?.code === "PGRST103",
  };
};

export const getTopics = async (client: SupabaseClient) => {
  const baseQuery = client.from("topics").select("*");

  const { data, error } = await baseQuery;

  if (error) throw new Error(error.message);
  return data;
};

export const getPostById = async (
  client: SupabaseClient,
  { postId }: { postId: number }
) => {
  const { data, error } = await client
    .from("community_post_detail")
    .select("*")
    .eq("post_id", postId)
    .single();

  if (error) throw new Error(error.message);
  return data;
};

export const getReplies = async (
  client: SupabaseClient,
  { postId }: { postId: number }
) => {
  const replyQuery = `       
    post_reply_id,
    reply, 
    created_at,
    user:profiles(
    name,
    avatar,
    username,
    profile_id
  )
  `;
  const { data, error } = await client
    .from("post_replies")
    .select(
      `
      ${replyQuery},
      post_replies(${replyQuery})`
    )
    .eq("post_id", postId)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }
  return data;
};

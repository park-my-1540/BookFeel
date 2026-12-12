import { data, Form, Link, redirect, useSearchParams } from "react-router";
import { z } from "zod";
import SortingDropMenu from "~/components/common/SortingMenu";
import { Button } from "~/components/ui/button";
import { Heading2, Title2 } from "~/components/ui/Typography";
import BookNoResult from "~/features/books/components/BookNoResult";
import { getLoggedInUserId } from "~/features/users/queries";
import { cn } from "~/lib/utils";
import { makeSSRClient } from "~/supa-client.server";
import { PostCard } from "../components/post-card";
import { deletePost } from "../mutations";
import { getPosts, getTopics } from "../queries";
import type { Route } from "./+types/community-page";

const searchParamsSchema = z.object({
  sorting: z.enum(["newest", "popular"]).optional().default("newest"),
  keyword: z.string().optional(),
  topic: z.string().optional(),
});
export const action = async ({ request }: Route.LoaderArgs) => {
  const { client } = makeSSRClient(request);
  const userId = await getLoggedInUserId(client);

  const formData = await request.formData();
  const postId = formData.get("postId");

  if (typeof postId !== "string") {
    throw new Error("Invalid postId");
  }
  await deletePost(client, {
    profile_id: userId,
    post_id: postId,
  });
  return redirect("/community");
};
export const loader = async ({ request }: Route.LoaderArgs) => {
  const url = new URL(request.url);
  const { success, data: parsedData } = searchParamsSchema.safeParse(
    Object.fromEntries(url.searchParams)
  );
  if (!success) {
    throw data(
      {
        error_code: "invalid_search_params",
        message: "Invalid search params",
      },
      { status: 400 }
    );
  }
  const { client } = makeSSRClient(request);

  const [topics, posts] = await Promise.all([
    getTopics(client),
    getPosts(client, {
      sorting: parsedData.sorting,
      topic: parsedData.topic,
      keyword: parsedData.keyword,
    }),
  ]);

  return { topics, posts };
};

export const meta: Route.MetaFunction = () => [{ title: "커뮤니티" }];

export default function CommunityPage({ loaderData }: Route.ComponentProps) {
  const [searchParams] = useSearchParams();
  const currentTopic = searchParams.get("topic");
  return (
    <div className="w-full px-lg pb-md">
      <Heading2>Community</Heading2>
      <div className="grid gap-6 lg:grid-cols-6 lg:gap-10">
        <div className="order-2 min-w-0 space-y-6 lg:order-1 lg:col-span-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-5 w-full">
              <SortingDropMenu />
              <Form className="w-full max-w-lg">
                <input
                  type="text"
                  className="p-3 w-full bg-gray rounded-md"
                  name="keyword"
                  placeholder="검색어를 입력해주세요."
                />
              </Form>
            </div>
            <Button asChild>
              <Link to="/community/create">글 올리기</Link>
            </Button>
          </div>
          <div className="space-y-5">
            {loaderData.posts?.length > 0 ? (
              <>
                {loaderData.posts.map((post) => (
                  <PostCard
                    id={post.post_id}
                    key={post.post_id}
                    title={post.title}
                    author={post.author}
                    authorAvatarUrl={post.author_avatar}
                    category={post.topic}
                    postedAt={post.created_at}
                    votesCount={post.upvotes}
                    replies={post.replies}
                    isUpvoted={post.is_upvoted}
                    isUsers={post.is_users}
                    expanded={true}
                  />
                ))}
              </>
            ) : (
              <BookNoResult message={"작성된 포스트가 없습니다."} />
            )}
          </div>
        </div>
        <aside className="order-1 min-w-0 rounded-2xl border border-borderGray bg-white p-sm lg:order-2 lg:col-span-2">
          <Title2 className="hover:underline">
            <Link to={`/community`}>Topics</Link>
          </Title2>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 lg:flex-col lg:items-start">
            {loaderData.topics.map((topic) => (
              <Button
                asChild
                variant={"link"}
                key={topic.slug}
                className={cn(
                  "pl-0 text-md text-sub",
                  currentTopic === topic.slug ? "underline" : ""
                )}
              >
                <Link to={`/community?topic=${topic.slug}`}>{topic.name}</Link>
              </Button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

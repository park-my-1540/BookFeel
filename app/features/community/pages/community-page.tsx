import { ChevronLeft, ChevronRight, PenLine, Search } from "lucide-react";
import { data, Form, Link, redirect } from "react-router";
import { z } from "zod";
import { Button } from "~/components/ui/button";
import { getLoggedInUserId } from "~/features/users/queries";
import { makeSSRClient } from "~/supa-client";
import { PostCard } from "../components/post-card";
import { deletePost } from "../mutations";
import { COMMUNITY_PAGE_SIZE, getPosts, getTopics } from "../queries";
import type { Route } from "./+types/community-page";

const searchParamsSchema = z.object({
  sorting: z
    .enum(["newest", "popular", "discussed"])
    .catch("newest")
    .default("newest"),
  keyword: z.string().trim().max(100).optional(),
  topic: z.string().optional(),
  page: z.coerce.number().int().min(1).max(10000).catch(1).default(1),
});
type Filters = z.output<typeof searchParamsSchema>;

function communityUrl(filters: Filters) {
  const params = new URLSearchParams();
  if (filters.keyword) params.set("keyword", filters.keyword);
  if (filters.topic) params.set("topic", filters.topic);
  if (filters.sorting !== "newest") params.set("sorting", filters.sorting);
  if (filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `/community?${query}` : "/community";
}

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

  const [topics, result] = await Promise.all([
    getTopics(client),
    getPosts(client, parsedData),
  ]);
  const lastPage = Math.max(1, Math.ceil(result.total / COMMUNITY_PAGE_SIZE));
  if (
    parsedData.page > lastPage ||
    (result.outOfRange && parsedData.page > 1)
  ) {
    return redirect(
      communityUrl({
        ...parsedData,
        page: lastPage < parsedData.page ? lastPage : 1,
      })
    );
  }

  return { topics, ...result, filters: parsedData, lastPage };
};

export const meta: Route.MetaFunction = () => [{ title: "커뮤니티" }];

export default function CommunityPage({ loaderData }: Route.ComponentProps) {
  const { topics, posts, total, filters, lastPage } = loaderData;
  const { keyword, sorting, topic, page } = filters;
  const hasFilters = Boolean(keyword || topic || sorting !== "newest");

  return (
    <main className="mx-auto w-full max-w-6xl px-lg pb-md pt-sm text-textPrimary">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3 sm:mb-7">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
            커뮤니티
          </h1>
          <p className="mt-2 text-sm text-textSecondary sm:text-base">
            책과 음악에 관한 이야기를 나눠보세요.
          </p>
        </div>
        <Button asChild>
          <Link to="/community/create">
            <PenLine aria-hidden="true" /> 글 올리기
          </Link>
        </Button>
      </header>

      <section
        aria-label="게시글 검색과 필터"
        className="rounded-2xl border border-borderGray bg-white p-4 sm:p-5"
      >
        <Form
          method="get"
          action="/community"
          key={JSON.stringify([keyword, sorting, topic])}
          className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end"
        >
          {topic && <input type="hidden" name="topic" value={topic} />}
          <label className="grid gap-1.5 text-sm font-medium">
            글 제목
            <input
              type="search"
              name="keyword"
              defaultValue={keyword ?? ""}
              maxLength={100}
              placeholder="검색어를 입력해 주세요"
              className="h-11 w-full rounded-lg border border-borderGray px-3"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            정렬
            <select
              name="sorting"
              defaultValue={sorting}
              className="h-11 rounded-lg border border-borderGray bg-white px-3"
            >
              <option value="newest">최신순</option>
              <option value="popular">추천 많은 순</option>
              <option value="discussed">댓글 많은 순</option>
            </select>
          </label>
          <Button type="submit" className="h-11">
            <Search aria-hidden="true" /> 적용
          </Button>
        </Form>

        <nav
          aria-label="커뮤니티 주제"
          className="mt-4 flex flex-wrap gap-2 border-t border-borderGray/60 pt-4"
        >
          {[{ slug: undefined, name: "전체" }, ...topics].map(
            ({ slug, name }) => (
              <Button
                asChild
                size="sm"
                variant={topic === slug ? "default" : "outline"}
                key={slug ?? "all"}
              >
                <Link
                  aria-current={topic === slug ? "true" : undefined}
                  to={communityUrl({ ...filters, topic: slug, page: 1 })}
                >
                  {name}
                </Link>
              </Button>
            )
          )}
        </nav>
      </section>

      <section aria-labelledby="community-results" className="mt-6 sm:mt-8">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="community-results" className="break-words text-xl font-bold">
            {keyword ? `‘${keyword}’ 검색 결과` : "게시글"}{" "}
            <span className="text-sm text-sub">{total}건</span>
          </h2>
          {hasFilters && (
            <Link
              to="/community"
              className="text-sm text-sub underline underline-offset-4"
            >
              필터 초기화
            </Link>
          )}
        </div>

        {posts.length > 0 ? (
          <ul className="grid gap-3">
            {posts.map((post) => (
              <li key={post.post_id} className="min-w-0">
                <PostCard
                  id={post.post_id}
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
              </li>
            ))}
          </ul>
        ) : (
          <p
            role="status"
            className="rounded-2xl border border-borderGray bg-white px-4 py-9 text-center"
          >
            {hasFilters
              ? "조건에 맞는 게시글이 없어요."
              : "아직 게시글이 없어요."}
          </p>
        )}

        {lastPage > 1 && (
          <nav
            aria-label="게시글 페이지"
            className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:gap-4"
          >
            {page > 1 && (
              <Button asChild variant="outline">
                <Link
                  rel="prev"
                  to={communityUrl({ ...filters, page: page - 1 })}
                >
                  <ChevronLeft aria-hidden="true" /> 이전
                </Link>
              </Button>
            )}
            <span className="px-2 text-sm" aria-current="page">
              {page} / {lastPage} 페이지
            </span>
            {page < lastPage && (
              <Button asChild variant="outline">
                <Link
                  rel="next"
                  to={communityUrl({ ...filters, page: page + 1 })}
                >
                  다음 <ChevronRight aria-hidden="true" />
                </Link>
              </Button>
            )}
          </nav>
        )}
      </section>
    </main>
  );
}

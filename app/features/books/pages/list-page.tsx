import BookListPanel from "@book/components/BookListPanel";
import BookSearch from "@search/components/SearchBarContainer";
import { Search } from "lucide-react";
import { useEffect } from "react";
import { useNavigation } from "react-router";
import CatalogPage from "~/components/layout/CatalogPage";
import { useSearchHistory } from "~/features/search/hooks/useSearchHistory";
import { useSearchOpen } from "~/features/search/hooks/useSearchOpen";
import { fetchBooks } from "../services/fetchBooks";
import type { TargetParams } from "../type";
import type { Route } from "./+types/list-page";

export const loader = async ({ request }: Route.LoaderArgs) => {
  const url = new URL(request.url);
  const query = url.searchParams.get("q");
  const target = url.searchParams.get("target") as TargetParams;
  if (!query) return { books: [] };

  try {
    const res = await fetchBooks({ query, target });
    return { books: res.documents, keyword: query };
  } catch {
    return { books: [], keyword: query, searchFailed: true };
  }
};

export default function ListPage({ loaderData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const isLoading = navigation.state === "loading";

  const { setIsOpen } = useSearchOpen();
  const { addToHistory } = useSearchHistory();

  useEffect(() => {
    if (loaderData.keyword) {
      addToHistory(loaderData.keyword);
      setIsOpen(false);
    }
  }, [loaderData.keyword, addToHistory]);

  return (
    <CatalogPage
      title="도서 검색"
      description="책 제목, 저자, 출판사로 읽고 싶은 책을 찾아보세요."
      actionTo="/library"
      actionLabel="도서관 찾기"
    >

      <section className="min-w-0 rounded-2xl border border-borderGray bg-white p-4 sm:p-5">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
          <Search className="size-5 text-sub" aria-hidden="true" />
          검색 조건
        </h2>
        <BookSearch />
      </section>

      <BookListPanel
        keyword={loaderData.keyword}
        books={loaderData.books}
        isFetching={isLoading}
        searchFailed={loaderData.searchFailed}
      />
    </CatalogPage>
  );
}

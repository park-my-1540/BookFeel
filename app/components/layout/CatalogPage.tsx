import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Button } from "~/components/ui/button";

type Props = {
  title: string;
  description: string;
  actionTo: string;
  actionLabel: string;
  children: ReactNode;
};

export default function CatalogPage({
  title,
  description,
  actionTo,
  actionLabel,
  children,
}: Props) {
  return (
    <main className="mx-auto w-full max-w-6xl px-lg pb-md pt-sm text-textPrimary">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 sm:mb-7">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-2 text-sm text-textSecondary sm:text-base">
            {description}
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link to={actionTo}>
            {actionLabel} <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
      {children}
    </main>
  );
}

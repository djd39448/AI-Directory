import { Link } from "wouter";
import type { Category } from "@shared/schema";
import { getCategoryIcon } from "@/lib/utils";

export default function CategoryCard({ category }: { category: Category }) {
  return (
    <Link href={`/browse?category=${category.slug}`}>
      <div
        className="group flex items-center gap-4 rounded-xl border border-border/60 bg-card p-4 transition-all duration-200 hover:border-primary/30 hover:shadow-md hover:shadow-primary/5 hover:-translate-y-0.5 cursor-pointer"
        data-testid={`category-card-${category.slug}`}
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-accent text-xl">
          {getCategoryIcon(category.slug)}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm group-hover:text-primary transition-colors" data-testid={`category-name-${category.slug}`}>
            {category.name}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {category.toolCount} {category.toolCount === 1 ? "tool" : "tools"}
          </p>
        </div>
      </div>
    </Link>
  );
}

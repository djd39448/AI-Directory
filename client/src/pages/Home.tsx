import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Search, ArrowRight, Sparkles, TrendingUp, Zap, RefreshCw, BookCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ToolCard from "@/components/ToolCard";
import CategoryCard from "@/components/CategoryCard";
import type { Tool, Category } from "@shared/schema";
import { useState } from "react";
import usePageMeta from "@/hooks/use-page-meta";

function HeroSection() {
  const [searchQuery, setSearchQuery] = useState("");
  const [, navigate] = useLocation();
  const { data: tools } = useQuery<Tool[]>({ queryKey: ["/api/tools"] });
  const toolCount = tools?.length || 0;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/browse?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <section className="relative overflow-hidden" data-testid="hero-section">
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-background to-background" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm text-primary mb-6" data-testid="hero-badge">
            <Sparkles className="h-3.5 w-3.5" />
            <span className="font-medium">{toolCount > 0 ? `Discover ${toolCount}+ AI Tools` : "Discover AI Tools"}</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] mb-5" data-testid="hero-title">
            Find the perfect{" "}
            <span className="bg-gradient-to-r from-primary to-blue-400 bg-clip-text text-transparent">
              AI tool
            </span>{" "}
            for any task
          </h1>

          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed mb-8" data-testid="hero-subtitle">
            Browse our curated directory of the best AI tools, organized by category,
            pricing, and platform. Updated regularly.
          </p>

          <form onSubmit={handleSearch} className="max-w-xl mx-auto mb-6" data-testid="hero-search-form">
            <div className="flex items-center gap-2 h-14 px-4 rounded-xl border border-border/60 bg-card shadow-sm focus-within:ring-2 focus-within:ring-primary/30 focus-within:ring-offset-2 ring-offset-background">
              <Search className="h-5 w-5 text-muted-foreground shrink-0" />
              <input
                type="search"
                placeholder="Search for AI tools... (e.g., image generator, code assistant)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground min-w-0"
                data-testid="hero-search-input"
              />
              <Button
                type="submit"
                className="shrink-0 rounded-lg"
                data-testid="hero-search-submit"
              >
                Search
              </Button>
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground" data-testid="hero-suggestions">
            <span>Popular:</span>
            {["ChatGPT", "Midjourney", "GitHub Copilot", "Jasper"].map((term) => (
              <Link
                key={term}
                href={`/browse?q=${encodeURIComponent(term)}`}
                className="px-3 py-1 rounded-full bg-accent/60 hover:bg-accent text-foreground/70 hover:text-foreground transition-colors text-xs font-medium"
              >
                {term}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function StatsSection() {
  const { data: tools } = useQuery<Tool[]>({ queryKey: ["/api/tools"] });
  const { data: categories } = useQuery<Category[]>({ queryKey: ["/api/categories"] });

  const toolCount = tools?.length || 0;
  const categoryCount = categories?.length || 0;

  const stats = [
    { icon: Zap, value: toolCount > 0 ? `${toolCount}` : "—", label: "AI Tools Listed" },
    { icon: TrendingUp, value: categoryCount > 0 ? `${categoryCount}` : "—", label: "Categories" },
    { icon: BookCheck, value: "Curated", label: "Directory" },
    { icon: Sparkles, value: "Free", label: "To Browse" },
  ];

  return (
    <section className="border-y border-border/50 bg-card/30" data-testid="stats-section">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
          {stats.map((stat, i) => (
            <div key={i} className="text-center">
              <stat.icon className="h-5 w-5 text-primary mx-auto mb-2" />
              <div className="text-2xl font-bold" data-testid={`stat-value-${i}`}>{stat.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeaturedToolsSection() {
  const { data: tools, isLoading } = useQuery<Tool[]>({
    queryKey: ["/api/tools?featured=true"],
  });

  return (
    <section className="py-16 sm:py-20" data-testid="featured-section">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" data-testid="featured-title">
              Featured Tools
            </h2>
            <p className="text-muted-foreground mt-1.5 text-sm sm:text-base">
              Hand-picked AI tools that stand out from the crowd
            </p>
          </div>
          <Link href="/browse">
            <Button variant="ghost" className="hidden sm:flex gap-1 text-primary" data-testid="featured-view-all">
              View all
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border/60 p-5">
                <div className="flex gap-4 mb-3">
                  <Skeleton className="h-12 w-12 rounded-xl" />
                  <div className="flex-1">
                    <Skeleton className="h-5 w-32 mb-2" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
                <Skeleton className="h-10 w-full mb-4" />
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-5 w-14 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {tools?.slice(0, 6).map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        )}

        <div className="mt-8 text-center sm:hidden">
          <Link href="/browse">
            <Button variant="outline" className="gap-1" data-testid="featured-view-all-mobile">
              View all tools
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

function CategoriesSection() {
  const { data: categories, isLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  return (
    <section className="py-16 sm:py-20 bg-card/30" data-testid="categories-section">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" data-testid="categories-title">
            Browse by Category
          </h2>
          <p className="text-muted-foreground mt-1.5 text-sm sm:text-base">
            Find AI tools organized by what they do best
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 rounded-xl border border-border/60 p-4">
                <Skeleton className="h-11 w-11 rounded-xl" />
                <div>
                  <Skeleton className="h-4 w-24 mb-1.5" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {categories?.map((cat) => (
              <CategoryCard key={cat.id} category={cat} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section className="py-16 sm:py-20" data-testid="cta-section">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-blue-600 p-8 sm:p-12 text-center">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.1),_transparent_50%)]" />
          <div className="relative">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3" data-testid="cta-title">
              Have an AI tool to share?
            </h2>
            <p className="text-blue-100 max-w-lg mx-auto mb-6 text-sm sm:text-base">
              Submit your AI tool to our directory and get discovered by thousands of users
              looking for the best AI solutions.
            </p>
            <Link href="/submit">
              <Button size="lg" variant="secondary" className="font-semibold gap-2" data-testid="cta-submit-button">
                Submit Your Tool
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  usePageMeta({
    title: "AI Tools Directory - Discover the Best AI Tools",
    description: "Browse our curated directory of the best AI tools organized by category, pricing, and platform.",
  });

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <HeroSection />
        <StatsSection />
        <FeaturedToolsSection />
        <CategoriesSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}

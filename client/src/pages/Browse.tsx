import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Search, X, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ToolCard from "@/components/ToolCard";
import usePageMeta from "@/hooks/use-page-meta";
import type { Tool, Category } from "@shared/schema";
import { useState, useMemo, useEffect, useCallback } from "react";

function getParams(loc: string) {
  const p = new URLSearchParams(loc.split("?")[1] || "");
  return {
    q: p.get("q") || "",
    category: p.get("category") || "all",
    pricing: p.get("pricing") || "all",
  };
}

export default function Browse() {
  const [location, navigate] = useLocation();
  const initial = getParams(location);

  const [searchQuery, setSearchQuery] = useState(initial.q);
  const [selectedCategory, setSelectedCategory] = useState(initial.category);
  const [selectedPricing, setSelectedPricing] = useState(initial.pricing);
  const [selectedPlatform, setSelectedPlatform] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  const { data: tools, isLoading: toolsLoading } = useQuery<Tool[]>({
    queryKey: ["/api/tools"],
  });

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  useEffect(() => {
    const p = getParams(location);
    setSearchQuery(p.q);
    setSelectedCategory(p.category);
    setSelectedPricing(p.pricing);
  }, [location]);

  const updateUrl = useCallback((overrides: Record<string, string>) => {
    const next: Record<string, string> = {
      q: searchQuery,
      category: selectedCategory,
      pricing: selectedPricing,
      ...overrides,
    };
    const params = new URLSearchParams();
    if (next.q) params.set("q", next.q);
    if (next.category && next.category !== "all") params.set("category", next.category);
    if (next.pricing && next.pricing !== "all") params.set("pricing", next.pricing);
    const qs = params.toString();
    navigate(`/browse${qs ? `?${qs}` : ""}`, { replace: true });
  }, [searchQuery, selectedCategory, selectedPricing, navigate]);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUrl({ q: searchQuery });
  };

  const handleCategoryChange = (val: string) => {
    setSelectedCategory(val);
    updateUrl({ category: val });
  };

  const handlePricingChange = (val: string) => {
    setSelectedPricing(val);
    updateUrl({ pricing: val });
  };

  const filteredTools = useMemo(() => {
    if (!tools) return [];
    return tools.filter((tool) => {
      const matchesSearch =
        !searchQuery ||
        tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.shortDescription.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.useCases.some((uc) => uc.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory =
        selectedCategory === "all" || tool.categorySlug === selectedCategory;

      const matchesPricing =
        selectedPricing === "all" || tool.pricing.toLowerCase() === selectedPricing.toLowerCase();

      const matchesPlatform =
        selectedPlatform === "all" ||
        tool.platforms.some((p) => p.toLowerCase() === selectedPlatform.toLowerCase());

      return matchesSearch && matchesCategory && matchesPricing && matchesPlatform;
    });
  }, [tools, searchQuery, selectedCategory, selectedPricing, selectedPlatform]);

  const activeFilterCount = [
    selectedCategory !== "all",
    selectedPricing !== "all",
    selectedPlatform !== "all",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSelectedPlatform("all");
    navigate("/browse", { replace: true });
  };

  const allPlatforms = useMemo(() => {
    if (!tools) return [];
    const platforms = new Set<string>();
    tools.forEach((t) => t.platforms.forEach((p) => platforms.add(p)));
    return Array.from(platforms).sort();
  }, [tools]);

  usePageMeta({
    title: searchQuery
      ? `Search: ${searchQuery} - AI Tools Directory`
      : selectedCategory !== "all"
        ? `${selectedCategory.replace("-", " ")} Tools - AI Tools Directory`
        : "Browse AI Tools - AI Tools Directory",
    description: "Browse and discover the best AI tools. Filter by category, pricing, and platform.",
  });

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" data-testid="browse-title">
              Browse AI Tools
            </h1>
            <p className="text-muted-foreground mt-2 text-sm sm:text-base">
              {filteredTools.length} {filteredTools.length === 1 ? "tool" : "tools"} found
              {searchQuery && ` for "${searchQuery}"`}
              {selectedCategory !== "all" && ` in ${selectedCategory.replace("-", " ")}`}
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search tools by name, description, or use case..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-10 h-11 rounded-lg"
                data-testid="browse-search-input"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => { setSearchQuery(""); updateUrl({ q: "" }); }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-accent"
                  data-testid="browse-clear-search"
                >
                  <X className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              className="sm:hidden gap-2"
              onClick={() => setShowFilters(!showFilters)}
              data-testid="toggle-filters"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {activeFilterCount > 0 && (
                <Badge variant="default" className="h-5 w-5 p-0 flex items-center justify-center text-[10px]">
                  {activeFilterCount}
                </Badge>
              )}
            </Button>
          </form>

          <div className={`grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 ${showFilters ? "block" : "hidden sm:grid"}`}>
            <Select value={selectedCategory} onValueChange={handleCategoryChange}>
              <SelectTrigger className="h-10" data-testid="filter-category">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories?.map((cat) => (
                  <SelectItem key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedPricing} onValueChange={handlePricingChange}>
              <SelectTrigger className="h-10" data-testid="filter-pricing">
                <SelectValue placeholder="Pricing" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Pricing</SelectItem>
                <SelectItem value="free">Free</SelectItem>
                <SelectItem value="freemium">Freemium</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="enterprise">Enterprise</SelectItem>
              </SelectContent>
            </Select>

            <Select value={selectedPlatform} onValueChange={setSelectedPlatform}>
              <SelectTrigger className="h-10" data-testid="filter-platform">
                <SelectValue placeholder="Platform" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Platforms</SelectItem>
                {allPlatforms.map((p) => (
                  <SelectItem key={p} value={p.toLowerCase()}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {activeFilterCount > 0 && (
            <div className="flex items-center gap-2 mb-6 flex-wrap" data-testid="active-filters">
              {selectedCategory !== "all" && (
                <Badge variant="secondary" className="gap-1 pr-1">
                  {selectedCategory.replace("-", " ")}
                  <button onClick={() => handleCategoryChange("all")} className="ml-1 p-0.5 rounded hover:bg-foreground/10">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
              {selectedPricing !== "all" && (
                <Badge variant="secondary" className="gap-1 pr-1">
                  {selectedPricing}
                  <button onClick={() => handlePricingChange("all")} className="ml-1 p-0.5 rounded hover:bg-foreground/10">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
              {selectedPlatform !== "all" && (
                <Badge variant="secondary" className="gap-1 pr-1">
                  {selectedPlatform}
                  <button onClick={() => setSelectedPlatform("all")} className="ml-1 p-0.5 rounded hover:bg-foreground/10">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
              <button
                onClick={clearFilters}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                data-testid="clear-all-filters"
              >
                Clear all
              </button>
            </div>
          )}

          {toolsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 9 }).map((_, i) => (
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
          ) : filteredTools.length === 0 ? (
            <div className="text-center py-20" data-testid="no-results">
              <div className="text-5xl mb-4">🔍</div>
              <h3 className="text-lg font-semibold mb-2">No tools found</h3>
              <p className="text-muted-foreground text-sm mb-4">
                Try adjusting your search or filters to find what you're looking for.
              </p>
              <Button variant="outline" onClick={clearFilters} data-testid="reset-filters-button">
                Reset filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredTools.map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

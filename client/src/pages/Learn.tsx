import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "wouter";
import { BookOpen, Star, Newspaper, ShoppingBag, Calendar, ArrowRight, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import usePageMeta from "@/hooks/use-page-meta";
import type { Post, DigitalProduct } from "@shared/schema";

function getTypeBadge(type: string) {
  switch (type) {
    case "review":
      return { label: "Review", icon: <Star className="h-3 w-3" />, className: "bg-amber-500/10 text-amber-700 border-amber-500/20" };
    case "news":
      return { label: "News", icon: <Newspaper className="h-3 w-3" />, className: "bg-blue-500/10 text-blue-700 border-blue-500/20" };
    default:
      return { label: "Article", icon: <BookOpen className="h-3 w-3" />, className: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20" };
  }
}

function PostCard({ post }: { post: Post }) {
  const badge = getTypeBadge(post.type);

  return (
    <Link href={`/learn/${post.slug}`}>
      <article
        className="group rounded-xl border border-border/60 bg-card overflow-hidden transition-all hover:border-border hover:shadow-md cursor-pointer"
        data-testid={`post-card-${post.slug}`}
      >
        {post.coverImageUrl && (
          <div className="aspect-video overflow-hidden bg-muted">
            <img
              src={post.coverImageUrl}
              alt={post.title}
              className="w-full h-full object-cover transition-transform group-hover:scale-105"
            />
          </div>
        )}
        <div className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <Badge className={`text-xs gap-1 ${badge.className}`}>
              {badge.icon}
              {badge.label}
            </Badge>
            {post.publishedAt && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {new Date(post.publishedAt).toLocaleDateString()}
              </span>
            )}
          </div>
          <h3 className="font-semibold text-base mb-2 group-hover:text-primary transition-colors line-clamp-2" data-testid={`post-title-${post.slug}`}>
            {post.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
            {post.excerpt}
          </p>
          <span className="text-sm font-medium text-primary flex items-center gap-1">
            Read more <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </article>
    </Link>
  );
}

function ProductCard({ product }: { product: DigitalProduct }) {
  return (
    <div
      className="rounded-xl border border-border/60 bg-card overflow-hidden transition-all hover:border-border hover:shadow-md"
      data-testid={`product-card-${product.id}`}
    >
      {product.coverImageUrl && (
        <div className="aspect-video overflow-hidden bg-muted">
          <img
            src={product.coverImageUrl}
            alt={product.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <div className="p-5">
        <h3 className="font-semibold text-base mb-1.5" data-testid={`product-title-${product.id}`}>
          {product.title}
        </h3>
        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
          {product.shortDescription}
        </p>
        <div className="flex items-center justify-between">
          <span className="text-lg font-bold text-primary" data-testid={`product-price-${product.id}`}>
            {product.price}
          </span>
          <a href={product.saleUrl} target="_blank" rel="noopener noreferrer">
            <Button size="sm" className="gap-1.5" data-testid={`product-buy-${product.id}`}>
              <ShoppingBag className="h-3.5 w-3.5" />
              Buy Now
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}

function PostsGrid({ type }: { type?: string }) {
  const { data: allPosts, isLoading } = useQuery<Post[]>({
    queryKey: ["/api/posts", type ? `?type=${type}` : ""],
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border/60 overflow-hidden">
            <Skeleton className="aspect-video" />
            <div className="p-5 space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const filteredPosts = type
    ? allPosts?.filter(p => p.type === type)
    : allPosts;

  if (!filteredPosts || filteredPosts.length === 0) {
    return (
      <div className="text-center py-16 rounded-xl border border-dashed border-border/60" data-testid="no-posts">
        <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
        <h3 className="font-semibold mb-1">No content yet</h3>
        <p className="text-sm text-muted-foreground">
          Check back soon for articles, reviews, and news.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="posts-grid">
      {filteredPosts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}

function ProductsGrid() {
  const { data: products, isLoading } = useQuery<DigitalProduct[]>({
    queryKey: ["/api/products"],
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border/60 overflow-hidden">
            <Skeleton className="aspect-video" />
            <div className="p-5 space-y-2">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-8 w-24" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!products || products.length === 0) {
    return (
      <div className="text-center py-16 rounded-xl border border-dashed border-border/60" data-testid="no-products">
        <Package className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
        <h3 className="font-semibold mb-1">No products yet</h3>
        <p className="text-sm text-muted-foreground">
          Digital products will be available here soon.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="products-grid">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export default function Learn() {
  usePageMeta({
    title: "Learn - AI Tools Directory",
    description: "Articles, reviews, AI news, and digital products to level up your AI workflow.",
  });

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight" data-testid="learn-title">
              Learn
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Stay up to date with AI tools through articles, reviews, and news
            </p>
          </div>

          <Tabs defaultValue="all" className="space-y-6">
            <TabsList>
              <TabsTrigger value="all" data-testid="tab-all">All</TabsTrigger>
              <TabsTrigger value="articles" data-testid="tab-articles">Articles</TabsTrigger>
              <TabsTrigger value="reviews" data-testid="tab-reviews">Reviews</TabsTrigger>
              <TabsTrigger value="news" data-testid="tab-news">News</TabsTrigger>
              <TabsTrigger value="products" data-testid="tab-products">Products</TabsTrigger>
            </TabsList>

            <TabsContent value="all">
              <PostsGrid />
            </TabsContent>

            <TabsContent value="articles">
              <PostsGrid type="article" />
            </TabsContent>

            <TabsContent value="reviews">
              <PostsGrid type="review" />
            </TabsContent>

            <TabsContent value="news">
              <PostsGrid type="news" />
            </TabsContent>

            <TabsContent value="products">
              <ProductsGrid />
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <Footer />
    </div>
  );
}

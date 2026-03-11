import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { ArrowLeft, Calendar, BookOpen, Star, Newspaper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import usePageMeta from "@/hooks/use-page-meta";
import type { Post } from "@shared/schema";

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

export default function PostDetail() {
  const [, params] = useRoute("/learn/:slug");
  const slug = params?.slug;

  const { data: post, isLoading, error } = useQuery<Post>({
    queryKey: ["/api/posts", slug],
    enabled: !!slug,
  });

  usePageMeta({
    title: post ? `${post.title} - AI Tools Directory` : "AI Tools Directory",
    description: post?.excerpt || "AI tools articles, reviews, and news.",
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
            <Skeleton className="h-6 w-24 mb-8" />
            <Skeleton className="h-10 w-3/4 mb-4" />
            <Skeleton className="h-5 w-1/2 mb-8" />
            <Skeleton className="h-64 w-full rounded-xl mb-8" />
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !post) {
    const is404 = error?.message?.includes("404");
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center py-20" data-testid="post-not-found">
            <div className="text-5xl mb-4">{is404 ? "📄" : "⚠️"}</div>
            <h2 className="text-xl font-semibold mb-2">
              {is404 ? "Post not found" : "Something went wrong"}
            </h2>
            <p className="text-muted-foreground mb-4">
              {is404 ? "The post you're looking for doesn't exist." : "We couldn't load this post. Please try again later."}
            </p>
            <Link href="/learn">
              <Button variant="outline" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to Learn
              </Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const badge = getTypeBadge(post.type);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <Link href="/learn" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8" data-testid="back-to-learn">
            <ArrowLeft className="h-4 w-4" />
            Back to Learn
          </Link>

          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <Badge className={`text-xs gap-1 ${badge.className}`}>
                {badge.icon}
                {badge.label}
              </Badge>
              {post.publishedAt && (
                <span className="text-sm text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date(post.publishedAt).toLocaleDateString()}
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" data-testid="post-detail-title">
              {post.title}
            </h1>
            <p className="text-lg text-muted-foreground mt-3" data-testid="post-detail-excerpt">
              {post.excerpt}
            </p>
          </div>

          {post.coverImageUrl && (
            <div className="aspect-video rounded-xl overflow-hidden bg-muted mb-8">
              <img
                src={post.coverImageUrl}
                alt={post.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <Separator className="mb-8" />

          <div
            className="prose prose-neutral dark:prose-invert max-w-none"
            data-testid="post-detail-content"
          >
            {post.content.split("\n").map((paragraph, i) => {
              if (!paragraph.trim()) return null;
              if (paragraph.startsWith("## ")) {
                return <h2 key={i} className="text-xl font-semibold mt-8 mb-3">{paragraph.replace("## ", "")}</h2>;
              }
              if (paragraph.startsWith("### ")) {
                return <h3 key={i} className="text-lg font-semibold mt-6 mb-2">{paragraph.replace("### ", "")}</h3>;
              }
              if (paragraph.startsWith("- ")) {
                return <li key={i} className="text-muted-foreground ml-4">{paragraph.replace("- ", "")}</li>;
              }
              return <p key={i} className="text-muted-foreground leading-relaxed mb-4">{paragraph}</p>;
            })}
          </div>

          {post.toolSlug && (
            <div className="mt-8 p-5 rounded-xl border border-border/60 bg-card">
              <p className="text-sm text-muted-foreground mb-2">Related tool:</p>
              <Link href={`/tool/${post.toolSlug}`}>
                <Button variant="outline" className="gap-2" data-testid="related-tool-link">
                  View Tool Details
                </Button>
              </Link>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

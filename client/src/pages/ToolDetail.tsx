import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { useState } from "react";
import { ArrowLeft, ExternalLink, Star, Globe, Layers, DollarSign, CheckCircle2, ChevronLeft, ChevronRight, X, MessageSquare, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import usePageMeta from "@/hooks/use-page-meta";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Tool, Review } from "@shared/schema";
import { getCategoryIcon, getPricingColor } from "@/lib/utils";

function ScreenshotGallery({ screenshots, toolName }: { screenshots: string[]; toolName: string }) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (!screenshots || screenshots.length === 0) return null;

  return (
    <>
      <section data-testid="tool-screenshots-section">
        <h2 className="text-lg font-semibold mb-3">Screenshots</h2>
        <div className="grid grid-cols-2 gap-3">
          {screenshots.map((url, i) => (
            <button
              key={i}
              onClick={() => setSelectedIndex(i)}
              className="rounded-lg overflow-hidden border border-border/60 hover:border-primary/40 transition-colors cursor-pointer group"
              data-testid={`screenshot-thumb-${i}`}
            >
              <img
                src={url}
                alt={`${toolName} screenshot ${i + 1}`}
                className="w-full h-auto object-cover aspect-video group-hover:scale-105 transition-transform duration-200"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      </section>

      {selectedIndex !== null && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setSelectedIndex(null)} data-testid="screenshot-lightbox">
          <button onClick={() => setSelectedIndex(null)} className="absolute top-4 right-4 text-white/80 hover:text-white z-10" data-testid="lightbox-close">
            <X className="h-6 w-6" />
          </button>
          {screenshots.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); setSelectedIndex((selectedIndex - 1 + screenshots.length) % screenshots.length); }}
                className="absolute left-4 text-white/80 hover:text-white z-10"
                data-testid="lightbox-prev"
              >
                <ChevronLeft className="h-8 w-8" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); setSelectedIndex((selectedIndex + 1) % screenshots.length); }}
                className="absolute right-4 text-white/80 hover:text-white z-10"
                data-testid="lightbox-next"
              >
                <ChevronRight className="h-8 w-8" />
              </button>
            </>
          )}
          <img
            src={screenshots[selectedIndex]}
            alt={`${toolName} screenshot ${selectedIndex + 1}`}
            className="max-w-full max-h-[90vh] rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
            data-testid="lightbox-image"
          />
          <div className="absolute bottom-4 text-white/60 text-sm">
            {selectedIndex + 1} / {screenshots.length}
          </div>
        </div>
      )}
    </>
  );
}

function ReviewsSection({ toolSlug }: { toolSlug: string }) {
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [authorEmail, setAuthorEmail] = useState("");
  const [rating, setRating] = useState("5");
  const [content, setContent] = useState("");

  const { data: reviews, isLoading } = useQuery<Review[]>({
    queryKey: ["/api/reviews", toolSlug],
    enabled: !!toolSlug,
  });

  const submitMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/reviews", data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Review submitted!", description: "Your review has been submitted for moderation." });
      setShowForm(false);
      setAuthorName("");
      setAuthorEmail("");
      setRating("5");
      setContent("");
      queryClient.invalidateQueries({ queryKey: ["/api/reviews", toolSlug] });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to submit", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = () => {
    submitMutation.mutate({
      toolSlug,
      authorName,
      authorEmail: authorEmail || undefined,
      rating: parseInt(rating),
      content,
      source: "community",
    });
  };

  const avgRating = reviews && reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  return (
    <section data-testid="tool-reviews-section">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold">Reviews</h2>
          {avgRating && (
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={`h-4 w-4 ${i < Math.round(parseFloat(avgRating)) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}`} />
                ))}
              </div>
              <span className="text-sm font-medium">{avgRating}</span>
              <span className="text-sm text-muted-foreground">({reviews?.length})</span>
            </div>
          )}
        </div>
        {!showForm && (
          <Button variant="outline" size="sm" onClick={() => setShowForm(true)} className="gap-2" data-testid="write-review-button">
            <MessageSquare className="h-4 w-4" />
            Write a Review
          </Button>
        )}
      </div>

      {showForm && (
        <div className="rounded-xl border border-border/60 bg-card p-5 mb-6" data-testid="review-form">
          <h3 className="font-semibold text-sm mb-4">Share your experience</h3>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium mb-1 block">Your Name</label>
                <Input value={authorName} onChange={(e) => setAuthorName(e.target.value)} placeholder="John D." data-testid="community-review-name" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">Rating</label>
                <Select value={rating} onValueChange={setRating}>
                  <SelectTrigger data-testid="community-review-rating"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5 Stars - Excellent</SelectItem>
                    <SelectItem value="4">4 Stars - Good</SelectItem>
                    <SelectItem value="3">3 Stars - Average</SelectItem>
                    <SelectItem value="2">2 Stars - Below Average</SelectItem>
                    <SelectItem value="1">1 Star - Poor</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium mb-1 block">Your Email</label>
              <Input type="email" value={authorEmail} onChange={(e) => setAuthorEmail(e.target.value)} placeholder="you@email.com" data-testid="community-review-email" />
              <p className="text-xs text-muted-foreground mt-1">We won't share your email with third parties.</p>
            </div>
            <div>
              <label className="text-xs font-medium mb-1 block">Your Review</label>
              <Textarea value={content} onChange={(e) => setContent(e.target.value)} className="min-h-[80px]" placeholder="What do you like or dislike about this tool?" data-testid="community-review-content" />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" size="sm" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button size="sm" onClick={handleSubmit} disabled={submitMutation.isPending || !authorName || !content} className="gap-2" data-testid="submit-review-button">
                <Send className="h-3.5 w-3.5" />
                {submitMutation.isPending ? "Submitting..." : "Submit Review"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="rounded-lg border border-border/60 p-4">
              <Skeleton className="h-4 w-32 mb-2" />
              <Skeleton className="h-3 w-full" />
            </div>
          ))}
        </div>
      ) : reviews && reviews.length > 0 ? (
        <div className="space-y-3" data-testid="reviews-list">
          {reviews.map((review) => (
            <div key={review.id} className="rounded-lg border border-border/60 bg-card p-4" data-testid={`review-${review.id}`}>
              <div className="flex items-center gap-2 mb-2">
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                  {review.authorName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <span className="text-sm font-semibold">{review.authorName}</span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`h-3 w-3 ${i < review.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}`} />
                    ))}
                  </div>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  {review.source === "organic" && (
                    <Badge variant="outline" className="text-xs">Verified</Badge>
                  )}
                  <span className="text-xs text-muted-foreground">
                    {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ""}
                  </span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{review.content}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 rounded-xl border border-dashed border-border/60" data-testid="no-reviews">
          <MessageSquare className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">No reviews yet. Be the first to share your experience!</p>
        </div>
      )}
    </section>
  );
}

export default function ToolDetail() {
  const [, params] = useRoute("/tool/:slug");
  const slug = params?.slug;

  const { data: tool, isLoading, error } = useQuery<Tool>({
    queryKey: ["/api/tools", slug],
    enabled: !!slug,
  });

  usePageMeta({
    title: tool ? `${tool.name} - AI Tools Directory` : "AI Tools Directory",
    description: tool?.shortDescription || "Discover the best AI tools.",
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
            <Skeleton className="h-6 w-24 mb-8" />
            <div className="flex items-start gap-6 mb-8">
              <Skeleton className="h-20 w-20 rounded-2xl" />
              <div className="flex-1">
                <Skeleton className="h-8 w-48 mb-2" />
                <Skeleton className="h-5 w-72 mb-4" />
                <div className="flex gap-2">
                  <Skeleton className="h-7 w-20 rounded-full" />
                  <Skeleton className="h-7 w-24 rounded-full" />
                </div>
              </div>
            </div>
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !tool) {
    const is404 = error?.message?.includes("404");
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center py-20" data-testid="tool-not-found">
            <div className="text-5xl mb-4">{is404 ? "🤖" : "⚠️"}</div>
            <h2 className="text-xl font-semibold mb-2">
              {is404 ? "Tool not found" : "Something went wrong"}
            </h2>
            <p className="text-muted-foreground mb-4">
              {is404
                ? "The tool you're looking for doesn't exist."
                : "We couldn't load this tool. Please try again later."}
            </p>
            <Link href="/browse">
              <Button variant="outline" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to Browse
              </Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <Link href="/browse" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8" data-testid="back-link">
            <ArrowLeft className="h-4 w-4" />
            Back to Browse
          </Link>

          <div className="flex flex-col sm:flex-row items-start gap-6 mb-8">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/10 text-primary text-3xl font-bold">
              {tool.logoUrl ? (
                <img src={tool.logoUrl} alt={tool.name} className="h-14 w-14 rounded-xl object-contain" />
              ) : (
                <span>{tool.name.charAt(0)}</span>
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" data-testid="tool-detail-name">
                  {tool.name}
                </h1>
                {tool.isFeatured && (
                  <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20 gap-1">
                    <Star className="h-3 w-3 fill-current" />
                    Featured
                  </Badge>
                )}
              </div>
              <p className="text-muted-foreground text-base sm:text-lg mb-4" data-testid="tool-detail-short-desc">
                {tool.shortDescription}
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className={`${getPricingColor(tool.pricing)}`} data-testid="tool-detail-pricing">
                  <DollarSign className="h-3 w-3 mr-1" />
                  {tool.pricing}
                </Badge>
                <Badge variant="outline" className="gap-1">
                  {getCategoryIcon(tool.categorySlug)}
                  <span className="capitalize">{tool.categorySlug.replace("-", " ")}</span>
                </Badge>
              </div>
            </div>
            <a href={tool.affiliateUrl || tool.websiteUrl} target="_blank" rel="noopener noreferrer">
              <Button className="gap-2 shrink-0" data-testid="visit-website-button">
                <Globe className="h-4 w-4" />
                Visit Website
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </a>
          </div>

          <Separator className="mb-8" />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <section data-testid="tool-description-section">
                <h2 className="text-lg font-semibold mb-3">About</h2>
                <p className="text-muted-foreground leading-relaxed whitespace-pre-line" data-testid="tool-detail-description">
                  {tool.description}
                </p>
              </section>

              {tool.features.length > 0 && (
                <section data-testid="tool-features-section">
                  <h2 className="text-lg font-semibold mb-3">Key Features</h2>
                  <ul className="space-y-2.5">
                    {tool.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm">
                        <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500 mt-0.5 shrink-0" />
                        <span className="text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {tool.useCases.length > 0 && (
                <section data-testid="tool-usecases-section">
                  <h2 className="text-lg font-semibold mb-3">Use Cases</h2>
                  <div className="flex flex-wrap gap-2">
                    {tool.useCases.map((useCase, i) => (
                      <Badge key={i} variant="secondary" className="text-sm py-1.5 px-3">
                        {useCase}
                      </Badge>
                    ))}
                  </div>
                </section>
              )}

              <ScreenshotGallery screenshots={tool.screenshots || []} toolName={tool.name} />

              <Separator />

              <ReviewsSection toolSlug={tool.slug} />
            </div>

            <div className="space-y-6">
              <div className="rounded-xl border border-border/60 bg-card p-5" data-testid="tool-info-card">
                <h3 className="font-semibold text-sm mb-4">Tool Info</h3>
                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1.5">Pricing</p>
                    <Badge className={`${getPricingColor(tool.pricing)}`}>
                      {tool.pricing}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1.5">Category</p>
                    <Link href={`/browse?category=${tool.categorySlug}`}>
                      <Badge variant="outline" className="gap-1 cursor-pointer hover:bg-accent">
                        {getCategoryIcon(tool.categorySlug)}
                        <span className="capitalize">{tool.categorySlug.replace("-", " ")}</span>
                      </Badge>
                    </Link>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1.5">Platforms</p>
                    <div className="flex flex-wrap gap-1.5">
                      {tool.platforms.map((platform) => (
                        <Badge key={platform} variant="outline" className="text-xs">
                          {platform}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <a href={tool.affiliateUrl || tool.websiteUrl} target="_blank" rel="noopener noreferrer" className="block">
                <Button className="w-full gap-2" data-testid="visit-website-button-sidebar">
                  <Globe className="h-4 w-4" />
                  Visit Website
                </Button>
              </a>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

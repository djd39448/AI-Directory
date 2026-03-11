import { useQuery, useMutation } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import {
  Check, Pencil, Trash2, Globe, Clock, CheckCircle2, XCircle,
  Loader2, Bot, Plus, BookOpen, Package, Link2, Star, Image, MessageSquare,
  Sparkles, CheckCheck, Square, AlertTriangle, Inbox, ExternalLink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import usePageMeta from "@/hooks/use-page-meta";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { getCategoryIcon, getPricingColor } from "@/lib/utils";
import type { Tool, Category, CrawlLog, Post, DigitalProduct, Review, Submission } from "@shared/schema";

interface CrawlStatusData {
  crawl: { isRunning: boolean; startedAt: number; currentItem: string; processed: number; total: number; logId: number };
  enrich: { isRunning: boolean; startedAt: number; currentItem: string; processed: number; total: number; logId: number };
}

interface BackfillStatusData {
  isRunning: boolean;
  processed: number;
  total: number;
  updated: number;
  failed: number;
  currentTool: string;
}

function formatElapsed(startedAt: number) {
  if (!startedAt) return "0s";
  const seconds = Math.floor((Date.now() - startedAt) / 1000);
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}

function parseErrorMessage(error: Error) {
  try {
    const match = error.message.match(/\d+:\s*(.+)/);
    if (match) {
      const parsed = JSON.parse(match[1]);
      return parsed.message || error.message;
    }
  } catch {}
  return error.message;
}

function CrawlButton() {
  const { toast } = useToast();

  const { data: status } = useQuery<CrawlStatusData>({
    queryKey: ["/api/admin/crawl-status"],
    refetchInterval: (query) => {
      const data = query.state.data as CrawlStatusData | undefined;
      if (data?.crawl.isRunning || data?.enrich.isRunning) return 2000;
      return 15000;
    },
  });

  const anyRunning = status?.crawl.isRunning || status?.enrich.isRunning;

  const crawlMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/crawl");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Crawler started!", description: "Discovering new AI tools. Check Crawl History for progress." });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/logs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crawl-status"] });
    },
    onError: (error: Error) => {
      toast({ title: "Crawl failed", description: parseErrorMessage(error), variant: "destructive" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crawl-status"] });
    },
  });

  const enrichMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/enrich");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Enrichment started!", description: "Check Crawl History for progress." });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/logs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crawl-status"] });
    },
    onError: (error: Error) => {
      toast({ title: "Enrichment failed", description: parseErrorMessage(error), variant: "destructive" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crawl-status"] });
    },
  });

  return (
    <div className="flex items-center gap-2">
      <Button onClick={() => enrichMutation.mutate()} disabled={!!anyRunning || enrichMutation.isPending} variant="outline" className="gap-2" data-testid="enrich-button">
        {enrichMutation.isPending ? (
          <><Loader2 className="h-4 w-4 animate-spin" />Starting...</>
        ) : (
          <><Sparkles className="h-4 w-4" />Enrich Tools</>
        )}
      </Button>
      <Button onClick={() => crawlMutation.mutate()} disabled={!!anyRunning || crawlMutation.isPending} className="gap-2" data-testid="crawl-button">
        {crawlMutation.isPending ? (
          <><Loader2 className="h-4 w-4 animate-spin" />Starting...</>
        ) : (
          <><Bot className="h-4 w-4" />Run AI Crawler</>
        )}
      </Button>
    </div>
  );
}

function BackfillButton() {
  const { toast } = useToast();

  const { data: status, refetch } = useQuery<BackfillStatusData>({
    queryKey: ["/api/admin/backfill-status"],
    refetchInterval: (query) => {
      const d = query.state.data as BackfillStatusData | undefined;
      return d?.isRunning ? 1500 : false;
    },
  });

  const startMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/backfill-scrape");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Backfill started", description: "Scraping real logos & screenshots from each tool's website." });
      refetch();
    },
    onError: (error: Error) => {
      toast({ title: "Backfill failed", description: parseErrorMessage(error), variant: "destructive" });
    },
  });

  useEffect(() => {
    if (status && !status.isRunning && status.processed > 0 && status.processed === status.total) {
      toast({ title: "Backfill complete", description: `Updated ${status.updated} tools, ${status.failed} failed.` });
    }
  }, [status?.isRunning]);

  const pct = status && status.total > 0 ? Math.round((status.processed / status.total) * 100) : 0;

  return (
    <div className="flex flex-col gap-1">
      <Button
        onClick={() => startMutation.mutate()}
        disabled={!!status?.isRunning || startMutation.isPending}
        variant="outline"
        size="sm"
        className="gap-2"
        data-testid="backfill-button"
      >
        {status?.isRunning ? (
          <><Loader2 className="h-4 w-4 animate-spin" />Scraping... {pct}%</>
        ) : (
          <><Image className="h-4 w-4" />Scrape Logos & Screenshots</>
        )}
      </Button>
      {status?.isRunning && (
        <div className="text-xs text-muted-foreground truncate max-w-[240px]">
          {status.currentTool && <span className="text-foreground font-medium">{status.currentTool}</span>}
          {" — "}{status.processed}/{status.total} tools ({status.updated} updated)
        </div>
      )}
    </div>
  );
}

function EmailsList() {
  const { data: emails, isLoading } = useQuery<Array<{ email: string; source: string; name: string; createdAt: string | null }>>({
    queryKey: ["/api/admin/emails"],
  });

  const handleExport = () => {
    window.open("/api/admin/emails/export.csv", "_blank");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Email List</h2>
          <p className="text-sm text-muted-foreground">All emails collected from reviews and tool submissions.</p>
        </div>
        <Button variant="outline" size="sm" className="gap-2" onClick={handleExport} data-testid="export-csv-button">
          <ExternalLink className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
        </div>
      ) : !emails || emails.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground" data-testid="emails-empty">
          <Inbox className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p>No emails collected yet.</p>
          <p className="text-xs mt-1">Emails appear here when users submit reviews or tool submissions with an email address.</p>
        </div>
      ) : (
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full text-sm" data-testid="emails-table">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Email</th>
                <th className="text-left px-4 py-3 font-medium">Source</th>
                <th className="text-left px-4 py-3 font-medium">Tool / Submission</th>
                <th className="text-left px-4 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {emails.map((entry, i) => (
                <tr key={i} className="hover:bg-muted/30" data-testid={`email-row-${i}`}>
                  <td className="px-4 py-3 font-mono text-xs">{entry.email}</td>
                  <td className="px-4 py-3">
                    <Badge variant={entry.source === "review" ? "secondary" : "outline"}>
                      {entry.source === "review" ? "Review" : "Submission"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{entry.name}</td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">
                    {entry.createdAt ? new Date(entry.createdAt).toLocaleDateString() : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-2 bg-muted/30 border-t text-xs text-muted-foreground">
            {emails.length} email{emails.length !== 1 ? "s" : ""} collected
          </div>
        </div>
      )}
    </div>
  );
}

function DraftsList() {
  const { toast } = useToast();
  const [editingTool, setEditingTool] = useState<Tool | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const { data: drafts, isLoading } = useQuery<Tool[]>({ queryKey: ["/api/admin/drafts"] });
  const { data: categories } = useQuery<Category[]>({ queryKey: ["/api/categories"] });

  const invalidateAfterPublish = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/admin/drafts"] });
    queryClient.invalidateQueries({ queryKey: ["/api/admin/published-tools"] });
    queryClient.invalidateQueries({ queryKey: ["/api/tools"] });
    queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
  };

  const publishMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/admin/drafts/${id}/publish`);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Tool published!" });
      invalidateAfterPublish();
    },
  });

  const bulkPublishMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await apiRequest("POST", "/api/admin/drafts/bulk-publish", { ids });
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: `${data.published} tool${data.published !== 1 ? "s" : ""} published!` });
      setSelectedIds(new Set());
      invalidateAfterPublish();
    },
    onError: (error: Error) => {
      toast({ title: "Bulk publish failed", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { await apiRequest("DELETE", `/api/admin/drafts/${id}`); },
    onSuccess: () => {
      toast({ title: "Draft deleted" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/drafts"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Tool> }) => {
      const res = await apiRequest("PATCH", `/api/admin/drafts/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Draft updated" });
      setEditingTool(null);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/drafts"] });
    },
  });

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (!drafts) return;
    if (selectedIds.size === drafts.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(drafts.map((t) => t.id)));
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border/60 p-5">
            <div className="flex gap-4">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="flex-1"><Skeleton className="h-5 w-48 mb-2" /><Skeleton className="h-4 w-full" /></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!drafts || drafts.length === 0) {
    return (
      <div className="text-center py-16 rounded-xl border border-dashed border-border/60" data-testid="no-drafts">
        <Bot className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
        <h3 className="font-semibold mb-1">No draft tools</h3>
        <p className="text-sm text-muted-foreground mb-4">Run the AI crawler to discover new tools from the web.</p>
      </div>
    );
  }

  const allSelected = selectedIds.size === drafts.length;

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleSelectAll}
              className="rounded border-border"
              data-testid="select-all-drafts"
            />
            <span className="text-muted-foreground">
              {selectedIds.size > 0 ? `${selectedIds.size} selected` : "Select all"}
            </span>
          </label>
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.size > 0 && (
            <Button
              variant="default"
              size="sm"
              onClick={() => bulkPublishMutation.mutate(Array.from(selectedIds))}
              disabled={bulkPublishMutation.isPending}
              className="gap-2"
              data-testid="publish-selected-button"
            >
              {bulkPublishMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              Approve Selected ({selectedIds.size})
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => bulkPublishMutation.mutate(drafts.map((t) => t.id))}
            disabled={bulkPublishMutation.isPending}
            className="gap-2"
            data-testid="approve-all-button"
          >
            {bulkPublishMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCheck className="h-4 w-4" />
            )}
            Approve All ({drafts.length})
          </Button>
        </div>
      </div>

      <div className="space-y-3" data-testid="drafts-list">
        {drafts.map((tool) => (
          <div key={tool.id} className="flex items-start gap-3 rounded-xl border border-border/60 bg-card p-4 transition-colors" data-testid={`draft-${tool.id}`}>
            <div className="flex items-center pt-1">
              <input
                type="checkbox"
                checked={selectedIds.has(tool.id)}
                onChange={() => toggleSelect(tool.id)}
                className="rounded border-border"
                data-testid={`select-draft-${tool.id}`}
              />
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/10 text-primary font-bold">
              {tool.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-sm truncate">{tool.name}</h3>
                <Badge className={`text-xs ${getPricingColor(tool.pricing)}`}>{tool.pricing}</Badge>
                <Badge variant="outline" className="text-xs gap-1">
                  {getCategoryIcon(tool.categorySlug)}
                  <span className="capitalize">{tool.categorySlug.replace("-", " ")}</span>
                </Badge>
                {tool.affiliateUrl && (
                  <Badge variant="outline" className="text-xs gap-1 text-emerald-600">
                    <Link2 className="h-3 w-3" />Affiliate
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground line-clamp-1 mb-1.5">{tool.shortDescription}</p>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Globe className="h-3 w-3" />
                <a href={tool.websiteUrl} target="_blank" rel="noopener noreferrer" className="hover:text-foreground truncate max-w-[200px]">{tool.websiteUrl}</a>
                {tool.discoveredFrom && <span className="text-muted-foreground/50 ml-2">via "{tool.discoveredFrom}"</span>}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Button variant="ghost" size="sm" onClick={() => setEditingTool(tool)} className="h-8 w-8 p-0" data-testid={`edit-draft-${tool.id}`}>
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => publishMutation.mutate(tool.id)} disabled={publishMutation.isPending} className="h-8 w-8 p-0 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50" data-testid={`publish-draft-${tool.id}`}>
                <Check className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => deleteMutation.mutate(tool.id)} disabled={deleteMutation.isPending} className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10" data-testid={`delete-draft-${tool.id}`}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <Dialog open={!!editingTool} onOpenChange={(open) => !open && setEditingTool(null)}>
        {editingTool && (
          <EditToolDialog
            key={editingTool.id}
            tool={editingTool}
            categories={categories || []}
            onSave={(data) => updateMutation.mutate({ id: editingTool.id, data })}
            onClose={() => setEditingTool(null)}
            isPending={updateMutation.isPending}
          />
        )}
      </Dialog>
    </>
  );
}

function PublishedToolsList() {
  const { toast } = useToast();
  const [editingTool, setEditingTool] = useState<Tool | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const { data: publishedTools, isLoading } = useQuery<Tool[]>({ queryKey: ["/api/admin/published-tools"] });
  const { data: categories } = useQuery<Category[]>({ queryKey: ["/api/categories"] });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Tool> }) => {
      const res = await apiRequest("PATCH", `/api/admin/published-tools/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Tool updated!" });
      setEditingTool(null);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/published-tools"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tools"] });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update", description: error.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border/60 p-5">
            <div className="flex gap-4">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="flex-1"><Skeleton className="h-5 w-48 mb-2" /><Skeleton className="h-4 w-full" /></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  const filtered = (publishedTools || []).filter((t) =>
    !searchQuery || t.name.toLowerCase().includes(searchQuery.toLowerCase()) || t.categorySlug.includes(searchQuery.toLowerCase())
  );

  return (
    <>
      <div className="mb-4">
        <Input
          placeholder="Search published tools..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="max-w-sm"
          data-testid="search-published-tools"
        />
      </div>
      {filtered.length === 0 ? (
        <div className="text-center py-16 rounded-xl border border-dashed border-border/60" data-testid="no-published-tools">
          <Globe className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <h3 className="font-semibold mb-1">No published tools found</h3>
          <p className="text-sm text-muted-foreground">Published tools will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3" data-testid="published-tools-list">
          {filtered.map((tool) => (
            <div key={tool.id} className="flex items-start gap-4 rounded-xl border border-border/60 bg-card p-4 transition-colors" data-testid={`published-tool-${tool.id}`}>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/10 text-primary font-bold">
                {tool.logoUrl ? (
                  <img src={tool.logoUrl} alt={tool.name} className="h-7 w-7 rounded object-contain" />
                ) : (
                  tool.name.charAt(0)
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-sm truncate">{tool.name}</h3>
                  <Badge className={`text-xs ${getPricingColor(tool.pricing)}`}>{tool.pricing}</Badge>
                  <Badge variant="outline" className="text-xs gap-1">
                    {getCategoryIcon(tool.categorySlug)}
                    <span className="capitalize">{tool.categorySlug.replace("-", " ")}</span>
                  </Badge>
                  {tool.isFeatured && (
                    <Badge className="text-xs bg-amber-500/10 text-amber-600 border-amber-500/20 gap-1">
                      <Star className="h-3 w-3 fill-current" />Featured
                    </Badge>
                  )}
                  {tool.affiliateUrl && (
                    <Badge variant="outline" className="text-xs gap-1 text-emerald-600">
                      <Link2 className="h-3 w-3" />Affiliate
                    </Badge>
                  )}
                  {tool.screenshots && tool.screenshots.length > 0 && (
                    <Badge variant="outline" className="text-xs gap-1 text-blue-600">
                      <Image className="h-3 w-3" />{tool.screenshots.length}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-1">{tool.shortDescription}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setEditingTool(tool)} className="h-8 w-8 p-0 shrink-0" data-testid={`edit-published-${tool.id}`}>
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!editingTool} onOpenChange={(open) => !open && setEditingTool(null)}>
        {editingTool && (
          <EditToolDialog
            key={editingTool.id}
            tool={editingTool}
            categories={categories || []}
            onSave={(data) => updateMutation.mutate({ id: editingTool.id, data })}
            onClose={() => setEditingTool(null)}
            isPending={updateMutation.isPending}
            showFeatured
          />
        )}
      </Dialog>
    </>
  );
}

function EditToolDialog({ tool, categories, onSave, onClose, isPending, showFeatured }: {
  tool: Tool; categories: Category[]; onSave: (data: Partial<Tool>) => void; onClose: () => void; isPending: boolean; showFeatured?: boolean;
}) {
  const [name, setName] = useState(tool.name);
  const [shortDescription, setShortDescription] = useState(tool.shortDescription);
  const [description, setDescription] = useState(tool.description);
  const [websiteUrl, setWebsiteUrl] = useState(tool.websiteUrl);
  const [affiliateUrl, setAffiliateUrl] = useState(tool.affiliateUrl || "");
  const [logoUrl, setLogoUrl] = useState(tool.logoUrl || "");
  const [categorySlug, setCategorySlug] = useState(tool.categorySlug);
  const [pricing, setPricing] = useState(tool.pricing);
  const [platforms, setPlatforms] = useState(tool.platforms.join(", "));
  const [features, setFeatures] = useState(tool.features.join("\n"));
  const [useCases, setUseCases] = useState(tool.useCases.join(", "));
  const [screenshots, setScreenshots] = useState((tool.screenshots || []).join("\n"));
  const [isFeatured, setIsFeatured] = useState(tool.isFeatured);

  const handleSave = () => {
    const data: Partial<Tool> = {
      name, shortDescription, description, websiteUrl,
      affiliateUrl: affiliateUrl || null,
      logoUrl: logoUrl || null,
      categorySlug, pricing,
      platforms: platforms.split(",").map((p) => p.trim()).filter(Boolean),
      features: features.split("\n").map((f) => f.trim()).filter(Boolean),
      useCases: useCases.split(",").map((u) => u.trim()).filter(Boolean),
      screenshots: screenshots.split("\n").map((s) => s.trim()).filter(Boolean),
    };
    if (showFeatured) {
      data.isFeatured = isFeatured;
    }
    onSave(data);
  };

  return (
    <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
      <DialogHeader><DialogTitle>Edit Tool: {tool.name}</DialogTitle></DialogHeader>
      <div className="space-y-4 py-2">
        <div>
          <label className="text-sm font-medium mb-1 block">Name</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} data-testid="edit-name" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Short Description</label>
          <Input value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} data-testid="edit-short-desc" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Full Description</label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[100px]" data-testid="edit-description" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Logo URL</label>
          <Input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://..." data-testid="edit-logo-url" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Website URL</label>
          <Input value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} data-testid="edit-url" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Affiliate/Referral URL</label>
          <Input value={affiliateUrl} onChange={(e) => setAffiliateUrl(e.target.value)} placeholder="https://tool.com/?ref=yourid" data-testid="edit-affiliate-url" />
          <p className="text-xs text-muted-foreground mt-1">If set, "Visit Website" buttons will use this URL instead</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Category</label>
            <Select value={categorySlug} onValueChange={setCategorySlug}>
              <SelectTrigger data-testid="edit-category"><SelectValue /></SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (<SelectItem key={cat.slug} value={cat.slug}>{cat.name}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Pricing</label>
            <Select value={pricing} onValueChange={setPricing}>
              <SelectTrigger data-testid="edit-pricing"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Free">Free</SelectItem>
                <SelectItem value="Freemium">Freemium</SelectItem>
                <SelectItem value="Paid">Paid</SelectItem>
                <SelectItem value="Enterprise">Enterprise</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        {showFeatured && (
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isFeatured"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="rounded border-border"
              data-testid="edit-featured"
            />
            <label htmlFor="isFeatured" className="text-sm font-medium">Featured tool</label>
          </div>
        )}
        <div>
          <label className="text-sm font-medium mb-1 block">Platforms (comma-separated)</label>
          <Input value={platforms} onChange={(e) => setPlatforms(e.target.value)} placeholder="Web, iOS, Android, API" data-testid="edit-platforms" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Use Cases (comma-separated)</label>
          <Input value={useCases} onChange={(e) => setUseCases(e.target.value)} data-testid="edit-usecases" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Features (one per line)</label>
          <Textarea value={features} onChange={(e) => setFeatures(e.target.value)} className="min-h-[100px]" data-testid="edit-features" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Screenshots (one URL per line)</label>
          <Textarea value={screenshots} onChange={(e) => setScreenshots(e.target.value)} className="min-h-[80px]" placeholder="https://example.com/screenshot1.png&#10;https://example.com/screenshot2.png" data-testid="edit-screenshots" />
          <p className="text-xs text-muted-foreground mt-1">Add image URLs showing the tool's interface or output</p>
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} disabled={isPending} data-testid="save-edit">{isPending ? "Saving..." : "Save Changes"}</Button>
      </DialogFooter>
    </DialogContent>
  );
}

function CrawlLogs() {
  const { toast } = useToast();
  const [tick, setTick] = useState(0);
  const { data: status } = useQuery<CrawlStatusData>({
    queryKey: ["/api/admin/crawl-status"],
    refetchInterval: (query) => {
      const data = query.state.data as CrawlStatusData | undefined;
      if (data?.crawl.isRunning || data?.enrich.isRunning) return 2000;
      return 15000;
    },
  });

  const anyRunning = status?.crawl.isRunning || status?.enrich.isRunning;

  const { data: logs, isLoading } = useQuery<CrawlLog[]>({
    queryKey: ["/api/admin/logs"],
    refetchInterval: anyRunning ? 5000 : false,
  });

  useEffect(() => {
    if (!anyRunning) {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/logs"] });
      return;
    }
    const interval = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, [anyRunning]);

  const stopCrawlMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/crawl-stop");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Crawl stopping...", description: "Will finish current item then stop." });
    },
  });

  const stopEnrichMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/enrich-stop");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Enrichment stopping...", description: "Will finish current item then stop." });
    },
  });

  if (isLoading) {
    return (<div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => (<Skeleton key={i} className="h-16 w-full rounded-lg" />))}</div>);
  }

  if (!logs || logs.length === 0) {
    return (
      <div className="text-center py-16 rounded-xl border border-dashed border-border/60" data-testid="no-logs">
        <Clock className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
        <h3 className="font-semibold mb-1">No crawl history</h3>
        <p className="text-sm text-muted-foreground">Crawl logs will appear here after you run the crawler.</p>
      </div>
    );
  }

  const getRunningInfo = (log: CrawlLog) => {
    if (status?.crawl.isRunning && status.crawl.logId === log.id) return { type: "crawl" as const, ...status.crawl };
    if (status?.enrich.isRunning && status.enrich.logId === log.id) return { type: "enrich" as const, ...status.enrich };
    return null;
  };

  return (
    <div className="space-y-2" data-testid="crawl-logs">
      {logs.map((log) => {
        const running = getRunningInfo(log);
        return (
          <div key={log.id} className={`rounded-lg border bg-card p-3.5 ${running ? "border-primary/40" : "border-border/60"}`} data-testid={`log-${log.id}`}>
            <div className="flex items-center gap-4">
              <div className="shrink-0">
                {running ? <Loader2 className="h-5 w-5 text-primary animate-spin" /> :
                 log.status === "completed" ? <CheckCircle2 className="h-5 w-5 text-emerald-500" /> :
                 log.status === "stopped" ? <AlertTriangle className="h-5 w-5 text-orange-500" /> :
                 log.status === "failed" ? <XCircle className="h-5 w-5 text-destructive" /> :
                 <Clock className="h-5 w-5 text-muted-foreground" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium capitalize">{log.source.replace("-", " ")}</span>
                  <Badge variant={running ? "default" : "outline"} className="text-xs">{running ? "running" : log.status}</Badge>
                  {running && (
                    <>
                      <Badge variant="outline" className="text-xs">{formatElapsed(running.startedAt)}</Badge>
                      {running.total > 0 && (
                        <Badge variant="secondary" className="text-xs">
                          {running.processed} / {running.total} {running.type === "crawl" ? "queries" : "tools"}
                        </Badge>
                      )}
                    </>
                  )}
                </div>
                {running && running.currentItem ? (
                  <p className="text-xs text-primary mt-0.5 truncate">Processing: {running.currentItem}</p>
                ) : (
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Found {log.toolsFound} tools, added {log.toolsAdded} new
                    {log.error && ` — Error: ${log.error}`}
                  </p>
                )}
              </div>
              {running ? (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => running.type === "crawl" ? stopCrawlMutation.mutate() : stopEnrichMutation.mutate()}
                  disabled={running.type === "crawl" ? stopCrawlMutation.isPending : stopEnrichMutation.isPending}
                  className="gap-1 shrink-0"
                  data-testid={`stop-${running.type}-button`}
                >
                  <Square className="h-3 w-3" />Stop
                </Button>
              ) : (
                <span className="text-xs text-muted-foreground shrink-0">{log.createdAt ? new Date(log.createdAt).toLocaleString() : ""}</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ContentManager() {
  const { toast } = useToast();
  const [showPostForm, setShowPostForm] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);

  const { data: allPosts, isLoading } = useQuery<Post[]>({ queryKey: ["/api/admin/posts"] });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/admin/posts", data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Post created!" });
      setShowPostForm(false);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to create post", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/admin/posts/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Post updated!" });
      setEditingPost(null);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { await apiRequest("DELETE", `/api/admin/posts/${id}`); },
    onSuccess: () => {
      toast({ title: "Post deleted" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
    },
  });

  if (isLoading) {
    return (<div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => (<Skeleton key={i} className="h-16 w-full rounded-lg" />))}</div>);
  }

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={() => { setEditingPost(null); setShowPostForm(true); }} className="gap-2" data-testid="create-post-button">
          <Plus className="h-4 w-4" />New Post
        </Button>
      </div>

      {(!allPosts || allPosts.length === 0) ? (
        <div className="text-center py-16 rounded-xl border border-dashed border-border/60" data-testid="no-admin-posts">
          <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <h3 className="font-semibold mb-1">No posts yet</h3>
          <p className="text-sm text-muted-foreground">Create your first blog post, review, or news article.</p>
        </div>
      ) : (
        <div className="space-y-2" data-testid="admin-posts-list">
          {allPosts.map((post) => (
            <div key={post.id} className="flex items-center gap-4 rounded-lg border border-border/60 bg-card p-3.5" data-testid={`admin-post-${post.id}`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <h3 className="text-sm font-semibold truncate">{post.title}</h3>
                  <Badge variant="outline" className="text-xs capitalize">{post.type}</Badge>
                  <Badge variant={post.status === "published" ? "default" : "secondary"} className="text-xs">{post.status}</Badge>
                </div>
                <p className="text-xs text-muted-foreground truncate">{post.excerpt}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button variant="ghost" size="sm" onClick={() => { setEditingPost(post); setShowPostForm(true); }} className="h-8 w-8 p-0" data-testid={`edit-post-${post.id}`}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => deleteMutation.mutate(post.id)} className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10" data-testid={`delete-post-${post.id}`}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showPostForm} onOpenChange={(open) => { if (!open) { setShowPostForm(false); setEditingPost(null); } }}>
        {showPostForm && (
          <PostFormDialog
            key={editingPost?.id || "new"}
            post={editingPost}
            onSave={(data) => {
              if (editingPost) {
                updateMutation.mutate({ id: editingPost.id, data });
              } else {
                createMutation.mutate(data);
              }
            }}
            onClose={() => { setShowPostForm(false); setEditingPost(null); }}
            isPending={createMutation.isPending || updateMutation.isPending}
          />
        )}
      </Dialog>
    </>
  );
}

function PostFormDialog({ post, onSave, onClose, isPending }: {
  post: Post | null; onSave: (data: any) => void; onClose: () => void; isPending: boolean;
}) {
  const [title, setTitle] = useState(post?.title || "");
  const [slug, setSlug] = useState(post?.slug || "");
  const [excerpt, setExcerpt] = useState(post?.excerpt || "");
  const [content, setContent] = useState(post?.content || "");
  const [type, setType] = useState(post?.type || "article");
  const [coverImageUrl, setCoverImageUrl] = useState(post?.coverImageUrl || "");
  const [toolSlug, setToolSlug] = useState(post?.toolSlug || "");
  const [status, setStatus] = useState(post?.status || "draft");

  const handleSave = () => {
    onSave({
      title, slug, excerpt, content, type, status,
      coverImageUrl: coverImageUrl || null,
      toolSlug: toolSlug || null,
      publishedAt: status === "published" ? new Date().toISOString() : null,
    });
  };

  const autoSlug = () => {
    setSlug(title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60));
  };

  return (
    <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
      <DialogHeader><DialogTitle>{post ? "Edit Post" : "New Post"}</DialogTitle></DialogHeader>
      <div className="space-y-4 py-2">
        <div>
          <label className="text-sm font-medium mb-1 block">Title</label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} onBlur={() => !slug && autoSlug()} data-testid="post-title-input" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Slug</label>
          <Input value={slug} onChange={(e) => setSlug(e.target.value)} data-testid="post-slug-input" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Excerpt</label>
          <Input value={excerpt} onChange={(e) => setExcerpt(e.target.value)} placeholder="Brief summary of the post" data-testid="post-excerpt-input" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Type</label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger data-testid="post-type-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="article">Article</SelectItem>
                <SelectItem value="review">Review</SelectItem>
                <SelectItem value="news">News</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Status</label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger data-testid="post-status-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="published">Published</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Cover Image URL</label>
          <Input value={coverImageUrl} onChange={(e) => setCoverImageUrl(e.target.value)} placeholder="https://..." data-testid="post-cover-input" />
        </div>
        {type === "review" && (
          <div>
            <label className="text-sm font-medium mb-1 block">Related Tool Slug</label>
            <Input value={toolSlug} onChange={(e) => setToolSlug(e.target.value)} placeholder="e.g., chatgpt" data-testid="post-tool-slug-input" />
          </div>
        )}
        <div>
          <label className="text-sm font-medium mb-1 block">Content</label>
          <Textarea value={content} onChange={(e) => setContent(e.target.value)} className="min-h-[200px] font-mono text-sm" placeholder="Write your post content here. Use ## for headings, - for lists." data-testid="post-content-input" />
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} disabled={isPending} data-testid="save-post">{isPending ? "Saving..." : "Save"}</Button>
      </DialogFooter>
    </DialogContent>
  );
}

function ProductsManager() {
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<DigitalProduct | null>(null);

  const { data: allProducts, isLoading } = useQuery<DigitalProduct[]>({ queryKey: ["/api/admin/products"] });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/admin/products", data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Product created!" });
      setShowForm(false);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to create product", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/admin/products/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Product updated!" });
      setEditingProduct(null);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { await apiRequest("DELETE", `/api/admin/products/${id}`); },
    onSuccess: () => {
      toast({ title: "Product deleted" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
    },
  });

  if (isLoading) {
    return (<div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => (<Skeleton key={i} className="h-16 w-full rounded-lg" />))}</div>);
  }

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button onClick={() => { setEditingProduct(null); setShowForm(true); }} className="gap-2" data-testid="create-product-button">
          <Plus className="h-4 w-4" />New Product
        </Button>
      </div>

      {(!allProducts || allProducts.length === 0) ? (
        <div className="text-center py-16 rounded-xl border border-dashed border-border/60" data-testid="no-admin-products">
          <Package className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <h3 className="font-semibold mb-1">No products yet</h3>
          <p className="text-sm text-muted-foreground">Add digital products to sell.</p>
        </div>
      ) : (
        <div className="space-y-2" data-testid="admin-products-list">
          {allProducts.map((product) => (
            <div key={product.id} className="flex items-center gap-4 rounded-lg border border-border/60 bg-card p-3.5" data-testid={`admin-product-${product.id}`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <h3 className="text-sm font-semibold truncate">{product.title}</h3>
                  <Badge variant="outline" className="text-xs">{product.price}</Badge>
                  <Badge variant={product.status === "published" ? "default" : "secondary"} className="text-xs">{product.status}</Badge>
                </div>
                <p className="text-xs text-muted-foreground truncate">{product.shortDescription}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button variant="ghost" size="sm" onClick={() => { setEditingProduct(product); setShowForm(true); }} className="h-8 w-8 p-0" data-testid={`edit-product-${product.id}`}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => deleteMutation.mutate(product.id)} className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10" data-testid={`delete-product-${product.id}`}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={(open) => { if (!open) { setShowForm(false); setEditingProduct(null); } }}>
        {showForm && (
          <ProductFormDialog
            key={editingProduct?.id || "new"}
            product={editingProduct}
            onSave={(data) => {
              if (editingProduct) {
                updateMutation.mutate({ id: editingProduct.id, data });
              } else {
                createMutation.mutate(data);
              }
            }}
            onClose={() => { setShowForm(false); setEditingProduct(null); }}
            isPending={createMutation.isPending || updateMutation.isPending}
          />
        )}
      </Dialog>
    </>
  );
}

function ProductFormDialog({ product, onSave, onClose, isPending }: {
  product: DigitalProduct | null; onSave: (data: any) => void; onClose: () => void; isPending: boolean;
}) {
  const [title, setTitle] = useState(product?.title || "");
  const [shortDescription, setShortDescription] = useState(product?.shortDescription || "");
  const [description, setDescription] = useState(product?.description || "");
  const [price, setPrice] = useState(product?.price || "");
  const [saleUrl, setSaleUrl] = useState(product?.saleUrl || "");
  const [coverImageUrl, setCoverImageUrl] = useState(product?.coverImageUrl || "");
  const [status, setStatus] = useState(product?.status || "draft");

  const handleSave = () => {
    onSave({
      title, shortDescription, description, price, saleUrl, status,
      coverImageUrl: coverImageUrl || null,
    });
  };

  return (
    <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
      <DialogHeader><DialogTitle>{product ? "Edit Product" : "New Product"}</DialogTitle></DialogHeader>
      <div className="space-y-4 py-2">
        <div>
          <label className="text-sm font-medium mb-1 block">Title</label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} data-testid="product-title-input" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Short Description</label>
          <Input value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} data-testid="product-short-desc-input" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Description</label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[100px]" data-testid="product-description-input" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Price</label>
            <Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="$29.99" data-testid="product-price-input" />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Status</label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger data-testid="product-status-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="published">Published</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Sale URL</label>
          <Input value={saleUrl} onChange={(e) => setSaleUrl(e.target.value)} placeholder="https://..." data-testid="product-sale-url-input" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Cover Image URL</label>
          <Input value={coverImageUrl} onChange={(e) => setCoverImageUrl(e.target.value)} placeholder="https://..." data-testid="product-cover-input" />
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} disabled={isPending} data-testid="save-product">{isPending ? "Saving..." : "Save"}</Button>
      </DialogFooter>
    </DialogContent>
  );
}

function ReviewsManager() {
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [filterSource, setFilterSource] = useState<string>("all");

  const { data: allReviews, isLoading } = useQuery<Review[]>({ queryKey: ["/api/admin/reviews"] });
  const { data: publishedTools } = useQuery<Tool[]>({ queryKey: ["/api/admin/published-tools"] });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/admin/reviews", data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Review added!" });
      setShowForm(false);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reviews"] });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to add review", description: error.message, variant: "destructive" });
    },
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/admin/reviews/${id}/approve`);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Review approved" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reviews"] });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/admin/reviews/${id}/reject`);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Review rejected" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reviews"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => { await apiRequest("DELETE", `/api/admin/reviews/${id}`); },
    onSuccess: () => {
      toast({ title: "Review deleted" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reviews"] });
    },
  });

  if (isLoading) {
    return (<div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => (<Skeleton key={i} className="h-16 w-full rounded-lg" />))}</div>);
  }

  const filtered = (allReviews || []).filter((r) =>
    filterSource === "all" || r.source === filterSource
  );

  const pendingCount = (allReviews || []).filter((r) => r.status === "pending").length;

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Select value={filterSource} onValueChange={setFilterSource}>
            <SelectTrigger className="w-[160px]" data-testid="review-filter">
              <SelectValue placeholder="Filter by source" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sources</SelectItem>
              <SelectItem value="community">Community</SelectItem>
              <SelectItem value="organic">Organic</SelectItem>
            </SelectContent>
          </Select>
          {pendingCount > 0 && (
            <Badge variant="secondary" className="text-xs">{pendingCount} pending</Badge>
          )}
        </div>
        <Button onClick={() => setShowForm(true)} className="gap-2" data-testid="add-organic-review-button">
          <Plus className="h-4 w-4" />Add Organic Review
        </Button>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 rounded-xl border border-dashed border-border/60" data-testid="no-reviews">
          <MessageSquare className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <h3 className="font-semibold mb-1">No reviews yet</h3>
          <p className="text-sm text-muted-foreground">Community reviews will appear here for moderation. You can also add organic reviews collected from other sources.</p>
        </div>
      ) : (
        <div className="space-y-2" data-testid="admin-reviews-list">
          {filtered.map((review) => (
            <div key={review.id} className="rounded-lg border border-border/60 bg-card p-4" data-testid={`admin-review-${review.id}`}>
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-sm font-semibold">{review.authorName}</span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`h-3.5 w-3.5 ${i < review.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}`} />
                      ))}
                    </div>
                    <Badge variant="outline" className="text-xs">{review.toolSlug}</Badge>
                    <Badge variant={review.source === "organic" ? "default" : "secondary"} className="text-xs capitalize">{review.source}</Badge>
                    <Badge variant={
                      review.status === "approved" ? "default" :
                      review.status === "rejected" ? "destructive" : "secondary"
                    } className="text-xs">{review.status}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">{review.content}</p>
                  {review.sourceUrl && (
                    <a href={review.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline mt-1 inline-block">Source link</a>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {review.status === "pending" && (
                    <>
                      <Button variant="ghost" size="sm" onClick={() => approveMutation.mutate(review.id)} className="h-8 w-8 p-0 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50" data-testid={`approve-review-${review.id}`}>
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => rejectMutation.mutate(review.id)} className="h-8 w-8 p-0 text-amber-600 hover:text-amber-700 hover:bg-amber-50" data-testid={`reject-review-${review.id}`}>
                        <XCircle className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => deleteMutation.mutate(review.id)} className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10" data-testid={`delete-review-${review.id}`}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={(open) => { if (!open) setShowForm(false); }}>
        {showForm && (
          <OrganicReviewDialog
            tools={publishedTools || []}
            onSave={(data) => createMutation.mutate(data)}
            onClose={() => setShowForm(false)}
            isPending={createMutation.isPending}
          />
        )}
      </Dialog>
    </>
  );
}

function OrganicReviewDialog({ tools, onSave, onClose, isPending }: {
  tools: Tool[]; onSave: (data: any) => void; onClose: () => void; isPending: boolean;
}) {
  const [toolSlug, setToolSlug] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [rating, setRating] = useState("5");
  const [content, setContent] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");

  const handleSave = () => {
    onSave({
      toolSlug,
      authorName,
      rating: parseInt(rating),
      content,
      source: "organic",
      sourceUrl: sourceUrl || null,
      status: "approved",
    });
  };

  return (
    <DialogContent className="max-w-lg">
      <DialogHeader><DialogTitle>Add Organic Review</DialogTitle></DialogHeader>
      <div className="space-y-4 py-2">
        <div>
          <label className="text-sm font-medium mb-1 block">Tool</label>
          <Select value={toolSlug} onValueChange={setToolSlug}>
            <SelectTrigger data-testid="review-tool-select"><SelectValue placeholder="Select a tool" /></SelectTrigger>
            <SelectContent>
              {tools.map((tool) => (
                <SelectItem key={tool.slug} value={tool.slug}>{tool.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Reviewer Name</label>
          <Input value={authorName} onChange={(e) => setAuthorName(e.target.value)} placeholder="John D." data-testid="review-author-input" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Rating</label>
          <Select value={rating} onValueChange={setRating}>
            <SelectTrigger data-testid="review-rating-select"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5 Stars</SelectItem>
              <SelectItem value="4">4 Stars</SelectItem>
              <SelectItem value="3">3 Stars</SelectItem>
              <SelectItem value="2">2 Stars</SelectItem>
              <SelectItem value="1">1 Star</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Review Content</label>
          <Textarea value={content} onChange={(e) => setContent(e.target.value)} className="min-h-[100px]" placeholder="What did they say about this tool?" data-testid="review-content-input" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Source URL (optional)</label>
          <Input value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://g2.com/review/..." data-testid="review-source-url-input" />
          <p className="text-xs text-muted-foreground mt-1">Link to the original review (G2, Capterra, Twitter, etc.)</p>
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} disabled={isPending || !toolSlug || !authorName || !content} data-testid="save-review">{isPending ? "Saving..." : "Add Review"}</Button>
      </DialogFooter>
    </DialogContent>
  );
}

function SubmissionsManager() {
  const { toast } = useToast();
  const { data: submissions, isLoading } = useQuery<Submission[]>({ queryKey: ["/api/admin/submissions"] });

  const pendingSubmissions = submissions?.filter(s => s.status === "pending") || [];
  const processedSubmissions = submissions?.filter(s => s.status !== "pending") || [];

  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/admin/submissions/${id}/approve`);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Submission approved", description: "A draft tool has been created. Check the Draft Tools tab." });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/submissions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/drafts"] });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to approve", description: error.message, variant: "destructive" });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/admin/submissions/${id}`, { status: "rejected" });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Submission rejected" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/submissions"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/submissions/${id}`);
    },
    onSuccess: () => {
      toast({ title: "Submission deleted" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/submissions"] });
    },
  });

  if (isLoading) {
    return <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-lg" />)}</div>;
  }

  return (
    <div className="space-y-6" data-testid="submissions-manager">
      <div>
        <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
          <Inbox className="h-4 w-4" />
          Pending Submissions ({pendingSubmissions.length})
        </h3>
        {pendingSubmissions.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">No pending submissions.</p>
        ) : (
          <div className="space-y-3">
            {pendingSubmissions.map((sub) => (
              <div key={sub.id} className="rounded-lg border border-border/60 bg-card p-4" data-testid={`submission-${sub.id}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-sm">{sub.toolName}</span>
                      <Badge variant="outline" className="text-xs">{sub.category}</Badge>
                      <Badge variant="secondary" className="text-xs">{sub.pricing}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{sub.description}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <a href={sub.websiteUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-primary">
                        <ExternalLink className="h-3 w-3" />
                        {sub.websiteUrl}
                      </a>
                      {sub.submitterEmail && <span>· {sub.submitterEmail}</span>}
                      <span>· {new Date(sub.createdAt!).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button size="sm" variant="default" onClick={() => approveMutation.mutate(sub.id)} disabled={approveMutation.isPending} className="gap-1" data-testid={`approve-submission-${sub.id}`}>
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => rejectMutation.mutate(sub.id)} disabled={rejectMutation.isPending} data-testid={`reject-submission-${sub.id}`}>
                      <XCircle className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => deleteMutation.mutate(sub.id)} disabled={deleteMutation.isPending} data-testid={`delete-submission-${sub.id}`}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {processedSubmissions.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold mb-3 text-muted-foreground">Processed ({processedSubmissions.length})</h3>
          <div className="space-y-2">
            {processedSubmissions.map((sub) => (
              <div key={sub.id} className="rounded-lg border border-border/40 bg-muted/30 p-3 flex items-center justify-between" data-testid={`submission-processed-${sub.id}`}>
                <div className="flex items-center gap-2">
                  <span className="text-sm">{sub.toolName}</span>
                  <Badge variant={sub.status === "approved" ? "default" : "destructive"} className="text-xs capitalize">{sub.status}</Badge>
                </div>
                <Button size="sm" variant="ghost" onClick={() => deleteMutation.mutate(sub.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Admin() {
  usePageMeta({
    title: "Admin Dashboard - AI Tools Directory",
    description: "Manage tools, content, reviews, and crawler.",
  });

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold tracking-tight" data-testid="admin-title">Admin Dashboard</h1>
              <p className="text-muted-foreground text-sm mt-1">Manage tools, content, reviews, and crawler.</p>
            </div>
            <div className="flex items-start gap-3">
              <BackfillButton />
              <CrawlButton />
            </div>
          </div>

          <Tabs defaultValue="drafts" className="space-y-6">
            <TabsList className="grid grid-cols-8 w-full" data-testid="admin-tabs">
              <TabsTrigger value="submissions" data-testid="tab-submissions">Submissions</TabsTrigger>
              <TabsTrigger value="drafts" data-testid="tab-drafts">Draft Tools</TabsTrigger>
              <TabsTrigger value="published" data-testid="tab-published">Published Tools</TabsTrigger>
              <TabsTrigger value="content" data-testid="tab-content">Content</TabsTrigger>
              <TabsTrigger value="products" data-testid="tab-products">Products</TabsTrigger>
              <TabsTrigger value="reviews" data-testid="tab-reviews">Reviews</TabsTrigger>
              <TabsTrigger value="emails" data-testid="tab-emails">Emails</TabsTrigger>
              <TabsTrigger value="logs" data-testid="tab-logs">Crawl History</TabsTrigger>
            </TabsList>

            <TabsContent value="submissions"><SubmissionsManager /></TabsContent>
            <TabsContent value="drafts"><DraftsList /></TabsContent>
            <TabsContent value="published"><PublishedToolsList /></TabsContent>
            <TabsContent value="content"><ContentManager /></TabsContent>
            <TabsContent value="products"><ProductsManager /></TabsContent>
            <TabsContent value="reviews"><ReviewsManager /></TabsContent>
            <TabsContent value="emails"><EmailsList /></TabsContent>
            <TabsContent value="logs"><CrawlLogs /></TabsContent>
          </Tabs>
        </div>
      </main>
      <Footer />
    </div>
  );
}

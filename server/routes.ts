import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertSubmissionSchema, insertToolSchema, insertPostSchema, insertDigitalProductSchema, insertReviewSchema } from "@shared/schema";
import { scrapeWebsite } from "./scraper";
import { sendThankYouForReview, sendSubmissionApproved } from "./email";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get("/api/categories", async (_req, res) => {
    try {
      const cats = await storage.getCategories();
      res.json(cats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  app.get("/api/tools", async (req, res) => {
    try {
      const featured = req.query.featured;
      if (featured === "true") {
        const featuredTools = await storage.getFeaturedTools();
        return res.json(featuredTools);
      }
      const allTools = await storage.getTools();
      res.json(allTools);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch tools" });
    }
  });

  app.get("/api/tools/:slug", async (req, res) => {
    try {
      const tool = await storage.getToolBySlug(req.params.slug);
      if (!tool) {
        return res.status(404).json({ message: "Tool not found" });
      }
      res.json(tool);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch tool" });
    }
  });

  app.post("/api/submissions", async (req, res) => {
    try {
      const parsed = insertSubmissionSchema.parse(req.body);
      const submission = await storage.createSubmission(parsed);
      res.status(201).json(submission);
    } catch (error: any) {
      if (error?.issues) {
        return res.status(400).json({ message: "Invalid submission data", errors: error.issues });
      }
      res.status(500).json({ message: "Failed to create submission" });
    }
  });

  app.get("/api/posts", async (req, res) => {
    try {
      const type = req.query.type as string | undefined;
      const postsList = await storage.getPublishedPosts(type);
      res.json(postsList);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch posts" });
    }
  });

  app.get("/api/posts/:slug", async (req, res) => {
    try {
      const post = await storage.getPostBySlug(req.params.slug);
      if (!post) {
        return res.status(404).json({ message: "Post not found" });
      }
      res.json(post);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch post" });
    }
  });

  app.get("/api/products", async (_req, res) => {
    try {
      const productsList = await storage.getPublishedProducts();
      res.json(productsList);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get("/api/reviews/:toolSlug", async (req, res) => {
    try {
      const toolReviews = await storage.getApprovedReviews(req.params.toolSlug);
      res.json(toolReviews);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch reviews" });
    }
  });

  app.post("/api/reviews", async (req, res) => {
    try {
      const parsed = insertReviewSchema.parse(req.body);
      if (parsed.rating < 1 || parsed.rating > 5) {
        return res.status(400).json({ message: "Rating must be between 1 and 5" });
      }
      parsed.source = "community";
      parsed.sourceUrl = null;
      const review = await storage.createReview(parsed);
      res.status(201).json(review);
      if (parsed.authorEmail) {
        const tool = await storage.getToolBySlug(parsed.toolSlug);
        sendThankYouForReview(parsed.authorEmail, tool?.name ?? parsed.toolSlug).catch(() => {});
      }
    } catch (error: any) {
      if (error?.issues) {
        return res.status(400).json({ message: "Invalid review data", errors: error.issues });
      }
      res.status(500).json({ message: "Failed to submit review" });
    }
  });

  app.get("/api/admin/crawl-status", async (_req, res) => {
    try {
      const { crawlStatus } = await import("./crawler");
      const { enrichStatus } = await import("./enrichment-crawler");
      res.json({
        crawl: {
          isRunning: crawlStatus.isRunning,
          startedAt: crawlStatus.startedAt,
          currentItem: crawlStatus.currentItem,
          processed: crawlStatus.processed,
          total: crawlStatus.total,
          logId: crawlStatus.logId,
        },
        enrich: {
          isRunning: enrichStatus.isRunning,
          startedAt: enrichStatus.startedAt,
          currentItem: enrichStatus.currentItem,
          processed: enrichStatus.processed,
          total: enrichStatus.total,
          logId: enrichStatus.logId,
        },
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to get crawl status" });
    }
  });

  app.post("/api/admin/crawl", async (_req, res) => {
    try {
      const { runCrawl, crawlStatus } = await import("./crawler");
      if (crawlStatus.isRunning) {
        return res.status(409).json({ message: "A crawl is already running" });
      }
      res.json({ message: "Crawl started", status: "running" });
      runCrawl().catch((err) => console.error("Background crawl error:", err));
    } catch (error: any) {
      res.status(500).json({ message: "Failed to start crawl" });
    }
  });

  app.post("/api/admin/crawl-sync", async (_req, res) => {
    try {
      const { runCrawl } = await import("./crawler");
      const result = await runCrawl();
      res.json(result);
    } catch (error: any) {
      if (error?.message?.includes("already running")) {
        return res.status(409).json({ message: "A crawl is already running" });
      }
      res.status(500).json({ message: "Failed to run crawl" });
    }
  });

  app.post("/api/admin/crawl-stop", async (_req, res) => {
    try {
      const { stopCrawl, crawlStatus } = await import("./crawler");
      if (!crawlStatus.isRunning) {
        return res.json({ message: "No crawl is running" });
      }
      stopCrawl();
      res.json({ message: "Crawl stop requested" });
    } catch (error) {
      res.status(500).json({ message: "Failed to stop crawl" });
    }
  });

  app.post("/api/admin/enrich", async (_req, res) => {
    try {
      const { runEnrichmentCrawl, enrichStatus } = await import("./enrichment-crawler");
      if (enrichStatus.isRunning) {
        return res.status(409).json({ message: "Enrichment is already running" });
      }
      res.json({ message: "Enrichment crawler started", status: "running" });
      runEnrichmentCrawl().catch((err) => console.error("Enrichment crawl error:", err));
    } catch (error: any) {
      res.status(500).json({ message: "Failed to start enrichment crawler" });
    }
  });

  app.post("/api/admin/enrich-sync", async (_req, res) => {
    try {
      const { runEnrichmentCrawl } = await import("./enrichment-crawler");
      const result = await runEnrichmentCrawl();
      res.json(result);
    } catch (error: any) {
      if (error?.message?.includes("already running")) {
        return res.status(409).json({ message: "Enrichment is already running" });
      }
      res.status(500).json({ message: "Failed to run enrichment crawler" });
    }
  });

  app.post("/api/admin/enrich-stop", async (_req, res) => {
    try {
      const { stopEnrichment, enrichStatus } = await import("./enrichment-crawler");
      if (!enrichStatus.isRunning) {
        return res.json({ message: "No enrichment is running" });
      }
      stopEnrichment();
      res.json({ message: "Enrichment stop requested" });
    } catch (error) {
      res.status(500).json({ message: "Failed to stop enrichment" });
    }
  });

  app.get("/api/admin/submissions", async (_req, res) => {
    try {
      const subs = await storage.getSubmissions();
      res.json(subs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch submissions" });
    }
  });

  app.post("/api/admin/submissions/:id/approve", async (req, res) => {
    try {
      const subs = await storage.getSubmissions();
      const sub = subs.find(s => s.id === req.params.id);
      if (!sub) {
        return res.status(404).json({ message: "Submission not found" });
      }
      if (sub.status !== "pending") {
        return res.status(400).json({ message: "Submission has already been processed" });
      }
      const slug = sub.toolName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      let finalSlug = slug;
      let counter = 1;
      while (await storage.toolExistsBySlug(finalSlug)) {
        finalSlug = `${slug}-${counter++}`;
      }
      const tool = await storage.createTool({
        name: sub.toolName,
        slug: finalSlug,
        shortDescription: sub.description.slice(0, 150),
        description: sub.description,
        websiteUrl: sub.websiteUrl,
        categorySlug: sub.category,
        pricing: sub.pricing,
        platforms: ["Web"],
        useCases: [],
        features: [],
        status: "draft",
      });
      await storage.updateSubmissionStatus(req.params.id, "approved");
      res.json({ tool, submission: { ...sub, status: "approved" } });
      if (sub.submitterEmail) {
        sendSubmissionApproved(sub.submitterEmail, sub.toolName).catch(() => {});
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to approve submission" });
    }
  });

  app.patch("/api/admin/submissions/:id", async (req, res) => {
    try {
      const { status } = req.body;
      if (!["approved", "rejected"].includes(status)) {
        return res.status(400).json({ message: "Status must be approved or rejected" });
      }
      const updated = await storage.updateSubmissionStatus(req.params.id, status);
      if (!updated) {
        return res.status(404).json({ message: "Submission not found" });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update submission" });
    }
  });

  app.delete("/api/admin/submissions/:id", async (req, res) => {
    try {
      await storage.deleteSubmission(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete submission" });
    }
  });

  app.get("/api/admin/drafts", async (_req, res) => {
    try {
      const drafts = await storage.getDraftTools();
      res.json(drafts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch drafts" });
    }
  });

  app.patch("/api/admin/drafts/:id", async (req, res) => {
    try {
      const allowedFields = insertToolSchema.partial().pick({
        name: true,
        shortDescription: true,
        description: true,
        websiteUrl: true,
        affiliateUrl: true,
        screenshots: true,
        categorySlug: true,
        pricing: true,
        platforms: true,
        useCases: true,
        features: true,
        logoUrl: true,
      });
      const parsed = allowedFields.parse(req.body);
      const updated = await storage.updateTool(req.params.id, parsed);
      if (!updated) {
        return res.status(404).json({ message: "Draft not found" });
      }
      res.json(updated);
    } catch (error: any) {
      if (error?.issues) {
        return res.status(400).json({ message: "Invalid data", errors: error.issues });
      }
      res.status(500).json({ message: "Failed to update draft" });
    }
  });

  app.post("/api/admin/drafts/bulk-publish", async (req, res) => {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ message: "ids array is required" });
      }
      const uniqueIds = [...new Set(ids.filter((id: any) => typeof id === "string"))];
      const published = await storage.bulkPublishTools(uniqueIds);
      res.json({ published, total: uniqueIds.length });
    } catch (error) {
      res.status(500).json({ message: "Failed to bulk publish" });
    }
  });

  app.post("/api/admin/drafts/:id/publish", async (req, res) => {
    try {
      const published = await storage.publishTool(req.params.id);
      if (!published) {
        return res.status(404).json({ message: "Draft not found" });
      }
      res.json(published);
    } catch (error) {
      res.status(500).json({ message: "Failed to publish draft" });
    }
  });

  app.delete("/api/admin/drafts/:id", async (req, res) => {
    try {
      await storage.deleteTool(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete draft" });
    }
  });

  app.get("/api/admin/published-tools", async (_req, res) => {
    try {
      const publishedTools = await storage.getPublishedTools();
      res.json(publishedTools);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch published tools" });
    }
  });

  app.patch("/api/admin/published-tools/:id", async (req, res) => {
    try {
      const allowedFields = insertToolSchema.partial().pick({
        name: true,
        shortDescription: true,
        description: true,
        websiteUrl: true,
        affiliateUrl: true,
        screenshots: true,
        categorySlug: true,
        pricing: true,
        platforms: true,
        useCases: true,
        features: true,
        logoUrl: true,
        isFeatured: true,
      });
      const parsed = allowedFields.parse(req.body);
      const updated = await storage.updatePublishedTool(req.params.id, parsed);
      if (!updated) {
        return res.status(404).json({ message: "Published tool not found" });
      }
      res.json(updated);
    } catch (error: any) {
      if (error?.issues) {
        return res.status(400).json({ message: "Invalid data", errors: error.issues });
      }
      res.status(500).json({ message: "Failed to update tool" });
    }
  });

  app.get("/api/admin/logs", async (_req, res) => {
    try {
      const logs = await storage.getCrawlLogs();
      res.json(logs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch crawl logs" });
    }
  });

  app.get("/api/admin/posts", async (_req, res) => {
    try {
      const allPosts = await storage.getAllPosts();
      res.json(allPosts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch posts" });
    }
  });

  app.post("/api/admin/posts", async (req, res) => {
    try {
      const body = { ...req.body };
      if (body.publishedAt) body.publishedAt = new Date(body.publishedAt);
      if (body.status === "published" && !body.publishedAt) body.publishedAt = new Date();
      const parsed = insertPostSchema.parse(body);
      const post = await storage.createPost(parsed);
      res.status(201).json(post);
    } catch (error: any) {
      if (error?.issues) {
        return res.status(400).json({ message: "Invalid post data", errors: error.issues });
      }
      res.status(500).json({ message: "Failed to create post" });
    }
  });

  app.patch("/api/admin/posts/:id", async (req, res) => {
    try {
      const body = { ...req.body };
      if (body.publishedAt) body.publishedAt = new Date(body.publishedAt);
      if (body.status === "published" && !body.publishedAt) body.publishedAt = new Date();
      const allowedFields = insertPostSchema.partial();
      const parsed = allowedFields.parse(body);
      const updated = await storage.updatePost(req.params.id, parsed);
      if (!updated) {
        return res.status(404).json({ message: "Post not found" });
      }
      res.json(updated);
    } catch (error: any) {
      if (error?.issues) {
        return res.status(400).json({ message: "Invalid data", errors: error.issues });
      }
      res.status(500).json({ message: "Failed to update post" });
    }
  });

  app.delete("/api/admin/posts/:id", async (req, res) => {
    try {
      await storage.deletePost(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete post" });
    }
  });

  app.get("/api/admin/products", async (_req, res) => {
    try {
      const allProducts = await storage.getAllProducts();
      res.json(allProducts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.post("/api/admin/products", async (req, res) => {
    try {
      const parsed = insertDigitalProductSchema.parse(req.body);
      const product = await storage.createProduct(parsed);
      res.status(201).json(product);
    } catch (error: any) {
      if (error?.issues) {
        return res.status(400).json({ message: "Invalid product data", errors: error.issues });
      }
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  app.patch("/api/admin/products/:id", async (req, res) => {
    try {
      const allowedFields = insertDigitalProductSchema.partial();
      const parsed = allowedFields.parse(req.body);
      const updated = await storage.updateProduct(req.params.id, parsed);
      if (!updated) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(updated);
    } catch (error: any) {
      if (error?.issues) {
        return res.status(400).json({ message: "Invalid data", errors: error.issues });
      }
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  app.delete("/api/admin/products/:id", async (req, res) => {
    try {
      await storage.deleteProduct(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  app.get("/api/admin/reviews", async (_req, res) => {
    try {
      const allReviews = await storage.getAllReviews();
      res.json(allReviews);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch reviews" });
    }
  });

  app.post("/api/admin/reviews", async (req, res) => {
    try {
      const body = { ...req.body };
      if (body.status === undefined) body.status = "approved";
      const parsed = insertReviewSchema.parse(body);
      if (parsed.rating < 1 || parsed.rating > 5) {
        return res.status(400).json({ message: "Rating must be between 1 and 5" });
      }
      const review = await storage.createReview({ ...parsed });
      if (body.status === "approved") {
        await storage.updateReviewStatus(review.id, "approved");
      }
      const final = body.status === "approved"
        ? { ...review, status: "approved" }
        : review;
      res.status(201).json(final);
    } catch (error: any) {
      if (error?.issues) {
        return res.status(400).json({ message: "Invalid review data", errors: error.issues });
      }
      res.status(500).json({ message: "Failed to create review" });
    }
  });

  app.patch("/api/admin/reviews/:id/approve", async (req, res) => {
    try {
      const updated = await storage.updateReviewStatus(req.params.id, "approved");
      if (!updated) {
        return res.status(404).json({ message: "Review not found" });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to approve review" });
    }
  });

  app.patch("/api/admin/reviews/:id/reject", async (req, res) => {
    try {
      const updated = await storage.updateReviewStatus(req.params.id, "rejected");
      if (!updated) {
        return res.status(404).json({ message: "Review not found" });
      }
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to reject review" });
    }
  });

  app.delete("/api/admin/reviews/:id", async (req, res) => {
    try {
      await storage.deleteReview(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete review" });
    }
  });

  app.get("/api/admin/emails", async (_req, res) => {
    try {
      const emails = await storage.getEmailList();
      res.json(emails);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch email list" });
    }
  });

  app.get("/api/admin/emails/export.csv", async (_req, res) => {
    try {
      const emails = await storage.getEmailList();
      const header = "Email,Source,Tool/Submission,Date\n";
      const rows = emails.map(e => {
        const date = e.createdAt ? new Date(e.createdAt).toISOString().split("T")[0] : "";
        const name = `"${e.name.replace(/"/g, '""')}"`;
        return `${e.email},${e.source},${name},${date}`;
      }).join("\n");
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", `attachment; filename="emails-${new Date().toISOString().split("T")[0]}.csv"`);
      res.send(header + rows);
    } catch (error) {
      res.status(500).json({ message: "Failed to export emails" });
    }
  });

  app.get("/api/admin/test-scrape", async (req, res) => {
    const url = req.query.url as string;
    if (!url) return res.status(400).json({ message: "url query param required" });
    try {
      const result = await scrapeWebsite(url);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: error?.message || "Scrape failed" });
    }
  });

  const backfillState = {
    isRunning: false,
    processed: 0,
    total: 0,
    updated: 0,
    failed: 0,
    currentTool: "",
  };

  app.get("/api/admin/backfill-status", (_req, res) => {
    res.json({ ...backfillState });
  });

  app.post("/api/admin/backfill-scrape", async (req, res) => {
    if (backfillState.isRunning) {
      return res.status(409).json({ message: "Backfill already running" });
    }
    backfillState.isRunning = true;
    backfillState.processed = 0;
    backfillState.total = 0;
    backfillState.updated = 0;
    backfillState.failed = 0;
    backfillState.currentTool = "Loading tools...";

    res.json({ message: "Backfill started" });

    (async () => {
      try {
        const publishedTools = await storage.getPublishedTools();
        const isClearbitLogo = (url: string | null) =>
          !!url && url.includes("logo.clearbit.com");
        const toProcess = publishedTools.filter(
          t => !t.logoUrl || isClearbitLogo(t.logoUrl) || !t.screenshots || t.screenshots.length === 0
        );
        backfillState.total = toProcess.length;

        for (const tool of toProcess) {
          backfillState.currentTool = tool.name;
          try {
            const scraped = await scrapeWebsite(tool.websiteUrl);
            const updates: Record<string, any> = {};
            if ((!tool.logoUrl || isClearbitLogo(tool.logoUrl)) && scraped.logoUrl) {
              updates.logoUrl = scraped.logoUrl;
            }
            if (!tool.screenshots || tool.screenshots.length === 0) {
              updates.screenshots = [`https://image.thum.io/get/width/1280/crop/800/${tool.websiteUrl}`];
            }
            if (Object.keys(updates).length > 0) {
              await storage.updatePublishedTool(tool.id, updates);
              backfillState.updated++;
            }
          } catch {
            backfillState.failed++;
          }
          backfillState.processed++;
          await new Promise(r => setTimeout(r, 500));
        }
      } catch (err) {
        console.error("Backfill error:", err);
      } finally {
        backfillState.isRunning = false;
        backfillState.currentTool = "";
      }
    })();
  });

  return httpServer;
}

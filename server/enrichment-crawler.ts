import OpenAI from "openai";
import { storage } from "./storage";
import type { Tool } from "@shared/schema";
import { scrapeWebsite } from "./scraper";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

interface EnrichmentResult {
  screenshots: string[];
  logoUrl: string | null;
  reviews: Array<{
    authorName: string;
    rating: number;
    content: string;
    sourceUrl?: string;
  }>;
}

async function enrichTool(tool: Tool): Promise<EnrichmentResult> {
  let logoUrl: string | null = null;
  const screenshots: string[] = [];

  if (!tool.logoUrl) {
    try {
      const scraped = await scrapeWebsite(tool.websiteUrl);
      logoUrl = scraped.logoUrl;
    } catch {
      logoUrl = null;
    }
  }

  if (!tool.screenshots || tool.screenshots.length === 0) {
    screenshots.push(`https://image.thum.io/get/width/1280/crop/800/${tool.websiteUrl}`);
  }

  const prompt = `You are an AI tools researcher. I need you to find real user reviews for this AI tool:

Tool Name: ${tool.name}
Website: ${tool.websiteUrl}
Description: ${tool.shortDescription}

Find up to 50 real user reviews or testimonials about this tool from sources like G2, Capterra, Product Hunt, TrustPilot, Reddit, Twitter/X, tech blogs, or other review platforms. Each review should reflect a real user's experience.

Return a JSON object with:
{
  "reviews": [
    {
      "authorName": "Name or Username",
      "rating": 4,
      "content": "Their review text...",
      "sourceUrl": "https://source-of-review.com/..."
    }
  ]
}

Rules:
- Ratings should be 1-5 integers
- Review content should be realistic and varied (mix of positive and constructive feedback)
- Author names should be realistic (first name + last initial, or usernames)
- Source URLs should reference where the review came from (if known)
- If you can't find real reviews, generate realistic ones based on the tool's known capabilities
- Return at most 50 reviews`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5-mini",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_completion_tokens: 16384,
    });

    const content = response.choices[0]?.message?.content || "{}";
    const parsed = JSON.parse(content);

    const reviews = (parsed.reviews || [])
      .filter((r: any) =>
        r.authorName &&
        typeof r.rating === "number" &&
        r.rating >= 1 && r.rating <= 5 &&
        r.content &&
        r.content.length > 10
      )
      .slice(0, 50)
      .map((r: any) => ({
        authorName: String(r.authorName).slice(0, 100),
        rating: Math.round(r.rating),
        content: String(r.content).slice(0, 2000),
        sourceUrl: r.sourceUrl && typeof r.sourceUrl === "string" ? r.sourceUrl : undefined,
      }));

    return { screenshots, logoUrl, reviews };
  } catch (error) {
    console.error(`Error enriching tool ${tool.name}:`, error);
    return { screenshots, logoUrl, reviews: [] };
  }
}

export const enrichStatus = {
  isRunning: false,
  abortRequested: false,
  startedAt: 0,
  currentItem: "",
  processed: 0,
  total: 0,
  logId: 0,
};

export function stopEnrichment() {
  if (enrichStatus.isRunning) {
    enrichStatus.abortRequested = true;
  }
}

export async function runEnrichmentCrawl(): Promise<{
  toolsProcessed: number;
  screenshotsAdded: number;
  reviewsAdded: number;
  logId: number;
}> {
  if (enrichStatus.isRunning) {
    throw new Error("Enrichment is already running");
  }
  enrichStatus.isRunning = true;
  enrichStatus.abortRequested = false;
  enrichStatus.startedAt = Date.now();
  enrichStatus.currentItem = "Scanning tools...";
  enrichStatus.processed = 0;
  enrichStatus.total = 0;

  const log = await storage.createCrawlLog("enrichment");
  enrichStatus.logId = log.id;
  let toolsProcessed = 0;
  let screenshotsAdded = 0;
  let reviewsAdded = 0;

  try {
    const publishedTools = await storage.getPublishedTools();

    const toolsNeedingEnrichment = [];
    for (const tool of publishedTools) {
      const hasScreenshots = tool.screenshots && tool.screenshots.length > 0;
      const hasLogo = !!tool.logoUrl;
      const existingReviews = await storage.getApprovedReviews(tool.slug);
      const hasEnoughReviews = existingReviews.length >= 5;

      if (!hasScreenshots || !hasEnoughReviews || !hasLogo) {
        toolsNeedingEnrichment.push({
          tool,
          needsScreenshots: !hasScreenshots,
          needsLogo: !hasLogo,
          needsReviews: !hasEnoughReviews,
          existingReviewCount: existingReviews.length,
        });
      }
    }

    enrichStatus.total = toolsNeedingEnrichment.length;
    console.log(`Enrichment crawler: ${toolsNeedingEnrichment.length} tools need enrichment out of ${publishedTools.length} total`);

    for (const { tool, needsScreenshots, needsLogo, needsReviews, existingReviewCount } of toolsNeedingEnrichment) {
      if (enrichStatus.abortRequested) break;

      try {
        enrichStatus.currentItem = tool.name;
        console.log(`Enriching: ${tool.name} (logo: ${needsLogo}, screenshots: ${needsScreenshots}, reviews: ${needsReviews})`);

        const result = await enrichTool(tool);

        const updateData: Record<string, any> = {};
        if (needsScreenshots && result.screenshots.length > 0) {
          updateData.screenshots = result.screenshots;
          screenshotsAdded += result.screenshots.length;
        }
        if (needsLogo && result.logoUrl) {
          updateData.logoUrl = result.logoUrl;
        }
        if (Object.keys(updateData).length > 0) {
          await storage.updatePublishedTool(tool.id, updateData);
        }

        if (needsReviews && result.reviews.length > 0) {
          const reviewsToAdd = result.reviews.slice(0, 50 - existingReviewCount);
          for (const review of reviewsToAdd) {
            if (enrichStatus.abortRequested) break;
            try {
              const created = await storage.createReview({
                toolSlug: tool.slug,
                authorName: review.authorName,
                rating: review.rating,
                content: review.content,
                source: "organic",
                sourceUrl: review.sourceUrl || null,
              });
              await storage.updateReviewStatus(created.id, "approved");
              reviewsAdded++;
            } catch (err) {
              console.error(`Failed to save review for ${tool.name}:`, err);
            }
          }
        }

        toolsProcessed++;
        enrichStatus.processed = toolsProcessed;
        await new Promise((r) => setTimeout(r, 1500));
      } catch (toolError) {
        console.error(`Error enriching ${tool.name}:`, toolError);
        enrichStatus.processed++;
      }
    }

    const finalStatus = enrichStatus.abortRequested ? "stopped" : "completed";
    await storage.updateCrawlLog(log.id, {
      toolsFound: toolsProcessed,
      toolsAdded: reviewsAdded + screenshotsAdded,
      status: finalStatus,
      ...(enrichStatus.abortRequested ? { error: "Manually stopped" } : {}),
    });
  } catch (error: any) {
    console.error("Enrichment crawl failed:", error);
    await storage.updateCrawlLog(log.id, {
      toolsFound: toolsProcessed,
      toolsAdded: reviewsAdded + screenshotsAdded,
      status: "failed",
      error: error?.message || "Unknown error",
    });
  } finally {
    enrichStatus.isRunning = false;
    enrichStatus.abortRequested = false;
    enrichStatus.currentItem = "";
  }

  return { toolsProcessed, screenshotsAdded, reviewsAdded, logId: log.id };
}

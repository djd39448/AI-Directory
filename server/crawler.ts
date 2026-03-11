import OpenAI from "openai";
import { scrapeWebsite } from "./scraper";
import { storage } from "./storage";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const VALID_CATEGORIES = [
  "text-writing", "image-design", "code-development", "audio-music",
  "video", "data-analytics", "productivity", "marketing", "chatbots", "education",
  "ai-agents", "agent-frameworks"
];

const VALID_PRICING = ["Free", "Freemium", "Paid", "Enterprise"];

const CATEGORY_QUERY_MAP: Record<string, string[]> = {
  "text-writing": ["AI writing tools", "AI content generation tools", "AI copywriting tools"],
  "image-design": ["AI image generation tools", "AI graphic design tools", "AI art creation tools"],
  "code-development": ["AI coding assistant tools", "AI developer tools", "AI code generation tools"],
  "audio-music": ["AI audio tools", "AI music generation tools", "AI voice synthesis tools"],
  "video": ["AI video editing tools", "AI video generation tools", "AI animation tools"],
  "data-analytics": ["AI data analytics tools", "AI business intelligence tools", "AI data visualization tools"],
  "productivity": ["AI productivity tools", "AI workflow automation tools", "AI task management tools"],
  "marketing": ["AI marketing tools", "AI social media tools", "AI email marketing tools"],
  "chatbots": ["AI chatbot platforms", "AI conversational tools", "AI customer support tools"],
  "education": ["AI education tools", "AI learning platforms", "AI tutoring tools"],
  "ai-agents": ["AI agent tools", "autonomous AI agents", "AI agent platforms", "AI personal assistants"],
  "agent-frameworks": ["AI agent frameworks", "LLM agent libraries", "AI orchestration frameworks", "agent development tools"],
};

const GENERAL_QUERIES = [
  "new AI tools launched 2026",
  "best AI tools for productivity 2026",
  "AI tools Product Hunt trending",
  "latest AI SaaS tools",
  "emerging AI tools startups",
];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

interface DiscoveredTool {
  name: string;
  shortDescription: string;
  description: string;
  websiteUrl: string;
  categorySlug: string;
  pricing: string;
  platforms: string[];
  useCases: string[];
  features: string[];
}

async function extractToolsFromSearchResults(
  searchAnswer: string,
  targetCategory?: string
): Promise<DiscoveredTool[]> {
  const categoryHint = targetCategory
    ? `\nFocus especially on tools in the "${targetCategory}" category.`
    : "";

  const prompt = `You are an AI tools directory curator. Given the following research about AI tools, extract individual AI tools mentioned.

Research content:
${searchAnswer}
${categoryHint}

For each distinct AI tool you can identify, extract the following information. Only include tools that are real, publicly available AI products (not articles, blog posts, or generic AI concepts).

Valid categories: ${VALID_CATEGORIES.join(", ")}
Valid pricing options: ${VALID_PRICING.join(", ")}

Return a JSON object with a "tools" array containing objects with these fields:
- name: string (the tool's actual name)
- shortDescription: string (1 sentence, max 120 chars)
- description: string (2-3 paragraphs about what the tool does)
- websiteUrl: string (the tool's official website URL)
- logoUrl: string (direct URL to the tool's logo image, typically found at /logo.png, /favicon.ico, or on their website/press page; use the best quality logo image URL you can find)
- categorySlug: string (one of the valid categories above)
- pricing: string (one of the valid pricing options above)
- platforms: string[] (e.g., ["Web", "iOS", "Android", "API", "Chrome Extension"])
- useCases: string[] (3-5 specific use cases)
- features: string[] (4-6 key features)

Important rules:
- Only include tools you are confident are real products
- Use the most specific category that fits
- If you're unsure about pricing, default to "Freemium"
- Website URLs should be the tool's main domain (e.g., https://toolname.com)
- For logoUrl, try to provide a real logo URL from the tool's website or CDN. If unsure, leave it as null.
- Return {"tools": []} if no valid tools can be extracted
- Do NOT include well-known tools like ChatGPT, Midjourney, GitHub Copilot, Claude, DALL-E, Gemini, etc.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5-mini",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_completion_tokens: 8192,
    });

    const content = response.choices[0]?.message?.content || "{}";
    const parsed = JSON.parse(content);
    const toolsArray = parsed.tools || parsed.results || (Array.isArray(parsed) ? parsed : []);

    return toolsArray.filter((t: any) =>
      t.name &&
      t.websiteUrl &&
      t.shortDescription &&
      t.description &&
      VALID_CATEGORIES.includes(t.categorySlug) &&
      VALID_PRICING.includes(t.pricing)
    );
  } catch (error) {
    console.error("Error extracting tools from search results:", error);
    return [];
  }
}

async function buildSmartQueries(): Promise<Array<{ query: string; targetCategory?: string }>> {
  const queries: Array<{ query: string; targetCategory?: string }> = [];

  try {
    const categoryCounts = await storage.getCategoryToolCounts();
    const avgCount = categoryCounts.reduce((sum, c) => sum + c.count, 0) / categoryCounts.length;
    const threshold = Math.max(avgCount * 0.5, 2);

    const lowCategories = categoryCounts.filter(c => c.count < threshold);

    for (const cat of lowCategories.slice(0, 3)) {
      const catQueries = CATEGORY_QUERY_MAP[cat.slug] || [];
      if (catQueries.length > 0) {
        const randomQuery = catQueries[Math.floor(Math.random() * catQueries.length)];
        queries.push({ query: `${randomQuery} 2026`, targetCategory: cat.slug });
      }
    }
  } catch (error) {
    console.error("Error analyzing categories:", error);
  }

  if (queries.length < 3) {
    const shuffled = GENERAL_QUERIES.sort(() => Math.random() - 0.5);
    for (const q of shuffled) {
      if (queries.length >= 3) break;
      queries.push({ query: q });
    }
  }

  return queries.slice(0, 3);
}

export const crawlStatus = {
  isRunning: false,
  abortRequested: false,
  startedAt: 0,
  currentItem: "",
  processed: 0,
  total: 0,
  logId: 0,
};

export function stopCrawl() {
  if (crawlStatus.isRunning) {
    crawlStatus.abortRequested = true;
  }
}

export async function runCrawl(source: string = "manual"): Promise<{
  toolsFound: number;
  toolsAdded: number;
  logId: number;
}> {
  if (crawlStatus.isRunning) {
    throw new Error("A crawl is already running");
  }
  crawlStatus.isRunning = true;
  crawlStatus.abortRequested = false;
  crawlStatus.startedAt = Date.now();
  crawlStatus.currentItem = "Preparing queries...";
  crawlStatus.processed = 0;
  crawlStatus.total = 0;

  const log = await storage.createCrawlLog(source);
  crawlStatus.logId = log.id;
  let totalFound = 0;
  let totalAdded = 0;

  try {
    const queries = await buildSmartQueries();
    crawlStatus.total = queries.length;

    for (const { query, targetCategory } of queries) {
      if (crawlStatus.abortRequested) break;

      try {
        crawlStatus.currentItem = query;
        const searchModule = await import("./search-helper");
        const results = await searchModule.performSearch(query);

        if (!results || !results.searchAnswer) {
          crawlStatus.processed++;
          continue;
        }

        const discoveredTools = await extractToolsFromSearchResults(
          results.searchAnswer,
          targetCategory
        );

        totalFound += discoveredTools.length;

        for (const tool of discoveredTools) {
          if (crawlStatus.abortRequested) break;

          const existsByName = await storage.toolExistsByName(tool.name);
          const existsByUrl = await storage.toolExistsByUrl(tool.websiteUrl);

          if (existsByName || existsByUrl) continue;

          const slug = slugify(tool.name);
          const existingSlug = await storage.toolExistsBySlug(slug);
          if (existingSlug) continue;

          try {
            let logoUrl = tool.logoUrl || null;
            if (!logoUrl && tool.websiteUrl) {
              try {
                const scraped = await scrapeWebsite(tool.websiteUrl);
                logoUrl = scraped.logoUrl;
              } catch {}
            }
            await storage.createTool({
              ...tool,
              slug,
              logoUrl,
              affiliateUrl: null,
              isFeatured: false,
              rating: 0,
              status: "draft",
              discoveredFrom: query,
            });
            totalAdded++;
          } catch (err) {
            console.error(`Failed to save tool ${tool.name}:`, err);
          }
        }

        crawlStatus.processed++;
        await new Promise((r) => setTimeout(r, 1000));
      } catch (queryError) {
        console.error(`Error processing query "${query}":`, queryError);
        crawlStatus.processed++;
      }
    }

    const finalStatus = crawlStatus.abortRequested ? "stopped" : "completed";
    await storage.updateCrawlLog(log.id, {
      toolsFound: totalFound,
      toolsAdded: totalAdded,
      status: finalStatus,
      ...(crawlStatus.abortRequested ? { error: "Manually stopped" } : {}),
    });
  } catch (error: any) {
    await storage.updateCrawlLog(log.id, {
      toolsFound: totalFound,
      toolsAdded: totalAdded,
      status: "failed",
      error: error?.message || "Unknown error",
    });
  } finally {
    crawlStatus.isRunning = false;
    crawlStatus.abortRequested = false;
    crawlStatus.currentItem = "";
  }

  return { toolsFound: totalFound, toolsAdded: totalAdded, logId: log.id };
}

let scheduledInterval: ReturnType<typeof setInterval> | null = null;

export function scheduleDaily() {
  if (scheduledInterval) return;

  const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

  console.log("Scheduled daily AI tool crawler enabled");

  scheduledInterval = setInterval(async () => {
    console.log("Running scheduled daily crawl...");
    try {
      const result = await runCrawl("scheduled");
      console.log(`Scheduled crawl complete: found ${result.toolsFound} tools, added ${result.toolsAdded} drafts`);
    } catch (error) {
      console.error("Scheduled crawl failed:", error);
    }
  }, TWENTY_FOUR_HOURS);
}

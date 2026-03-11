import * as cheerio from "cheerio";

export interface ScrapeResult {
  logoUrl: string | null;
  ogDescription: string | null;
  ogTitle: string | null;
}

const FETCH_TIMEOUT_MS = 10_000;
const USER_AGENT =
  "Mozilla/5.0 (compatible; AIToolsDirectoryBot/1.0; +https://aitoolsdirectory.com/bot)";

function resolveUrl(base: string, href: string): string | null {
  if (!href) return null;
  try {
    if (href.startsWith("data:")) return null;
    return new URL(href, base).href;
  } catch {
    return null;
  }
}

function pickBestIcon(
  icons: Array<{ href: string; sizes?: string }>
): string | null {
  if (icons.length === 0) return null;

  const ranked = icons
    .map((icon) => {
      const sizes = icon.sizes || "";
      const match = sizes.match(/(\d+)x(\d+)/);
      const px = match ? parseInt(match[1], 10) : 0;
      return { href: icon.href, px };
    })
    .sort((a, b) => b.px - a.px);

  return ranked[0]?.href || null;
}

export async function scrapeWebsite(websiteUrl: string): Promise<ScrapeResult> {
  const empty: ScrapeResult = {
    logoUrl: null,
    ogDescription: null,
    ogTitle: null,
  };

  let html: string;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    const res = await fetch(websiteUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
    });
    clearTimeout(timer);
    if (!res.ok) return empty;
    html = await res.text();
  } catch {
    return empty;
  }

  const $ = cheerio.load(html);

  const ogTitle =
    $('meta[property="og:title"]').attr("content")?.trim() ||
    $("title").text()?.trim() ||
    null;

  const ogDescription =
    $('meta[property="og:description"]').attr("content")?.trim() ||
    $('meta[name="description"]').attr("content")?.trim() ||
    null;

  const candidates: Array<{ url: string; priority: number }> = [];

  const ogImage = $('meta[property="og:image"]').attr("content");
  if (ogImage) {
    const resolved = resolveUrl(websiteUrl, ogImage);
    if (resolved) candidates.push({ url: resolved, priority: 1 });
  }

  const appleTouchIcons: Array<{ href: string; sizes?: string }> = [];
  $('link[rel="apple-touch-icon"], link[rel="apple-touch-icon-precomposed"]').each(
    (_, el) => {
      const href = $(el).attr("href");
      const sizes = $(el).attr("sizes");
      if (href) appleTouchIcons.push({ href, sizes });
    }
  );
  const bestApple = pickBestIcon(appleTouchIcons);
  if (bestApple) {
    const resolved = resolveUrl(websiteUrl, bestApple);
    if (resolved) candidates.push({ url: resolved, priority: 2 });
  }

  const faviconIcons: Array<{ href: string; sizes?: string }> = [];
  $('link[rel="icon"], link[rel="shortcut icon"]').each((_, el) => {
    const href = $(el).attr("href");
    const sizes = $(el).attr("sizes");
    if (href) faviconIcons.push({ href, sizes });
  });
  const bestFavicon = pickBestIcon(faviconIcons);
  if (bestFavicon) {
    const resolved = resolveUrl(websiteUrl, bestFavicon);
    if (resolved) candidates.push({ url: resolved, priority: 3 });
  }

  try {
    const domain = new URL(websiteUrl).origin;
    candidates.push({ url: `${domain}/favicon.ico`, priority: 4 });
  } catch {}

  candidates.sort((a, b) => a.priority - b.priority);
  const logoUrl = candidates[0]?.url || null;

  return { logoUrl, ogDescription, ogTitle };
}

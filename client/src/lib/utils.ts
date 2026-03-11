import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getCategoryIcon(slug: string): string {
  const icons: Record<string, string> = {
    "text-writing": "✍️",
    "image-design": "🎨",
    "code-development": "💻",
    "audio-music": "🎵",
    "video": "🎬",
    "data-analytics": "📊",
    "productivity": "⚡",
    "marketing": "📈",
    "chatbots": "💬",
    "education": "📚",
  };
  return icons[slug] || "🤖";
}

export function getPricingColor(pricing: string): string {
  switch (pricing.toLowerCase()) {
    case "free":
      return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20";
    case "freemium":
      return "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20";
    case "paid":
      return "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20";
    case "enterprise":
      return "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20";
    default:
      return "";
  }
}

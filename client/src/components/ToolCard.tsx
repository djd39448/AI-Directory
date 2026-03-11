import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Star, ArrowUpRight } from "lucide-react";
import type { Tool } from "@shared/schema";
import { getCategoryIcon, getPricingColor } from "@/lib/utils";

export default function ToolCard({ tool }: { tool: Tool }) {
  return (
    <Link href={`/tool/${tool.slug}`}>
      <div
        className="group relative flex flex-col h-full rounded-xl border border-border/60 bg-card p-5 transition-all duration-200 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-0.5 cursor-pointer"
        data-testid={`tool-card-${tool.slug}`}
      >
        <div className="flex items-start gap-4 mb-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/10 text-primary text-lg font-bold">
            {tool.logoUrl ? (
              <img src={tool.logoUrl} alt={tool.name} className="h-8 w-8 rounded-lg object-contain" />
            ) : (
              <span>{tool.name.charAt(0)}</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-base truncate group-hover:text-primary transition-colors" data-testid={`tool-name-${tool.slug}`}>
                {tool.name}
              </h3>
              {tool.isFeatured && (
                <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500 shrink-0" />
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
              {getCategoryIcon(tool.categorySlug)}
              <span className="capitalize">{tool.categorySlug.replace("-", " ")}</span>
            </p>
          </div>
          <ArrowUpRight className="h-4 w-4 text-muted-foreground/50 group-hover:text-primary transition-colors shrink-0 mt-1" />
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed mb-4 line-clamp-2 flex-1" data-testid={`tool-desc-${tool.slug}`}>
          {tool.shortDescription}
        </p>

        <div className="flex items-center gap-2 flex-wrap">
          <Badge
            variant="secondary"
            className={`text-xs font-medium ${getPricingColor(tool.pricing)}`}
            data-testid={`tool-pricing-${tool.slug}`}
          >
            {tool.pricing}
          </Badge>
          {tool.platforms.slice(0, 2).map((platform) => (
            <Badge key={platform} variant="outline" className="text-xs text-muted-foreground">
              {platform}
            </Badge>
          ))}
          {tool.platforms.length > 2 && (
            <span className="text-xs text-muted-foreground">+{tool.platforms.length - 2}</span>
          )}
        </div>
      </div>
    </Link>
  );
}

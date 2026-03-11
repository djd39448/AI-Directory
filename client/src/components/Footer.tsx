import { Link } from "wouter";
import { Sparkles, Github, Twitter } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-border/50 bg-card/50" data-testid="footer">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-2.5 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="text-lg font-bold tracking-tight">
                AI<span className="text-primary">Directory</span>
              </span>
            </Link>
            <p className="text-sm text-muted-foreground max-w-sm leading-relaxed">
              Discover the best AI tools for every use case. We curate and review AI tools
              to help you find the perfect solution for your needs.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">Directory</h4>
            <ul className="space-y-2.5">
              <li>
                <Link href="/browse" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="footer-browse">
                  Browse All Tools
                </Link>
              </li>
              <li>
                <Link href="/browse?pricing=free" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="footer-free">
                  Free Tools
                </Link>
              </li>
              <li>
                <Link href="/submit" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="footer-submit">
                  Submit a Tool
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">About</h4>
            <ul className="space-y-2.5">
              <li>
                <span className="text-sm text-muted-foreground">Built with care</span>
              </li>
              <li>
                <a href="mailto:hello@aidirectory.com" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="footer-contact">
                  Contact Us
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border/50 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} AIDirectory. All rights reserved.
          </p>
          <div className="flex items-center gap-3">
            <a href="#" className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors" data-testid="footer-twitter">
              <Twitter className="h-4 w-4" />
            </a>
            <a href="#" className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors" data-testid="footer-github">
              <Github className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

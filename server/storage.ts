import { eq, ilike, and, or, desc, asc } from "drizzle-orm";
import { db } from "./db";
import {
  categories, tools, submissions, crawlLogs, posts, digitalProducts, reviews,
  type Category, type InsertCategory,
  type Tool, type InsertTool,
  type Submission, type InsertSubmission,
  type CrawlLog,
  type Post, type InsertPost,
  type DigitalProduct, type InsertDigitalProduct,
  type Review, type InsertReview,
} from "@shared/schema";

export interface IStorage {
  getCategories(): Promise<Category[]>;
  getCategoryBySlug(slug: string): Promise<Category | undefined>;
  createCategory(cat: InsertCategory): Promise<Category>;

  getTools(): Promise<Tool[]>;
  getFeaturedTools(): Promise<Tool[]>;
  getToolBySlug(slug: string): Promise<Tool | undefined>;
  getToolsByCategory(categorySlug: string): Promise<Tool[]>;
  searchTools(query: string): Promise<Tool[]>;
  createTool(tool: InsertTool): Promise<Tool>;
  toolExistsByUrl(websiteUrl: string): Promise<boolean>;
  toolExistsByName(name: string): Promise<boolean>;
  toolExistsBySlug(slug: string): Promise<boolean>;

  getDraftTools(): Promise<Tool[]>;
  getPublishedTools(): Promise<Tool[]>;
  updateTool(id: string, data: Partial<InsertTool>): Promise<Tool | undefined>;
  updatePublishedTool(id: string, data: Partial<InsertTool>): Promise<Tool | undefined>;
  publishTool(id: string, skipCountUpdate?: boolean): Promise<Tool | undefined>;
  bulkPublishTools(ids: string[]): Promise<number>;
  deleteTool(id: string): Promise<void>;

  createSubmission(sub: InsertSubmission): Promise<Submission>;
  getSubmissions(): Promise<Submission[]>;
  updateSubmissionStatus(id: string, status: string): Promise<Submission | undefined>;
  deleteSubmission(id: string): Promise<void>;

  createCrawlLog(source: string): Promise<CrawlLog>;
  updateCrawlLog(id: number, data: Partial<{ toolsFound: number; toolsAdded: number; status: string; error: string | null }>): Promise<void>;
  getCrawlLogs(): Promise<CrawlLog[]>;

  updateCategoryToolCounts(): Promise<void>;
  getCategoryToolCounts(): Promise<Array<{ slug: string; name: string; count: number }>>;

  getPublishedPosts(type?: string): Promise<Post[]>;
  getPostBySlug(slug: string): Promise<Post | undefined>;
  getAllPosts(): Promise<Post[]>;
  createPost(post: InsertPost): Promise<Post>;
  updatePost(id: string, data: Partial<InsertPost>): Promise<Post | undefined>;
  deletePost(id: string): Promise<void>;

  getPublishedProducts(): Promise<DigitalProduct[]>;
  getAllProducts(): Promise<DigitalProduct[]>;
  createProduct(product: InsertDigitalProduct): Promise<DigitalProduct>;
  updateProduct(id: string, data: Partial<InsertDigitalProduct>): Promise<DigitalProduct | undefined>;
  deleteProduct(id: string): Promise<void>;

  getApprovedReviews(toolSlug: string): Promise<Review[]>;
  getAllReviews(): Promise<Review[]>;
  getReviewsByTool(toolSlug: string): Promise<Review[]>;
  createReview(review: InsertReview): Promise<Review>;
  updateReviewStatus(id: string, status: string): Promise<Review | undefined>;
  deleteReview(id: string): Promise<void>;

  getEmailList(): Promise<Array<{ email: string; source: "review" | "submission"; name: string; createdAt: Date | null }>>;
}

export class DatabaseStorage implements IStorage {
  async getCategories(): Promise<Category[]> {
    return db.select().from(categories);
  }

  async getCategoryBySlug(slug: string): Promise<Category | undefined> {
    const [cat] = await db.select().from(categories).where(eq(categories.slug, slug));
    return cat;
  }

  async createCategory(cat: InsertCategory): Promise<Category> {
    const [created] = await db.insert(categories).values(cat).returning();
    return created;
  }

  async getTools(): Promise<Tool[]> {
    return db.select().from(tools).where(eq(tools.status, "published"));
  }

  async getFeaturedTools(): Promise<Tool[]> {
    return db.select().from(tools).where(
      and(eq(tools.isFeatured, true), eq(tools.status, "published"))
    );
  }

  async getToolBySlug(slug: string): Promise<Tool | undefined> {
    const [tool] = await db.select().from(tools).where(
      and(eq(tools.slug, slug), eq(tools.status, "published"))
    );
    return tool;
  }

  async getToolsByCategory(categorySlug: string): Promise<Tool[]> {
    return db.select().from(tools).where(
      and(eq(tools.categorySlug, categorySlug), eq(tools.status, "published"))
    );
  }

  async searchTools(query: string): Promise<Tool[]> {
    const pattern = `%${query}%`;
    return db.select().from(tools).where(
      and(
        eq(tools.status, "published"),
        or(
          ilike(tools.name, pattern),
          ilike(tools.shortDescription, pattern),
          ilike(tools.description, pattern)
        )
      )
    );
  }

  async createTool(tool: InsertTool): Promise<Tool> {
    const [created] = await db.insert(tools).values(tool).returning();
    return created;
  }

  async toolExistsByUrl(websiteUrl: string): Promise<boolean> {
    const [existing] = await db.select().from(tools).where(ilike(tools.websiteUrl, websiteUrl));
    return !!existing;
  }

  async toolExistsByName(name: string): Promise<boolean> {
    const [existing] = await db.select().from(tools).where(ilike(tools.name, name));
    return !!existing;
  }

  async toolExistsBySlug(slug: string): Promise<boolean> {
    const [existing] = await db.select().from(tools).where(eq(tools.slug, slug));
    return !!existing;
  }

  async getDraftTools(): Promise<Tool[]> {
    return db.select().from(tools).where(eq(tools.status, "draft")).orderBy(desc(tools.createdAt));
  }

  async getPublishedTools(): Promise<Tool[]> {
    return db.select().from(tools).where(eq(tools.status, "published")).orderBy(asc(tools.name));
  }

  async updateTool(id: string, data: Partial<InsertTool>): Promise<Tool | undefined> {
    const [updated] = await db.update(tools).set(data).where(
      and(eq(tools.id, id), eq(tools.status, "draft"))
    ).returning();
    return updated;
  }

  async updatePublishedTool(id: string, data: Partial<InsertTool>): Promise<Tool | undefined> {
    const [updated] = await db.update(tools).set(data).where(
      and(eq(tools.id, id), eq(tools.status, "published"))
    ).returning();
    return updated;
  }

  async publishTool(id: string, skipCountUpdate = false): Promise<Tool | undefined> {
    const [published] = await db.update(tools).set({ status: "published" }).where(
      and(eq(tools.id, id), eq(tools.status, "draft"))
    ).returning();
    if (published && !skipCountUpdate) {
      await this.updateCategoryToolCounts();
    }
    return published;
  }

  async bulkPublishTools(ids: string[]): Promise<number> {
    let published = 0;
    for (const id of ids) {
      const result = await this.publishTool(id, true);
      if (result) published++;
    }
    if (published > 0) {
      await this.updateCategoryToolCounts();
    }
    return published;
  }

  async deleteTool(id: string): Promise<void> {
    await db.delete(tools).where(and(eq(tools.id, id), eq(tools.status, "draft")));
  }

  async createSubmission(sub: InsertSubmission): Promise<Submission> {
    const [created] = await db.insert(submissions).values(sub).returning();
    return created;
  }

  async getSubmissions(): Promise<Submission[]> {
    return db.select().from(submissions).orderBy(desc(submissions.createdAt));
  }

  async updateSubmissionStatus(id: string, status: string): Promise<Submission | undefined> {
    const [updated] = await db.update(submissions).set({ status }).where(eq(submissions.id, id)).returning();
    return updated;
  }

  async deleteSubmission(id: string): Promise<void> {
    await db.delete(submissions).where(eq(submissions.id, id));
  }

  async createCrawlLog(source: string): Promise<CrawlLog> {
    const [created] = await db.insert(crawlLogs).values({ source }).returning();
    return created;
  }

  async updateCrawlLog(id: number, data: Partial<{ toolsFound: number; toolsAdded: number; status: string; error: string | null }>): Promise<void> {
    await db.update(crawlLogs).set(data).where(eq(crawlLogs.id, id));
  }

  async getCrawlLogs(): Promise<CrawlLog[]> {
    return db.select().from(crawlLogs).orderBy(desc(crawlLogs.createdAt));
  }

  async updateCategoryToolCounts(): Promise<void> {
    const allCategories = await db.select().from(categories);
    for (const cat of allCategories) {
      const toolsInCat = await db.select().from(tools).where(
        and(eq(tools.categorySlug, cat.slug), eq(tools.status, "published"))
      );
      await db.update(categories).set({ toolCount: toolsInCat.length }).where(eq(categories.id, cat.id));
    }
  }

  async getCategoryToolCounts(): Promise<Array<{ slug: string; name: string; count: number }>> {
    const allCategories = await db.select().from(categories);
    const results: Array<{ slug: string; name: string; count: number }> = [];
    for (const cat of allCategories) {
      const toolsInCat = await db.select().from(tools).where(
        and(eq(tools.categorySlug, cat.slug), eq(tools.status, "published"))
      );
      results.push({ slug: cat.slug, name: cat.name, count: toolsInCat.length });
    }
    return results.sort((a, b) => a.count - b.count);
  }

  async getPublishedPosts(type?: string): Promise<Post[]> {
    if (type) {
      return db.select().from(posts).where(
        and(eq(posts.status, "published"), eq(posts.type, type))
      ).orderBy(desc(posts.publishedAt));
    }
    return db.select().from(posts).where(eq(posts.status, "published")).orderBy(desc(posts.publishedAt));
  }

  async getPostBySlug(slug: string): Promise<Post | undefined> {
    const [post] = await db.select().from(posts).where(
      and(eq(posts.slug, slug), eq(posts.status, "published"))
    );
    return post;
  }

  async getAllPosts(): Promise<Post[]> {
    return db.select().from(posts).orderBy(desc(posts.createdAt));
  }

  async createPost(post: InsertPost): Promise<Post> {
    const [created] = await db.insert(posts).values(post).returning();
    return created;
  }

  async updatePost(id: string, data: Partial<InsertPost>): Promise<Post | undefined> {
    const [updated] = await db.update(posts).set(data).where(eq(posts.id, id)).returning();
    return updated;
  }

  async deletePost(id: string): Promise<void> {
    await db.delete(posts).where(eq(posts.id, id));
  }

  async getPublishedProducts(): Promise<DigitalProduct[]> {
    return db.select().from(digitalProducts).where(eq(digitalProducts.status, "published")).orderBy(desc(digitalProducts.createdAt));
  }

  async getAllProducts(): Promise<DigitalProduct[]> {
    return db.select().from(digitalProducts).orderBy(desc(digitalProducts.createdAt));
  }

  async createProduct(product: InsertDigitalProduct): Promise<DigitalProduct> {
    const [created] = await db.insert(digitalProducts).values(product).returning();
    return created;
  }

  async updateProduct(id: string, data: Partial<InsertDigitalProduct>): Promise<DigitalProduct | undefined> {
    const [updated] = await db.update(digitalProducts).set(data).where(eq(digitalProducts.id, id)).returning();
    return updated;
  }

  async deleteProduct(id: string): Promise<void> {
    await db.delete(digitalProducts).where(eq(digitalProducts.id, id));
  }

  async getApprovedReviews(toolSlug: string): Promise<Review[]> {
    return db.select().from(reviews).where(
      and(eq(reviews.toolSlug, toolSlug), eq(reviews.status, "approved"))
    ).orderBy(desc(reviews.createdAt));
  }

  async getAllReviews(): Promise<Review[]> {
    return db.select().from(reviews).orderBy(desc(reviews.createdAt));
  }

  async getReviewsByTool(toolSlug: string): Promise<Review[]> {
    return db.select().from(reviews).where(eq(reviews.toolSlug, toolSlug)).orderBy(desc(reviews.createdAt));
  }

  async createReview(review: InsertReview): Promise<Review> {
    const [created] = await db.insert(reviews).values(review).returning();
    return created;
  }

  async updateReviewStatus(id: string, status: string): Promise<Review | undefined> {
    const [updated] = await db.update(reviews).set({ status }).where(eq(reviews.id, id)).returning();
    return updated;
  }

  async deleteReview(id: string): Promise<void> {
    await db.delete(reviews).where(eq(reviews.id, id));
  }

  async getEmailList(): Promise<Array<{ email: string; source: "review" | "submission"; name: string; createdAt: Date | null }>> {
    const reviewRows = await db.select({
      email: reviews.authorEmail,
      name: reviews.toolSlug,
      createdAt: reviews.createdAt,
    }).from(reviews).where(eq(reviews.source, "community"));

    const submissionRows = await db.select({
      email: submissions.submitterEmail,
      name: submissions.toolName,
      createdAt: submissions.createdAt,
    }).from(submissions);

    const result: Array<{ email: string; source: "review" | "submission"; name: string; createdAt: Date | null }> = [];

    for (const r of reviewRows) {
      if (r.email) result.push({ email: r.email, source: "review", name: r.name, createdAt: r.createdAt });
    }
    for (const s of submissionRows) {
      if (s.email) result.push({ email: s.email, source: "submission", name: s.name, createdAt: s.createdAt });
    }

    result.sort((a, b) => {
      const aTime = a.createdAt?.getTime() ?? 0;
      const bTime = b.createdAt?.getTime() ?? 0;
      return bTime - aTime;
    });

    return result;
  }
}

export const storage = new DatabaseStorage();

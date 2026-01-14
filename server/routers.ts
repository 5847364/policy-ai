import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { crawlAndSavePolicies } from "./crawler";
import { processAnalysis } from "./analyzer";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  policy: router({
    // Search policies by keyword
    search: protectedProcedure
      .input(z.object({ keyword: z.string().min(1) }))
      .query(async ({ input, ctx }) => {
        // Save search history
        await db.createSearchHistory({
          userId: ctx.user.id,
          keyword: input.keyword,
          resultsCount: 0,
        });

        // Always crawl fresh data from Qwen API for latest policies
        try {
          await crawlAndSavePolicies(input.keyword);
        } catch (error) {
          console.error("Failed to crawl policies from Qwen:", error);
          // Fall back to database if crawling fails
        }

        // Get policies from database (including newly crawled ones)
        const policies = await db.searchPolicies(input.keyword);

        // Update search history with results count
        await db.createSearchHistory({
          userId: ctx.user.id,
          keyword: input.keyword,
          resultsCount: policies.length,
        });

        return {
          policies,
          keyword: input.keyword,
        };
      }),

    // Get policy by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const policy = await db.getPolicyById(input.id);
        if (!policy) {
          throw new Error("Policy not found");
        }
        return policy;
      }),

    // Analyze policy with AI
    analyze: protectedProcedure
      .input(z.object({ policyId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const policy = await db.getPolicyById(input.policyId);
        if (!policy) {
          throw new Error("Policy not found");
        }

        // Create report record
        const reportId = await db.createReport({
          userId: ctx.user.id,
          policyId: input.policyId,
          title: `${policy.title} - 分析报告`,
          keyPoints: "",
          impactAnalysis: "",
          recommendations: "",
          status: "generating",
        });

        // Start async analysis (don't await to return immediately)
        processAnalysis(reportId, input.policyId).catch((error) => {
          console.error("Analysis failed:", error);
        });

        return {
          reportId,
          status: "generating" as const,
        };
      }),
  }),

  report: router({
    // Get report by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        const report = await db.getReportById(input.id);
        if (!report) {
          throw new Error("Report not found");
        }
        // Check if user owns this report
        if (report.userId !== ctx.user.id) {
          throw new Error("Unauthorized");
        }
        return report;
      }),

    // Get user's reports
    list: protectedProcedure.query(async ({ ctx }) => {
      const reports = await db.getUserReports(ctx.user.id);
      return reports;
    }),

    // Save/bookmark a report
    save: protectedProcedure
      .input(z.object({ reportId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await db.saveReport(ctx.user.id, input.reportId);
        return { success: true };
      }),

    // Get saved reports
    saved: protectedProcedure.query(async ({ ctx }) => {
      const saved = await db.getUserSavedReports(ctx.user.id);
      return saved;
    }),
  }),

  history: router({
    // Get search history
    search: protectedProcedure.query(async ({ ctx }) => {
      const history = await db.getUserSearchHistory(ctx.user.id);
      return history;
    }),
  }),
});

export type AppRouter = typeof appRouter;

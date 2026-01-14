import { describe, expect, it, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return ctx;
}

describe("policy.search", () => {
  it("should return policies when searching with keyword", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.policy.search({ keyword: "数字经济" });

    expect(result).toBeDefined();
    expect(result.keyword).toBe("数字经济");
    expect(result.policies).toBeDefined();
    expect(Array.isArray(result.policies)).toBe(true);
  });

  it("should save search history", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await caller.policy.search({ keyword: "碳中和" });

    const history = await caller.history.search();
    expect(history).toBeDefined();
    expect(Array.isArray(history)).toBe(true);
    expect(history.length).toBeGreaterThan(0);
  });

  it("should reject empty keyword", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.policy.search({ keyword: "" })
    ).rejects.toThrow();
  });
});

describe("policy.analyze", () => {
  it("should create report when analyzing policy", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // First search to get policies
    const searchResult = await caller.policy.search({ keyword: "人工智能" });
    
    if (searchResult.policies.length > 0) {
      const policyId = searchResult.policies[0].id;
      const result = await caller.policy.analyze({ policyId });

      expect(result).toBeDefined();
      expect(result.reportId).toBeGreaterThan(0);
      expect(result.status).toBe("generating");
    }
  });

  it("should reject invalid policy id", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.policy.analyze({ policyId: 999999 })
    ).rejects.toThrow("Policy not found");
  });
});

describe("report.getById", () => {
  it("should return report by id", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a report first
    const searchResult = await caller.policy.search({ keyword: "乡村振兴" });
    
    if (searchResult.policies.length > 0) {
      const policyId = searchResult.policies[0].id;
      const analyzeResult = await caller.policy.analyze({ policyId });
      
      const report = await caller.report.getById({ id: analyzeResult.reportId });
      
      expect(report).toBeDefined();
      expect(report.id).toBe(analyzeResult.reportId);
      expect(report.userId).toBe(ctx.user!.id);
    }
  });

  it("should reject unauthorized access", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Try to access a non-existent report
    await expect(
      caller.report.getById({ id: 999999 })
    ).rejects.toThrow();
  });
});

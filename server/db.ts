import { eq, desc, like, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, policies, reports, searchHistory, savedReports, InsertPolicy, InsertReport, InsertSearchHistory, InsertSavedReport } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Policy queries
export async function searchPolicies(keyword: string) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select()
    .from(policies)
    .where(
      like(policies.title, `%${keyword}%`)
    )
    .orderBy(desc(policies.publishDate))
    .limit(50);

  return result;
}

export async function getPolicyById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(policies).where(eq(policies.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createPolicy(policy: InsertPolicy) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(policies).values(policy);
  return result;
}

// Report queries
export async function createReport(report: InsertReport) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(reports).values(report);
  // Get the last inserted ID from the result
  const insertResult = result as any;
  return Number(insertResult.insertId || insertResult[0]?.insertId || 0);
}

export async function getReportById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(reports).where(eq(reports.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateReportStatus(
  id: number,
  status: "generating" | "completed" | "failed",
  data?: {
    keyPoints?: string;
    impactAnalysis?: string;
    recommendations?: string;
    visualData?: string;
    errorMessage?: string;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: any = { status };
  if (data) {
    Object.assign(updateData, data);
  }

  await db.update(reports).set(updateData).where(eq(reports.id, id));
}

export async function getUserReports(userId: number) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select()
    .from(reports)
    .where(eq(reports.userId, userId))
    .orderBy(desc(reports.createdAt))
    .limit(100);

  return result;
}

// Search history queries
export async function createSearchHistory(history: InsertSearchHistory) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(searchHistory).values(history);
}

export async function getUserSearchHistory(userId: number) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select()
    .from(searchHistory)
    .where(eq(searchHistory.userId, userId))
    .orderBy(desc(searchHistory.createdAt))
    .limit(50);

  return result;
}

// Saved reports queries
export async function saveReport(userId: number, reportId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(savedReports).values({ userId, reportId });
}

export async function getUserSavedReports(userId: number) {
  const db = await getDb();
  if (!db) return [];

  const result = await db
    .select({
      report: reports,
      savedAt: savedReports.createdAt,
    })
    .from(savedReports)
    .innerJoin(reports, eq(savedReports.reportId, reports.id))
    .where(eq(savedReports.userId, userId))
    .orderBy(desc(savedReports.createdAt))
    .limit(100);

  return result;
}

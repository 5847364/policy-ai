import { parsePoliciesFromQwen, fetchPolicyContentWithQwen } from "./qwen-search";
import { createPolicy } from "./db";

/**
 * Policy crawler service
 * Uses Qwen API for web search to fetch real government policies
 */

interface CrawledPolicy {
  title: string;
  sourceUrl: string;
  sourceName: string;
  publishDate?: Date;
  content: string;
  summary?: string;
  keywords?: string[];
}

/**
 * Crawl policies using Qwen web search
 */
export async function crawlPolicies(keyword: string): Promise<CrawledPolicy[]> {
  try {
    // Get policy metadata from Qwen search
    const policies = await parsePoliciesFromQwen(keyword);

    // Fetch full content for each policy
    const crawledPolicies: CrawledPolicy[] = await Promise.all(
      policies.map(async (policy) => {
        try {
          const content = await fetchPolicyContentWithQwen(policy.title, policy.sourceUrl);
          return {
            ...policy,
            content: content || policy.summary || "政策内容待补充",
          };
        } catch (error) {
          console.warn(`Failed to fetch content for ${policy.title}:`, error);
          return {
            ...policy,
            content: policy.summary || "无法获取完整内容，请访问原文链接",
          };
        }
      })
    );

    return crawledPolicies;
  } catch (error) {
    console.error("Failed to crawl policies with Qwen:", error);
    throw error;
  }
}

/**
 * Save crawled policies to database
 */
export async function saveCrawledPolicies(policies: CrawledPolicy[]) {
  const results = [];

  for (const policy of policies) {
    try {
      const result = await createPolicy({
        title: policy.title,
        sourceUrl: policy.sourceUrl,
        sourceName: policy.sourceName,
        publishDate: policy.publishDate,
        content: policy.content,
        summary: policy.summary,
        keywords: policy.keywords ? JSON.stringify(policy.keywords) : null,
      });
      results.push(result);
    } catch (error) {
      console.error(`Failed to save policy: ${policy.title}`, error);
    }
  }

  return results;
}

/**
 * Main function to crawl and save policies
 */
export async function crawlAndSavePolicies(keyword: string) {
  const crawledPolicies = await crawlPolicies(keyword);
  await saveCrawledPolicies(crawledPolicies);
  return crawledPolicies;
}

import axios from "axios";

/**
 * Qwen API service for web search and policy retrieval
 * Using OpenAI-compatible interface with enable_search support
 */

interface QwenMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface OpenAICompatibleResponse {
  choices: Array<{
    message: {
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
  };
}

// Qwen API endpoint (OpenAI-compatible)
const QWEN_API_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions";
const QWEN_API_KEY = process.env.QWEN_API_KEY;

/**
 * Call Qwen API for text generation with web search enabled
 * Uses OpenAI-compatible interface with enable_search in extra_body
 */
export async function callQwenWithSearch(
  prompt: string,
  systemPrompt?: string
): Promise<string> {
  if (!QWEN_API_KEY) {
    throw new Error("QWEN_API_KEY is not configured");
  }

  const messages: QwenMessage[] = [];

  if (systemPrompt) {
    messages.push({
      role: "system",
      content: systemPrompt,
    });
  }

  messages.push({
    role: "user",
    content: prompt,
  });

  try {
    const requestBody = {
      model: "qwen-plus",
      messages: messages,
      temperature: 0.7,
      top_p: 0.9,
      max_tokens: 2000,
      // Enable web search using extra_body (OpenAI-compatible format)
      extra_body: {
        enable_search: true,
      },
    };

    console.log("Calling Qwen API with enable_search=true (OpenAI-compatible interface)");

    const response = await axios.post<OpenAICompatibleResponse>(
      QWEN_API_URL,
      requestBody,
      {
        headers: {
          Authorization: `Bearer ${QWEN_API_KEY}`,
          "Content-Type": "application/json",
        },
        timeout: 60000,
      }
    );

    if (!response.data.choices || !response.data.choices[0]) {
      throw new Error("Empty response from Qwen API");
    }

    const content = response.data.choices[0].message.content;
    if (!content) {
      throw new Error("No content in Qwen API response");
    }

    console.log("Qwen API response received successfully");
    return content;
  } catch (error: any) {
    console.error("Qwen API error:", error.response?.data || error.message);
    throw new Error(`Qwen API call failed: ${error.message}`);
  }
}

/**
 * Search for policies using Qwen with web search capability
 */
export async function searchPoliciesWithQwen(keyword: string): Promise<string> {
  const systemPrompt = `你是一个专业的政策搜索助手。请根据用户提供的关键词，使用你的网络搜索能力查找最新的中国政府政策信息。
  
请返回以下格式的JSON数据（不要返回markdown代码块，直接返回JSON）：
{
  "policies": [
    {
      "title": "政策标题",
      "sourceUrl": "来源网址",
      "sourceName": "来源机构名称（如：中国政府网、国家发改委等）",
      "publishDate": "发布日期（YYYY-MM-DD格式）",
      "summary": "政策摘要或简介",
      "keywords": ["关键词1", "关键词2"]
    }
  ]
}

请确保：
1. 返回至少3-5条相关的政策信息
2. 优先选择官方政府网站的政策
3. 包含最新的政策信息
4. 每条政策都包含完整的URL和发布日期`;

  const userPrompt = `请搜索关于"${keyword}"的最新政策信息，包括政府公告、指导意见、行动计划等。`;

  const result = await callQwenWithSearch(userPrompt, systemPrompt);
  return result;
}

/**
 * Parse Qwen search results into structured policy data
 */
export async function parsePoliciesFromQwen(
  keyword: string
): Promise<
  Array<{
    title: string;
    sourceUrl: string;
    sourceName: string;
    publishDate?: Date;
    summary?: string;
    keywords?: string[];
  }>
> {
  try {
    const searchResult = await searchPoliciesWithQwen(keyword);

    // Try to parse JSON from the response
    let jsonStr = searchResult;

    // If the response contains markdown code block, extract the JSON
    const jsonMatch = searchResult.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1];
    }

    const parsed = JSON.parse(jsonStr);

    if (!parsed.policies || !Array.isArray(parsed.policies)) {
      throw new Error("Invalid response format from Qwen");
    }

    return parsed.policies.map((policy: any) => ({
      title: policy.title || "未命名政策",
      sourceUrl: policy.sourceUrl || "",
      sourceName: policy.sourceName || "未知来源",
      publishDate: policy.publishDate ? new Date(policy.publishDate) : undefined,
      summary: policy.summary,
      keywords: policy.keywords,
    }));
  } catch (error) {
    console.error("Failed to parse Qwen search results:", error);
    throw new Error(`Failed to parse policy data from Qwen: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

/**
 * Fetch policy content using Qwen
 */
export async function fetchPolicyContentWithQwen(
  policyTitle: string,
  sourceUrl: string
): Promise<string> {
  const systemPrompt = `你是一个政策分析专家。请根据提供的政策标题和来源URL，获取并总结该政策的完整内容。
  
如果你能访问该URL，请提供政策的完整内容。如果无法访问，请根据政策标题和你的知识库提供相关的政策内容。

请返回政策的完整文本内容。`;

  const userPrompt = `政策标题：${policyTitle}\n来源URL：${sourceUrl}\n\n请获取并提供该政策的完整内容。`;

  const content = await callQwenWithSearch(userPrompt, systemPrompt);
  return content;
}

import { invokeLLM } from "./_core/llm";
import { updateReportStatus, getPolicyById } from "./db";

/**
 * AI Policy Analyzer
 * Uses LLM to analyze policy content and generate insights
 */

interface AnalysisResult {
  keyPoints: string[];
  impactAnalysis: {
    scope: string;
    industries: string[];
    regions: string[];
    timeline: string;
    significance: string;
  };
  recommendations: string[];
  visualData: {
    timeline: Array<{ date: string; event: string }>;
    impactAreas: Array<{ area: string; level: number }>;
  };
}

/**
 * Analyze policy content using LLM
 */
export async function analyzePolicyContent(policyContent: string, policyTitle: string): Promise<AnalysisResult> {
  const systemPrompt = `你是一位专业的政策分析专家，擅长解读政府政策文件并提供深度分析。
请对提供的政策文件进行全面分析，包括：
1. 关键要点提取（3-5个核心要点）
2. 影响范围分析（涉及的行业、地区、时间线、重要性）
3. 实施建议（3-5条具体建议）
4. 可视化数据（时间线事件、影响领域评分）

请以JSON格式返回分析结果。`;

  const userPrompt = `政策标题：${policyTitle}

政策内容：
${policyContent}

请进行深度分析并返回JSON格式的结果。`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "policy_analysis",
          strict: true,
          schema: {
            type: "object",
            properties: {
              keyPoints: {
                type: "array",
                items: { type: "string" },
                description: "政策的关键要点列表",
              },
              impactAnalysis: {
                type: "object",
                properties: {
                  scope: { type: "string", description: "影响范围描述" },
                  industries: {
                    type: "array",
                    items: { type: "string" },
                    description: "受影响的行业列表",
                  },
                  regions: {
                    type: "array",
                    items: { type: "string" },
                    description: "受影响的地区列表",
                  },
                  timeline: { type: "string", description: "实施时间线" },
                  significance: { type: "string", description: "政策重要性评估" },
                },
                required: ["scope", "industries", "regions", "timeline", "significance"],
                additionalProperties: false,
              },
              recommendations: {
                type: "array",
                items: { type: "string" },
                description: "实施建议列表",
              },
              visualData: {
                type: "object",
                properties: {
                  timeline: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        date: { type: "string" },
                        event: { type: "string" },
                      },
                      required: ["date", "event"],
                      additionalProperties: false,
                    },
                    description: "时间线事件",
                  },
                  impactAreas: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        area: { type: "string" },
                        level: { type: "number" },
                      },
                      required: ["area", "level"],
                      additionalProperties: false,
                    },
                    description: "影响领域及程度（1-10分）",
                  },
                },
                required: ["timeline", "impactAreas"],
                additionalProperties: false,
              },
            },
            required: ["keyPoints", "impactAnalysis", "recommendations", "visualData"],
            additionalProperties: false,
          },
        },
      },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No content in LLM response");
    }

    const contentStr = typeof content === 'string' ? content : JSON.stringify(content);
    const analysis: AnalysisResult = JSON.parse(contentStr);
    return analysis;
  } catch (error) {
    console.error("Failed to analyze policy:", error);
    throw error;
  }
}

/**
 * Process policy analysis and update report
 */
export async function processAnalysis(reportId: number, policyId: number) {
  try {
    // Get policy content
    const policy = await getPolicyById(policyId);
    if (!policy) {
      throw new Error("Policy not found");
    }

    // Analyze policy
    const analysis = await analyzePolicyContent(policy.content, policy.title);

    // Update report with analysis results
    await updateReportStatus(reportId, "completed", {
      keyPoints: JSON.stringify(analysis.keyPoints),
      impactAnalysis: JSON.stringify(analysis.impactAnalysis),
      recommendations: JSON.stringify(analysis.recommendations),
      visualData: JSON.stringify(analysis.visualData),
    });

    return analysis;
  } catch (error) {
    console.error("Failed to process analysis:", error);
    await updateReportStatus(reportId, "failed", {
      errorMessage: error instanceof Error ? error.message : "Unknown error",
    });
    throw error;
  }
}

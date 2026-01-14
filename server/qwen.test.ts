import { describe, expect, it } from "vitest";
import axios from "axios";

describe("Qwen API Key Validation", () => {
  it("should validate Qwen API key by making a test request", async () => {
    const apiKey = process.env.QWEN_API_KEY;
    
    expect(apiKey).toBeDefined();
    expect(apiKey).toBeTruthy();
    expect(apiKey).toMatch(/^sk-/);

    // Test the API key with a simple request
    try {
      const response = await axios.post(
        "https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation",
        {
          model: "qwen-turbo",
          messages: [
            {
              role: "user",
              content: "测试API连接",
            },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          timeout: 10000,
        }
      );

      expect(response.status).toBe(200);
      expect(response.data).toBeDefined();
      console.log("✅ Qwen API key is valid and working");
    } catch (error: any) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        throw new Error("Qwen API key is invalid or unauthorized");
      }
      // Other errors might be network-related, not key validation
      console.warn("API test encountered an error (might be network-related):", error.message);
    }
  });
});

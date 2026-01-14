import axios from 'axios';

const QWEN_API_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions";
const QWEN_API_KEY = process.env.QWEN_API_KEY;

async function testQwenAPI() {
  try {
    console.log("Testing Qwen API with enable_search=true...");
    
    const requestBody = {
      model: "qwen-plus",
      messages: [
        {
          role: "user",
          content: "请搜索关于数字经济的最新政策信息"
        }
      ],
      temperature: 0.7,
      top_p: 0.9,
      max_tokens: 500,
      extra_body: {
        enable_search: true,
      },
    };

    const response = await axios.post(QWEN_API_URL, requestBody, {
      headers: {
        Authorization: `Bearer ${QWEN_API_KEY}`,
        "Content-Type": "application/json",
      },
      timeout: 60000,
    });

    console.log("✅ API call successful!");
    console.log("Response:", response.data.choices[0].message.content.substring(0, 200));
  } catch (error) {
    console.error("❌ API call failed:", error.response?.data || error.message);
  }
}

testQwenAPI();

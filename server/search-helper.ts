import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export async function performSearch(query: string): Promise<{
  searchAnswer: string;
  resultPages: Array<{ title: string; url: string }>;
}> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5-mini",
      messages: [
        {
          role: "system",
          content: `You are an AI tools researcher. When asked about AI tools, provide detailed information about real, publicly available AI tools and products. Include their names, what they do, their website URLs, pricing models, and key features. Focus on newer or less well-known tools, not the big names like ChatGPT, Midjourney, Claude, GitHub Copilot, etc.`
        },
        {
          role: "user",
          content: `Research and list AI tools related to: "${query}". For each tool, provide the name, a brief description, the official website URL, category, pricing model, and key features. List at least 5 tools if possible.`
        }
      ],
      max_completion_tokens: 8192,
    });

    const content = response.choices[0]?.message?.content || "";
    return {
      searchAnswer: content,
      resultPages: [],
    };
  } catch (error) {
    console.error("Search helper error:", error);
    return { searchAnswer: "", resultPages: [] };
  }
}

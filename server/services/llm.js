import { GoogleGenerativeAI } from "@google/generative-ai";

export async function askGemini(prompt) {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is missing. Add it to server/.env.");
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || "gemini-3.8-flash" });
  const maxRetries = 3;

  for (let attempt = 0; ; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (error) {
      const status = error?.status ?? error?.message?.match(/\b(429|503)\b/)?.[1];
      if (![429, 503, "429", "503"].includes(status) || attempt >= maxRetries) throw error;

      const delay = 1000 * (2 ** attempt);
      console.warn(`Gemini returned ${status}; retrying in ${delay}ms (${attempt + 1}/${maxRetries}).`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

export function extractJson(text) {
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("AI returned an invalid JSON response.");
  return JSON.parse(cleaned.slice(start, end + 1));
}

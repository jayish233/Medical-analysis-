import "server-only";
import { GoogleGenAI, type Part } from "@google/genai";
import type { z } from "zod";

let client: GoogleGenAI | undefined;

function gemini(): GoogleGenAI {
  client ??= new GoogleGenAI({ apiKey: requiredEnv("GEMINI_API_KEY") });
  return client;
}

export function requiredEnv(name: "GEMINI_API_KEY" | "GEMINI_MODEL_FAST" | "GEMINI_MODEL_REASON"): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

/**
 * Structured-output call validated with Zod. One repair retry, then throws.
 * Logs ids, timings and token counts only. Never the content.
 */
export async function generateJson<T>(options: {
  model: string;
  system: string;
  parts: Part[];
  jsonSchema: Record<string, unknown>;
  envelope: z.ZodType<T>;
  logContext: Record<string, string>;
}): Promise<T> {
  const contents: Part[] = [...options.parts];
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const started = Date.now();
    const response = await gemini().models.generateContent({
      model: options.model,
      contents: [{ role: "user", parts: contents }],
      config: {
        systemInstruction: options.system,
        responseMimeType: "application/json",
        responseJsonSchema: options.jsonSchema,
      },
    });
    console.info(
      JSON.stringify({
        event: "gemini_call",
        ...options.logContext,
        model: options.model,
        attempt,
        ms: Date.now() - started,
        promptTokens: response.usageMetadata?.promptTokenCount,
        outputTokens: response.usageMetadata?.candidatesTokenCount,
      }),
    );

    const parsed = options.envelope.safeParse(safeJson(response.text));
    if (parsed.success) return parsed.data;
    contents.push({ text: "Your previous reply did not match the JSON schema. Reply again with valid JSON only." });
  }
  throw new Error("Gemini returned invalid JSON twice");
}

function safeJson(text: string | undefined): unknown {
  try {
    return JSON.parse(text ?? "");
  } catch {
    return undefined;
  }
}

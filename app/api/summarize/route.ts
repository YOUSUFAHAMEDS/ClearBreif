
import { NextRequest } from "next/server";

export const runtime = "nodejs";

const MAX_LENGTH = 12000;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const text = typeof body.text === "string" ? body.text : "";

    if (!text.trim()) {
      return Response.json(
        { error: "Please enter some text." },
        { status: 400 }
      );
    }

    if (text.length > MAX_LENGTH) {
      return Response.json(
        { error: "Text is too long." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return Response.json(
        { error: "Gemini API key is missing." },
        { status: 500 }
      );
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:streamGenerateContent?alt=sse",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Summarize the following text in simple English.
Give a one-sentence overview and 4-6 important bullet points.
Do not add information that is not in the original text.

Text:
${text}`
            }]
          }]
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => null);
      return Response.json(
        { error: error?.error?.message || "Gemini API request failed." },
        { status: response.status }
      );
    }

    if (!response.body) {
      return Response.json(
        { error: "No response received from Gemini." },
        { status: 502 }
      );
    }

    const decoder = new TextDecoder();

    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body!.getReader();
        let buffer = "";

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });

            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              if (!line.startsWith("data: ")) continue;

              try {
                const data = JSON.parse(line.slice(6));
                const output =
                  data.candidates?.[0]?.content?.parts
                    ?.map((part: { text?: string }) => part.text || "")
                    .join("");

                if (output) {
                  controller.enqueue(
                    new TextEncoder().encode(output)
                  );
                }
              } catch {
                // Ignore invalid stream chunks.
              }
            }
          }

          controller.close();
        } catch (error) {
          controller.error(error);
        } finally {
          reader.releaseLock();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });

  } catch {
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}

export const runtime = "nodejs";
import { NextRequest, NextResponse } from "next/server";
import pdf from "pdf-parse";

const OLLAMA_API_URL = "http://localhost:11434/api/generate";
const OLLAMA_MODEL = "gemma3:270m"; // You can change this to your desired Ollama model

export async function POST(req: NextRequest) {
  const data = await req.formData();
  const message = data.get("message") as string;
  const file = data.get("file") as File;

  let documentText = "";
  if (file) {
    try {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const pdfData = await pdf(buffer);
      documentText = pdfData.text;
    } catch (error: any) {
      console.error("Error parsing PDF:", error);
      return NextResponse.json(
        { text: "Error processing your PDF file.", error: error.message },
        { status: 500 }
      );
    }
  }

  let prompt = message;
  if (documentText) {
    prompt = `Based on the following document:\n\n"""\n${documentText}\n"""\n\nAnswer the following question: ${message}`;
  }

  try {
    const ollamaResponse = await fetch(OLLAMA_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt: prompt,
        stream: false, // For simplicity, not streaming for now
      }),
    });

    if (!ollamaResponse.ok) {
      const errorData = await ollamaResponse.text();
      console.error("Ollama API error:", ollamaResponse.status, errorData);
      return NextResponse.json(
        { text: `Error from Ollama API: ${ollamaResponse.statusText}`, error: errorData },
        { status: ollamaResponse.status }
      );
    }

    const ollamaData = await ollamaResponse.json();
    console.log("Ollama response:", ollamaData);
    const responseText = ollamaData.response;

    return NextResponse.json({ text: responseText });
  } catch (error: any) {
    console.error("Error communicating with Ollama:", error);
    return NextResponse.json(
      { text: "Sorry, I couldn't connect to the Ollama model.", error: error.message },
      { status: 500 }
    );
  }
}
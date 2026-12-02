import { NextResponse } from "next/server";
import mammoth from "mammoth";
import { extractText } from "unpdf";

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json(
        { error: "No resume file received." },
        { status: 400 }
      );
    }

    const fileName = (file.name || "").toLowerCase();
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let text = "";

    if (fileName.endsWith(".docx")) {
      const result = await mammoth.extractRawText({ buffer });
      text = result.value || "";
    } else if (fileName.endsWith(".pdf")) {
      const { text: pdfText } = await extractText(new Uint8Array(arrayBuffer), {
        mergePages: true,
      });
      text = Array.isArray(pdfText) ? pdfText.join(" ") : pdfText || "";
    } else if (fileName.endsWith(".txt") || fileName.endsWith(".md")) {
      text = buffer.toString("utf-8");
    } else {
      return NextResponse.json(
        { error: "Unsupported file type. Use .pdf, .docx, .txt, or .md." },
        { status: 400 }
      );
    }

    const cleaned = text.replace(/\s+/g, " ").trim();
    if (!cleaned) {
      return NextResponse.json(
        {
          error:
            "Could not extract readable text from that PDF (it may be a scanned image). Try the .docx file or paste your text.",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({ text: cleaned, fileName: file.name });
  } catch (error) {
    console.error("Resume parse error:", error);
    return NextResponse.json(
      { error: `Failed to parse resume: ${error.message || "Unknown error"}` },
      { status: 500 }
    );
  }
}
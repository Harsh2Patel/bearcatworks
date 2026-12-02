import { NextResponse } from "next/server";

function decodeEntities(text = "") {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMeta(html, pattern) {
  const match = html.match(pattern);
  return match && match[1] ? decodeEntities(match[1]) : "";
}

function extractBodySummary(html) {
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ");

  const paragraphs = [];
  const pRegex = /<(?:p|li)[^>]*>([\s\S]*?)<\/(?:p|li)>/gi;
  let match;

  while ((match = pRegex.exec(withoutScripts)) !== null && paragraphs.length < 6) {
    const clean = decodeEntities(match[1].replace(/<[^>]+>/g, " "));
    if (clean.length >= 45 && !/cookie|privacy policy|sign in|all rights reserved/i.test(clean)) {
      paragraphs.push(clean);
    }
  }

  return paragraphs;
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const rawUrl = (searchParams.get("url") || "").trim();

  if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) {
    return NextResponse.json(
      { ok: false, reason: "Invalid or missing job URL." },
      { status: 400 }
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(rawUrl, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      return NextResponse.json({
        ok: false,
        finalUrl: response.url || rawUrl,
        reason: `Employer portal returned status ${response.status} (often due to bot protection or login walls).`,
      });
    }

    const html = await response.text();
    const pageTitle =
      extractMeta(html, /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i) ||
      extractMeta(html, /<title[^>]*>([\s\S]*?)<\/title>/i);

    const description =
      extractMeta(html, /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']*)["']/i) ||
      extractMeta(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i);

    const highlights = extractBodySummary(html);

    return NextResponse.json({
      ok: true,
      finalUrl: response.url || rawUrl,
      pageTitle,
      description,
      highlights,
    });
  } catch (error) {
    clearTimeout(timeoutId);
    return NextResponse.json({
      ok: false,
      finalUrl: rawUrl,
      reason:
        error?.name === "AbortError"
          ? "Timed out while fetching the company job page."
          : "Could not read full page content directly from the company site.",
    });
  }
}
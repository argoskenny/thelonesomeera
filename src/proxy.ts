import { NextResponse, type NextRequest } from "next/server";
import { resolveLanguage } from "./lib/language";

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  const choice = request.nextUrl.searchParams.get("lang");
  const language = resolveLanguage(choice, request.cookies.get("tle-lang")?.value,
    headers.get("accept-language"));
  headers.set("x-tle-language", language);
  const response = NextResponse.next({ request: { headers } });
  if (choice === "en" || choice === "zh") {
    response.cookies.set("tle-lang", language, { path: "/", maxAge: 31536000, sameSite: "lax" });
  }
  return response;
}

export const config = { matcher: ["/", "/demo", "/demo/ai-hub", "/about", "/about/privacy", "/blog"] };

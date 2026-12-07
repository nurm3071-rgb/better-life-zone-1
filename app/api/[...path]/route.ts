import { NextResponse } from "next/server";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

const forwardedRequestHeaders = ["accept", "content-type", "cookie"] as const;
const forwardedResponseHeaders = [
  "cache-control",
  "content-type",
  "location",
  "retry-after",
  "www-authenticate",
] as const;
const maxRequestBodyBytes = 10 * 1024;

async function proxyApiRequest(request: Request, { params }: RouteContext) {
  const { path } = await params;
  if (!path.length || !["auth", "payments"].includes(path[0]) || path.some((part) => part === "." || part === "..")) {
    return NextResponse.json({ message: "API endpoint not found." }, { status: 404 });
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > maxRequestBodyBytes) {
    return NextResponse.json({ message: "Request body is too large." }, { status: 413 });
  }

  const apiBaseUrl = process.env.AUTH_API_URL || "http://127.0.0.1:4000";
  let upstreamUrl: URL;
  try {
    upstreamUrl = new URL(
      `/api/${path.map((part) => encodeURIComponent(part)).join("/")}`,
      apiBaseUrl,
    );
    if (!["http:", "https:"].includes(upstreamUrl.protocol)) throw new Error();
  } catch {
    return NextResponse.json({ message: "The API server URL is invalid." }, { status: 503 });
  }
  upstreamUrl.search = new URL(request.url).search;

  const headers = new Headers();
  for (const name of forwardedRequestHeaders) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  let body: ArrayBuffer | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    body = await request.arrayBuffer();
    if (body.byteLength > maxRequestBodyBytes) {
      return NextResponse.json({ message: "Request body is too large." }, { status: 413 });
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    return NextResponse.json(
      { message: "The API service is unavailable. Start the API and check MongoDB configuration." },
      { status: 503 },
    );
  }

  const responseHeaders = new Headers();
  for (const name of forwardedResponseHeaders) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  for (const cookie of upstream.headers.getSetCookie()) {
    responseHeaders.append("set-cookie", cookie);
  }

  const responseBody = request.method === "HEAD" || upstream.status === 204 || upstream.status === 304
    ? null
    : await upstream.arrayBuffer();
  return new Response(responseBody, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export const GET = proxyApiRequest;
export const HEAD = proxyApiRequest;
export const POST = proxyApiRequest;
export const PUT = proxyApiRequest;
export const PATCH = proxyApiRequest;
export const DELETE = proxyApiRequest;
export const OPTIONS = proxyApiRequest;

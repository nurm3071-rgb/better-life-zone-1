import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";

export const runtime = "nodejs";

export async function GET() {
  try {
    await connectToDatabase();
    return NextResponse.json({ database: "connected" });
  } catch (error) {
    console.error("Database health check failed.", {
      errorName: error instanceof Error ? error.name : "Error",
      errorCode:
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (typeof error.code === "string" || typeof error.code === "number")
          ? error.code
          : undefined,
    });
    return NextResponse.json(
      { database: "unavailable", message: "Database connection is unavailable." },
      { status: 503 },
    );
  }
}

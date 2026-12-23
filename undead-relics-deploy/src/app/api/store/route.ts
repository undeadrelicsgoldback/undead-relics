import { NextResponse } from "next/server";
import { getPublicStoreData } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPublicStoreData();
    return NextResponse.json(data);
  } catch (err) {
    console.error("Failed to load store data:", err);
    return NextResponse.json(
      { error: "Unable to load store inventory." },
      { status: 500 }
    );
  }
}

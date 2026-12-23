import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteLoreEntry } from "@/lib/store";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await deleteLoreEntry(id);
  if (!deleted) {
    return NextResponse.json(
      { error: "Lore entry not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ deleted: true });
}

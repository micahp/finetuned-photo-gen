import { NextResponse } from "next/server";
import { auth } from "@/lib/next-auth";

export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(
    {
      error:
        "Self-service account deletion is not available yet. Contact support to request account deletion.",
    },
    { status: 501 },
  );
}

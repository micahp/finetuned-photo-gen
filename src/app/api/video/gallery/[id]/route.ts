import { NextResponse } from "next/server";
import { auth } from "@/lib/next-auth";
import { prisma } from "@/lib/db";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    const result = await prisma.generatedVideo.deleteMany({
      where: {
        id,
        userId: session.user.id,
        status: { in: ["completed", "failed"] },
      },
    });
    if (!result.count)
      return NextResponse.json(
        { error: "Video not found or still processing" },
        { status: 404 },
      );
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to remove video from gallery" },
      { status: 500 },
    );
  }
}

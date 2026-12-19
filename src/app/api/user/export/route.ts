import { NextResponse } from "next/server";
import { auth } from "@/lib/next-auth";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const userId = session.user.id;
    const [user, images, videos, models] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          name: true,
          email: true,
          createdAt: true,
          subscriptionPlan: true,
          subscriptionStatus: true,
          credits: true,
          emailPreferences: true,
        },
      }),
      prisma.generatedImage.findMany({
        where: { userId },
        select: {
          id: true,
          prompt: true,
          imageUrl: true,
          generationParams: true,
          creditsUsed: true,
          createdAt: true,
        },
      }),
      prisma.generatedVideo.findMany({
        where: { userId },
        select: {
          id: true,
          prompt: true,
          videoUrl: true,
          generationParams: true,
          creditsUsed: true,
          createdAt: true,
        },
      }),
      prisma.userModel.findMany({
        where: { userId },
        select: {
          id: true,
          name: true,
          triggerWord: true,
          status: true,
          createdAt: true,
        },
      }),
    ]);
    if (!user)
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    return NextResponse.json(
      {
        user,
        images,
        videos,
        models,
        exportDate: new Date().toISOString(),
        note: "Metadata export. Media URLs may expire; binary files are not included.",
      },
      {
        headers: {
          "Cache-Control": "no-store",
          "Content-Disposition":
            'attachment; filename="fine-photos-export.json"',
        },
      },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to export account data" },
      { status: 500 },
    );
  }
}

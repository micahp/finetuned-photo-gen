import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/next-auth";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import { z } from "zod";

export async function PUT(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = z
      .object({
        currentPassword: z.string().min(1).max(1024),
        newPassword: z.string().min(8).max(72),
      })
      .safeParse(await req.json());
    if (!body.success || Buffer.byteLength(body.data.newPassword, "utf8") > 72)
      return NextResponse.json(
        {
          error:
            "Enter a current password and a new password of at least 8 characters (maximum 72 bytes)",
        },
        { status: 400 },
      );
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { password: true },
    });
    if (
      !user?.password ||
      !(await bcrypt.compare(body.data.currentPassword, user.password))
    )
      return NextResponse.json(
        { error: "Incorrect current password" },
        { status: 403 },
      );
    const result = await prisma.user.updateMany({
      where: { id: session.user.id, password: user.password },
      data: { password: await bcrypt.hash(body.data.newPassword, 12) },
    });
    if (!result.count)
      return NextResponse.json(
        { error: "Password changed concurrently. Try again." },
        { status: 409 },
      );
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to update password" },
      { status: 500 },
    );
  }
}

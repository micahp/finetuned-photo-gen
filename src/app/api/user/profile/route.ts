import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/next-auth";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import { z } from "zod";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, email: true, createdAt: true },
  });
  return user
    ? NextResponse.json({ success: true, data: user })
    : NextResponse.json({ error: "Account not found" }, { status: 404 });
}

export async function PUT(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const parsed = z
      .object({
        name: z.string().trim().min(1).max(100),
        email: z.string().trim().email().max(254),
        currentPassword: z.string().max(1024).optional(),
      })
      .safeParse(await req.json());
    if (!parsed.success)
      return NextResponse.json(
        { error: "Invalid profile information" },
        { status: 400 },
      );
    const { name, currentPassword } = parsed.data;
    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { email: true, password: true },
    });
    if (!user)
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    if (
      email !== user.email.toLowerCase() &&
      (!user.password ||
        !currentPassword ||
        !(await bcrypt.compare(currentPassword, user.password)))
    )
      return NextResponse.json(
        { error: "Current password required to change email" },
        { status: 403 },
      );
    const data = await prisma.user.update({
      where: { id: session.user.id },
      data: { name, email },
      select: { name: true, email: true, createdAt: true },
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002")
      return NextResponse.json(
        { error: "Email already in use" },
        { status: 409 },
      );
    return NextResponse.json(
      { error: "Unable to update profile" },
      { status: 500 },
    );
  }
}

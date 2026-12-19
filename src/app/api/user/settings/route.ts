import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/next-auth";
import { prisma } from "@/lib/db";
import { z } from "zod";
const defaults = {
  emailNotifications: true,
  marketingEmails: false,
  generationNotifications: true,
  billingNotifications: true,
};
const schema = z
  .object({
    emailNotifications: z.boolean().optional(),
    marketingEmails: z.boolean().optional(),
    generationNotifications: z.boolean().optional(),
    billingNotifications: z.boolean().optional(),
  })
  .strict();
function settings(value: unknown) {
  const source =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  return {
    ...defaults,
    ...Object.fromEntries(
      Object.keys(defaults)
        .filter((k) => typeof source[k] === "boolean")
        .map((k) => [k, source[k]]),
    ),
  };
}
export async function GET() {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { emailPreferences: true },
  });
  if (!user)
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  return NextResponse.json({
    success: true,
    data: settings(user.emailPreferences),
  });
}
export async function PUT(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success)
      return NextResponse.json({ error: "Invalid settings" }, { status: 400 });
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { emailPreferences: true },
    });
    if (!user)
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    const existing =
      user.emailPreferences &&
      typeof user.emailPreferences === "object" &&
      !Array.isArray(user.emailPreferences)
        ? user.emailPreferences
        : {};
    const data = { ...settings(existing), ...parsed.data };
    await prisma.user.update({
      where: { id: session.user.id },
      data: { emailPreferences: { ...existing, ...data } },
    });
    return NextResponse.json({ success: true, data });
  } catch {
    return NextResponse.json(
      { error: "Unable to save settings" },
      { status: 500 },
    );
  }
}

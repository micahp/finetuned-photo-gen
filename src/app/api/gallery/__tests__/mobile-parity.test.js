/** @jest-environment node */
import { NextRequest } from "next/server";
import { auth } from "@/lib/next-auth";
import { prisma } from "@/lib/db";
import { GET as photoGallery } from "../route";
import { GET as videoGallery } from "../../video/gallery/route";
import { DELETE as removeVideo } from "../../video/gallery/[id]/route";

jest.mock("@/lib/next-auth", () => ({ auth: jest.fn() }));
jest.mock("@/lib/db", () => ({
  prisma: {
    generatedImage: { findMany: jest.fn(), count: jest.fn() },
    generatedVideo: {
      findMany: jest.fn(),
      count: jest.fn(),
      deleteMany: jest.fn(),
    },
  },
}));
jest.mock("@/lib/cloudflare-images-service", () => ({
  CloudflareImagesService: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  auth.mockResolvedValue({ user: { id: "owner" } });
  for (const model of [prisma.generatedImage, prisma.generatedVideo]) {
    model.findMany.mockResolvedValue([]);
    model.count.mockResolvedValue(0);
  }
});

test("photo filtering and count share the same owner and filters before pagination", async () => {
  const res = await photoGallery(
    new NextRequest(
      "http://localhost/api/gallery?page=2&limit=12&search=cat&modelId=flux&aspectRatio=1%3A1&dateRange=week&orderBy=prompt",
    ),
  );
  expect(res.status).toBe(200);
  const query = prisma.generatedImage.findMany.mock.calls[0][0];
  expect(query).toMatchObject({
    where: {
      userId: "owner",
      prompt: { contains: "cat", mode: "insensitive" },
      AND: [
        { generationParams: { path: ["model"], equals: "flux" } },
        { generationParams: { path: ["aspectRatio"], equals: "1:1" } },
      ],
      createdAt: { gte: expect.any(Date) },
    },
    orderBy: { prompt: "asc" },
    skip: 12,
    take: 12,
  });
  expect(prisma.generatedImage.count).toHaveBeenCalledWith({
    where: query.where,
  });
});

test("video filtering is scoped to current user and sorting is validated", async () => {
  const res = await videoGallery(
    new NextRequest(
      "http://localhost/api/video/gallery?search=cat&dateRange=month&orderBy=prompt&order=asc",
    ),
  );
  expect(res.status).toBe(200);
  const query = prisma.generatedVideo.findMany.mock.calls[0][0];
  expect(query).toMatchObject({
    where: {
      userId: "owner",
      prompt: { contains: "cat" },
      createdAt: { gte: expect.any(Date) },
    },
    orderBy: { prompt: "asc" },
  });
  expect(prisma.generatedVideo.count).toHaveBeenCalledWith({
    where: query.where,
  });
});

test("video removal cannot delete another user or a processing video", async () => {
  prisma.generatedVideo.deleteMany.mockResolvedValue({ count: 0 });
  const req = new NextRequest("http://localhost/api/video/gallery/foreign");
  expect(
    (await removeVideo(req, { params: Promise.resolve({ id: "foreign" }) }))
      .status,
  ).toBe(404);
  expect(prisma.generatedVideo.deleteMany).toHaveBeenCalledWith({
    where: {
      id: "foreign",
      userId: "owner",
      status: { in: ["completed", "failed"] },
    },
  });
  prisma.generatedVideo.deleteMany.mockResolvedValue({ count: 1 });
  expect(
    (await removeVideo(req, { params: Promise.resolve({ id: "mine" }) }))
      .status,
  ).toBe(200);
});

test("unauthenticated requests never query gallery records", async () => {
  auth.mockResolvedValue(null);
  const req = new NextRequest("http://localhost/api/gallery");
  expect((await photoGallery(req)).status).toBe(401);
  expect((await videoGallery(req)).status).toBe(401);
  expect(
    (await removeVideo(req, { params: Promise.resolve({ id: "mine" }) }))
      .status,
  ).toBe(401);
  expect(prisma.generatedImage.findMany).not.toHaveBeenCalled();
  expect(prisma.generatedVideo.findMany).not.toHaveBeenCalled();
  expect(prisma.generatedVideo.deleteMany).not.toHaveBeenCalled();
});

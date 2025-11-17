import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { readPosts, writePosts } from "@/lib/storage";
import { generatePosts } from "@/lib/postAgent";
import { GenerationRequest, ScheduledPost } from "@/lib/types";

export async function GET() {
  const posts = await readPosts();
  posts.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  return NextResponse.json({ posts });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const posts = await readPosts();

  if (body.generation) {
    const generation = body.generation as GenerationRequest;
    const count = Math.min(Math.max(generation.numberOfPosts ?? 1, 1), 14);
    generation.numberOfPosts = count;
    if (!generation.platforms?.length) {
      return NextResponse.json({ error: "At least one platform is required" }, { status: 400 });
    }

    const generated = generatePosts(generation);
    await writePosts([...posts, ...generated]);
    return NextResponse.json({ posts: generated }, { status: 201 });
  }

  if (body.post) {
    const post = body.post as Omit<ScheduledPost, "id" | "status" | "createdAt">;
    if (!post.caption || !post.platform || !post.scheduledAt) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const scheduled: ScheduledPost = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      status: "scheduled",
      error: undefined,
      ...post,
    };

    await writePosts([...posts, scheduled]);
    return NextResponse.json({ post: scheduled }, { status: 201 });
  }

  return NextResponse.json({ error: "Unsupported operation" }, { status: 400 });
}

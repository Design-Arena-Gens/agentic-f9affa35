import { NextResponse } from "next/server";
import { readPosts, writePosts } from "@/lib/storage";
import { postToFacebook, postToInstagram } from "@/lib/socialClients";
import { ScheduledPost } from "@/lib/types";

async function dispatchPost(post: ScheduledPost) {
  if (post.platform === "facebook") {
    await postToFacebook(post);
  } else {
    await postToInstagram(post);
  }
}

export async function POST() {
  const posts = await readPosts();
  const now = new Date();
  const processed: ScheduledPost[] = [];

  for (const post of posts) {
    if (post.status !== "scheduled") continue;
    if (new Date(post.scheduledAt) > now) continue;

    try {
      await dispatchPost(post);
      post.status = "posted";
      post.error = undefined;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      post.status = "failed";
      post.error = message;
    }
    processed.push(post);
  }

  if (processed.length) {
    await writePosts(posts);
  }

  const result = {
    processed: processed.length,
    posted: processed.filter((post) => post.status === "posted").length,
    failed: processed.filter((post) => post.status === "failed").length,
    details: processed,
  };

  return NextResponse.json(result);
}


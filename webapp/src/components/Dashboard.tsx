"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, FormEvent } from "react";
import type { GenerationRequest, Platform, ScheduledPost } from "@/lib/types";

const tones: GenerationRequest["tone"][] = ["playful", "professional", "bold", "friendly"];
const cadences: GenerationRequest["cadence"][] = ["daily", "weekly", "biweekly"];

function formatDate(value: string) {
  try {
    const date = new Date(value);
    return new Intl.DateTimeFormat("en", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  } catch {
    return value;
  }
}

type Message = { type: "success" | "error"; text: string } | null;

export function Dashboard() {
  const [posts, setPosts] = useState<ScheduledPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [saving, setSaving] = useState(false);
  const [runningAgent, setRunningAgent] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  const [formState, setFormState] = useState<GenerationRequest>({
    brandName: "",
    audience: "",
    offer: "",
    tone: "friendly",
    callToAction: "",
    imageTheme: "",
    platforms: ["instagram"],
    numberOfPosts: 3,
    cadence: "weekly",
  });

  const [includeFacebook, includeInstagram] = useMemo(
    () => [
      formState.platforms.includes("facebook"),
      formState.platforms.includes("instagram"),
    ],
    [formState.platforms],
  );

  async function fetchPosts() {
    setLoadingPosts(true);
    try {
      const response = await fetch("/api/posts");
      if (!response.ok) throw new Error("Failed to load posts");
      const data = (await response.json()) as { posts: ScheduledPost[] };
      setPosts(data.posts);
    } catch (error) {
      console.error(error);
      setMessage({ type: "error", text: "Unable to load scheduled posts." });
    } finally {
      setLoadingPosts(false);
    }
  }

  useEffect(() => {
    void fetchPosts();
  }, []);

  function updatePlatforms(platform: Platform) {
    setFormState((prev) => {
      const exists = prev.platforms.includes(platform);
      if (exists && prev.platforms.length === 1) {
        return prev;
      }
      if (exists) {
        return { ...prev, platforms: prev.platforms.filter((p) => p !== platform) };
      }
      return { ...prev, platforms: [...prev.platforms, platform] };
    });
  }

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ generation: formState }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error((data.error as string) || "Failed to create posts");
      }

      setMessage({
        type: "success",
        text: "Posts generated and scheduled.",
      });
      await fetchPosts();
    } catch (error) {
      const text = error instanceof Error ? error.message : "Unexpected error";
      setMessage({ type: "error", text });
    } finally {
      setSaving(false);
    }
  }

  async function handleAgentRun() {
    setRunningAgent(true);
    setMessage(null);
    try {
      const response = await fetch("/api/agent/run", { method: "POST" });
      if (!response.ok) throw new Error("Agent run failed");
      const result = await response.json();
      const summary = `Agent processed ${result.processed} posts (${result.posted} posted, ${result.failed} failed).`;
      setMessage({ type: "success", text: summary });
      await fetchPosts();
    } catch (error) {
      const text = error instanceof Error ? error.message : "Unexpected error";
      setMessage({ type: "error", text });
    } finally {
      setRunningAgent(false);
    }
  }

  const scheduled = posts.filter((post) => post.status === "scheduled");
  const posted = posts.filter((post) => post.status === "posted");
  const failed = posts.filter((post) => post.status === "failed");

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-12 lg:px-12">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold text-slate-900">Autonomous Social Agent</h1>
        <p className="text-slate-600">
          Create campaign briefs, generate tailored Instagram and Facebook posts, schedule them,
          and dispatch automatically through the Meta Graph API.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void fetchPosts()}
            className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            disabled={loadingPosts}
          >
            {loadingPosts ? "Refreshing..." : "Refresh queue"}
          </button>
          <button
            type="button"
            onClick={() => void handleAgentRun()}
            className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-60"
            disabled={runningAgent}
          >
            {runningAgent ? "Running agent..." : "Run agent now"}
          </button>
        </div>
        {message && (
          <div
            className={`rounded-md border px-4 py-3 text-sm ${
              message.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {message.text}
          </div>
        )}
      </header>

      <section className="grid gap-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:grid-cols-[1.5fr_1fr]">
        <form className="space-y-5" onSubmit={handleGenerate}>
          <h2 className="text-xl font-semibold text-slate-900">Campaign instructions</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Brand name
              <input
                required
                value={formState.brandName}
                onChange={(event) => setFormState({ ...formState, brandName: event.target.value })}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Audience
              <input
                required
                value={formState.audience}
                onChange={(event) => setFormState({ ...formState, audience: event.target.value })}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Offer or focus
            <input
              required
              value={formState.offer}
              onChange={(event) => setFormState({ ...formState, offer: event.target.value })}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Call to action
            <input
              required
              value={formState.callToAction}
              onChange={(event) => setFormState({ ...formState, callToAction: event.target.value })}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Image theme
            <input
              required
              value={formState.imageTheme}
              onChange={(event) => setFormState({ ...formState, imageTheme: event.target.value })}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
              placeholder="e.g. minimal workspace, sunset city, product flatlay"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Tone
              <select
                value={formState.tone}
                onChange={(event) =>
                  setFormState({ ...formState, tone: event.target.value as GenerationRequest["tone"] })
                }
                className="rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
              >
                {tones.map((tone) => (
                  <option key={tone} value={tone}>
                    {tone.charAt(0).toUpperCase() + tone.slice(1)}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Cadence
              <select
                value={formState.cadence}
                onChange={(event) =>
                  setFormState({
                    ...formState,
                    cadence: event.target.value as GenerationRequest["cadence"],
                  })
                }
                className="rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
              >
                {cadences.map((cadence) => (
                  <option key={cadence} value={cadence}>
                    {cadence.charAt(0).toUpperCase() + cadence.slice(1)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Number of posts
            <input
              type="number"
              min={1}
              max={14}
              value={formState.numberOfPosts}
              onChange={(event) =>
                setFormState({ ...formState, numberOfPosts: Number(event.target.value) })
              }
              className="w-32 rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
            />
          </label>

          <div className="space-y-2">
            <span className="text-sm font-medium text-slate-700">Platforms</span>
            <div className="flex flex-wrap gap-3">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={includeInstagram}
                  onChange={() => updatePlatforms("instagram")}
                />
                Instagram
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={includeFacebook}
                  onChange={() => updatePlatforms("facebook")}
                />
                Facebook
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-slate-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? "Generating…" : "Generate & schedule"}
          </button>
        </form>

        <aside className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
            Deployment checklist
          </h3>
          <ul className="space-y-3 text-sm text-slate-700">
            <li>
              1. Add Meta credentials in Vercel env: <code>FACEBOOK_PAGE_ID</code>,{" "}
              <code>FACEBOOK_PAGE_ACCESS_TOKEN</code>,{" "}
              <code>INSTAGRAM_BUSINESS_ACCOUNT_ID</code>, <code>INSTAGRAM_ACCESS_TOKEN</code>.
            </li>
            <li>
              2. Configure the Facebook Page to grant Instagram permissions and enable{" "}
              <em>instagram_basic</em>, <em>pages_manage_posts</em>, <em>instagram_content_publish</em>.
            </li>
            <li>3. Schedule posts here and run the agent or wire it into a cron job.</li>
            <li>4. Monitor failures and retry after refreshing tokens.</li>
          </ul>
        </aside>
      </section>

      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-slate-900">Queue overview</h2>
          <div className="flex flex-wrap gap-2 text-sm text-slate-600">
            <span className="rounded-full bg-slate-900/5 px-3 py-1">
              Scheduled: {scheduled.length}
            </span>
            <span className="rounded-full bg-emerald-600/10 px-3 py-1 text-emerald-700">
              Posted: {posted.length}
            </span>
            <span className="rounded-full bg-rose-600/10 px-3 py-1 text-rose-700">
              Failed: {failed.length}
            </span>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Platform</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Scheduled</th>
                <th className="px-4 py-3">Caption</th>
                <th className="px-4 py-3">Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {posts.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    No posts yet. Provide campaign instructions to generate your first batch.
                  </td>
                </tr>
              )}
              {posts.map((post) => (
                <tr key={post.id} className="hover:bg-slate-50/50">
                  <td className="whitespace-nowrap px-4 py-3 capitalize text-slate-700">
                    {post.platform}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        post.status === "posted"
                          ? "bg-emerald-100 text-emerald-700"
                          : post.status === "failed"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {post.status}
                    </span>
                    {post.error && (
                      <div className="mt-1 text-xs text-rose-600">Error: {post.error}</div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {formatDate(post.scheduledAt)}
                  </td>
                  <td className="max-w-md px-4 py-3 text-slate-700">
                    <div className="max-h-32 overflow-y-auto whitespace-pre-wrap">{post.caption}</div>
                  </td>
                  <td className="px-4 py-3">
                    {post.imageUrl ? (
                      <Image
                        src={post.imageUrl}
                        alt="Preview"
                        width={80}
                        height={80}
                        className="h-20 w-20 rounded-md object-cover"
                      />
                    ) : (
                      <span className="text-xs text-slate-500">No image</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

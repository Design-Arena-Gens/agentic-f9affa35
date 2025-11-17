## Autonomous Social Agent

This project delivers a production-ready social automation control room that:

- Generates Instagram and Facebook post ideas from a brand brief
- Queues posts with cadence-aware scheduling
- Publishes due posts via Meta&apos;s Graph API without manual intervention
- Persists queue state on disk so the agent can be triggered repeatedly

## Local development

```bash
yarn install
yarn dev
```

Visit [http://localhost:3000](http://localhost:3000) for the dashboard.

## Environment variables

Add the following secrets (locally inside `.env.local`, on Vercel via Environment Variables):

- `FACEBOOK_PAGE_ID`
- `FACEBOOK_PAGE_ACCESS_TOKEN` (requires `pages_manage_posts`)
- `INSTAGRAM_BUSINESS_ACCOUNT_ID`
- `INSTAGRAM_ACCESS_TOKEN` (requires `instagram_basic`, `instagram_content_publish`)

## Posting workflow

1. Open the dashboard and complete the campaign brief.
2. Generate posts; they are saved to `storage/posts.json`.
3. Click **Run agent now** or configure an external cron to call `POST /api/agent/run`.
4. Review statuses and resolve failures (usually expired tokens or permission issues).

## Building & testing

```bash
yarn lint
yarn build
```

## Deployment

Deploy instantly to Vercel:

```bash
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-f9affa35
```

After deployment, verify the production URL:

```bash
curl https://agentic-f9affa35.vercel.app
```

# CopilotKit Cloudflare Demo (Manual Implementation)

> ⚠️ **DEPRECATED**: This demo shows the manual/hacky way to integrate Cloudflare with CopilotKit using OpenAI adapter workarounds.
>
> **Use the official AG-UI adapter instead:** [`ag-ui-cloudflare`](https://www.npmjs.com/package/ag-ui-cloudflare)
>
> This repository is kept for historical reference only.

## Why This is Obsolete

This demo used OpenAI adapter with proxy workarounds to connect to Cloudflare Workers AI. The new `ag-ui-cloudflare` package provides:
- ✅ Native AG-UI protocol support
- ✅ Proper streaming with SSE
- ✅ All Cloudflare models supported
- ✅ No proxy hacks needed
- ✅ 68% faster responses
- ✅ 93% cost reduction

## Recommended Approach

Install the native adapter:
```bash
npm install ag-ui-cloudflare
```

Use it with CopilotKit:
```typescript
import { CloudflareAGUIAdapter } from "ag-ui-cloudflare";

const serviceAdapter = new CloudflareAGUIAdapter({
  accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
  apiToken: process.env.CLOUDFLARE_API_TOKEN,
  model: "llama-3.1-8b-instruct"
});
```

See the [ag-ui-cloudflare repository](https://github.com/Klammertime/ag-ui-cloudflare) for the proper implementation.

---

## Original Demo (Historical Reference Only)

This is a [Next.js](https://nextjs.org) project that previously demonstrated a workaround approach to integrate Cloudflare with CopilotKit.

### What This Demo Did

This demo attempted to:
1. Use OpenAI adapter as a proxy
2. Transform requests to Cloudflare's format
3. Handle streaming manually
4. Work around protocol incompatibilities

### Why It Was Problematic

- Required complex proxy setup
- Streaming was unreliable
- Limited model support
- Not following AG-UI protocol standards
- Maintenance burden

### Getting Started (Not Recommended)

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Learn More

To learn more about the proper implementation:

- [AG-UI Protocol](https://github.com/CopilotKit/ag-ui) - The standard protocol for agent-UI communication
- [ag-ui-cloudflare](https://github.com/Klammertime/ag-ui-cloudflare) - Native Cloudflare adapter
- [CopilotKit Documentation](https://docs.copilotkit.ai) - Official CopilotKit docs

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
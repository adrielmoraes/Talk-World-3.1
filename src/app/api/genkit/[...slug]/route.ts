// src/app/api/genkit/[...slug]/route.ts
import {NextRequest} from 'next/server';
import {createApp} from '@genkit-ai/next';

// This is required to make the flows available in the dev UI.
import '@/ai/dev';

const app = createApp({
  // By default, the Genkit Next.js plugin will serve the Genkit
  // dev UI at /genkit. If you want to change this, you can
  // specify a different path here.
  // devUI: {
  //   path: '/my-dev-ui-path',
  // },
});

export async function GET(
  req: NextRequest,
  {params}: {params: {slug: string[]}}
) {
  return await app.handleRequest(req, {params});
}

export async function POST(
  req: NextRequest,
  {params}: {params: {slug: string[]}}
) {
  return await app.handleRequest(req, {params});
}

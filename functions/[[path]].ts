/**
 * Cloudflare Pages Functions adapter.
 * Routes all /api/*, /auth/*, /media/*, and /ws traffic to the Cloudflare Worker handler
 * so Cloudflare Pages never serves index.html (<!doctype html>) for backend API routes.
 */
import worker, { type Env } from '../cloudflare/worker';

interface PagesContext {
  request: Request;
  env: Env;
  next: () => Promise<Response>;
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const { pathname } = new URL(context.request.url);
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/auth/') ||
    pathname.startsWith('/media/') ||
    pathname === '/ws'
  ) {
    return worker.fetch(context.request, context.env);
  }
  return context.next();
}

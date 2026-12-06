/**
 * Vercel API entry point.
 *
 * Vercel scans the api/ directory and creates a serverless function for each
 * file it finds. This file re-exports the fully-configured Express app from
 * server.ts so that every /api/* route registered there is handled by a single
 * Vercel Function — no routes are duplicated here.
 *
 * The default export is the Express app instance. Vercel's Node.js runtime
 * accepts an Express app as a default export and wraps it as a handler
 * automatically.
 *
 * Static frontend assets in public/ continue to be served directly by
 * Vercel's CDN; they never reach this function.
 */
export { default } from '../server.ts';

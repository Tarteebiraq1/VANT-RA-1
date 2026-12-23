import type { APIRoute } from 'astro';
export const GET: APIRoute = ({ site }) => new Response(`User-agent: *\nAllow: /\n${site && !site.hostname.endsWith('.example') ? `\nSitemap: ${new URL('/sitemap.xml', site)}\n` : ''}`, { headers: { 'content-type': 'text/plain' } });

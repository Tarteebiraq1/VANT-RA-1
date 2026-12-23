import type { APIRoute } from 'astro';
import { projects } from '../data/projects';
const pages = ['/', ...projects.map((p) => `/projects/${p.slug}.html`), '/contact.html'];
export const GET: APIRoute = ({ site }) => {
  const open = !!site && !site.hostname.endsWith('.example'), at = (p: string) => new URL(p, site).href, iq = (p: string) => at('/iq' + (p === '/' ? '/index.html' : p));
  const body = open ? pages.flatMap((p) => [at(p), iq(p)].map((loc) => `<url><loc>${loc}</loc><xhtml:link rel="alternate" hreflang="en" href="${at(p)}"/><xhtml:link rel="alternate" hreflang="ar-IQ" href="${iq(p)}"/><xhtml:link rel="alternate" hreflang="x-default" href="${at(p)}"/></url>`)).join('\n') : '<!-- Empty until `site` in astro.config.mjs is the live domain. -->';
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`, { headers: { 'content-type': 'application/xml' } });
};

import {useEffect} from 'react';

export const DEFAULT_SITE_TITLE = 'Rogha (روغه) | Intellectual Club in Peshawar';
export const DEFAULT_SITE_DESCRIPTION =
  "Join Rogha (روغه), Peshawar's intellectual community club hosting tea debates, heritage walks, and honest conversations. Explore and register online.";
export const DEFAULT_OG_IMAGE = '/og-image.jpg';

interface SeoHeadProps {
  title: string;
  description: string;
  canonicalPath?: string;
  imageUrl?: string;
  type?: 'website' | 'article';
  noIndex?: boolean;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(url: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

function toAbsoluteUrl(urlOrPath: string): string {
  const origin = window.location.origin;
  if (!urlOrPath) return `${origin}${DEFAULT_OG_IMAGE}`;
  if (/^https?:\/\//.test(urlOrPath)) return urlOrPath;
  return `${origin}${urlOrPath.startsWith('/') ? '' : '/'}${urlOrPath}`;
}

export function SeoHead({
  title,
  description,
  canonicalPath,
  imageUrl,
  type = 'website',
  noIndex = false,
  jsonLd,
}: SeoHeadProps) {
  const jsonLdString = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    const cleanPath = canonicalPath ?? window.location.pathname;
    const canonicalUrl = `${window.location.origin}${cleanPath === '/' ? '/' : cleanPath}`;
    const absImage = toAbsoluteUrl(imageUrl || DEFAULT_OG_IMAGE);

    document.title = title;
    setMetaTag('name', 'description', description);
    setMetaTag('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
    setCanonical(canonicalUrl);

    setMetaTag('property', 'og:type', type);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:image', absImage);

    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', absImage);

    const scriptId = 'rogha-page-jsonld';
    const existing = document.getElementById(scriptId);
    if (jsonLdString) {
      const script =
        existing instanceof HTMLScriptElement ? existing : document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.textContent = jsonLdString;
      if (!existing) document.head.appendChild(script);
    } else if (existing) {
      existing.remove();
    }

    return () => {
      const stale = document.getElementById(scriptId);
      if (stale && jsonLdString) {
        stale.remove();
      }
    };
  }, [title, description, canonicalPath, imageUrl, type, noIndex, jsonLdString]);

  return null;
}

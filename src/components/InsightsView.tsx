import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Locale } from '../types';
import { MarkdownRenderer } from '../utils/markdownRenderer';
import { optimizeImageUrl } from './SafeImage';

// ─── Types ───────────────────────────────────────────────────────────────────
interface AzArticle {
  id: string;
  createdAt: string;
  updatedAt: string;
  title: string;
  slug: string;
  category: string;
  summary: string;
  content: string;
  coverImage: string;
  author: string;
  isPublished: boolean;
  publishedAt: string | null;
  isFeatured: boolean;
  viewCount: number;
  seoTitle?: string;
  seoDescription?: string;
  translations?: Record<string, { title?: string; summary?: string; content?: string }>;
}

function getArticleText(art: AzArticle | null | undefined, field: 'title' | 'summary' | 'content', locale: Locale): string {
  if (!art) return '';
  const tr = art.translations?.[locale]?.[field];
  if (tr && tr.trim()) return tr;
  return art[field] || '';
}

// ─── Filter labels ────────────────────────────────────────────────────────────
const FILTER_LABELS = ['All', 'Export Guides', 'Market Research', 'Trade Terms', 'Regulations', 'Product Analysis'] as const;
type FilterLabel = typeof FILTER_LABELS[number];

// Map display labels → actual API categories
const FILTER_MAP: Record<FilterLabel, string | null> = {
  'All': null,
  'Export Guides': 'Export Guides',
  'Market Research': 'Market Research',
  'Trade Terms': 'Trade Terms',
  'Regulations': 'Regulations',
  'Product Analysis': 'Product Analysis',
};

// Locale-aware category labels
// Category filter pills removed from the Insights view.

// ─── Helpers ─────────────────────────────────────────────────────────────────
function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function fmtDateLong(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

function readingMins(text: string): number {
  return Math.max(1, Math.ceil((text?.trim().split(/\s+/).length || 0) / 200));
}

function stripBBCode(t: string) {
  return (t || '').replace(/\[\/?[^\]]*\]/g, '').trim();
}

function exc(text: string, max = 110) {
  const c = stripBBCode(text);
  return c.length > max ? c.slice(0, max).trimEnd() + '…' : c;
}

// ─── BBCode & Markdown renderer ──────────────────────────────────────────────
function renderBBCode(text: string): React.ReactNode {
  if (!text) return null;
  return <MarkdownRenderer content={text} />;
}

// ─── Share Modal ──────────────────────────────────────────────────────────────
const ShareModal: React.FC<{ article: AzArticle; onClose: () => void }> = ({ article, onClose }) => {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}${window.location.pathname}#insights/${article.slug}`;
  const text = `${article.title} — AZEXBUY`;

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', h);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', h);
      document.body.style.overflow = originalOverflow;
    };
  }, [onClose]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); } catch {
      const el = document.createElement('textarea');
      el.value = url; document.body.appendChild(el); el.select();
      document.execCommand('copy'); document.body.removeChild(el);
    }
    setCopied(true); setTimeout(() => setCopied(false), 2500);
  };

  const platforms = [
    { label: 'LinkedIn', icon: 'fa-brands fa-linkedin-in', bg: '#0A66C2', href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}` },
    { label: 'X', icon: 'fa-brands fa-x-twitter', bg: '#000', href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}` },
    { label: 'WhatsApp', icon: 'fa-brands fa-whatsapp', bg: '#25D366', href: `https://wa.me/?text=${encodeURIComponent(text + '\n' + url)}` },
    { label: 'Telegram', icon: 'fa-brands fa-telegram', bg: '#229ED9', href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}` },
    { label: 'Email', icon: 'fa-solid fa-envelope', bg: '#4B5563', href: `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(url)}` },
    { label: 'Facebook', icon: 'fa-brands fa-facebook-f', bg: '#1877F2', href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
  ];

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 relative">
        <div className="flex items-center justify-between mb-5">
          <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#17231D' }}>Share Article</h3>
          <button onClick={onClose} className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: '#F8F8F3' }}>
            <i className="fa-solid fa-xmark" style={{ fontSize: '11px', color: '#7C857D' }}></i>
          </button>
        </div>
        {article.coverImage && (
          <div className="flex gap-3 items-center rounded-xl p-3 mb-5" style={{ backgroundColor: '#F8F8F3' }}>
            <img
              src={optimizeImageUrl(article.coverImage, 96)}
              alt=""
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              className="w-11 h-11 rounded-lg object-cover shrink-0"
            />
            <p style={{ fontSize: '11px', fontWeight: 600, color: '#17231D', lineHeight: 1.4 }} className="line-clamp-2">{article.title}</p>
          </div>
        )}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {platforms.map((p) => (
            <a key={p.label} href={p.href} target="_blank" rel="noopener noreferrer"
              className="text-white rounded-xl py-2.5 flex flex-col items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-85"
              style={{ backgroundColor: p.bg }}>
              <i className={`${p.icon}`} style={{ fontSize: '16px' }}></i>
              <span style={{ fontSize: '9px', fontWeight: 700 }}>{p.label}</span>
            </a>
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-xl p-2.5" style={{ backgroundColor: '#F8F8F3' }}>
          <span className="truncate flex-1 font-medium" style={{ fontSize: '9px', color: '#7C857D' }}>{url}</span>
          <button onClick={copy} className="shrink-0 px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
            style={{ backgroundColor: copied ? '#00B58D' : '#00243E', color: '#fff', fontSize: '11px', fontWeight: 700 }}>
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

const ARTICLE_DETAIL_LANGS = [
  { code: 'AZ', label: 'Azərbaycan' },
  { code: 'EN', label: 'English' },
  { code: 'TR', label: 'Türkçe' },
  { code: 'RU', label: 'Русский' },
  { code: 'AR', label: 'العربية' },
  { code: 'ES', label: 'Español' },
] as const;

// ─── Article Detail ───────────────────────────────────────────────────────────
const ArticleDetail: React.FC<{
  article: AzArticle;
  initialLang: string;
  onBack: () => void;
  onShare: (a: AzArticle) => void;
}> = ({ article, initialLang, onBack, onShare }) => {
  const [postLang, setPostLang] = useState<string>(initialLang || 'AZ');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const [liveTranslations, setLiveTranslations] = useState<Record<string, { title?: string; summary?: string; content?: string }>>(
    () => article.translations || {}
  );
  const [translating, setTranslating] = useState(false);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const selectPostLang = async (lang: string) => {
    setLangMenuOpen(false);
    setPostLang(lang);
    if (lang === 'AZ') return;
    const existing = liveTranslations[lang];
    if (existing && (existing.title || existing.content)) return;
    setTranslating(true);
    try {
      const azTitle = article.translations?.AZ?.title || article.title || '';
      const azSummary = article.translations?.AZ?.summary || article.summary || '';
      const azContent = article.translations?.AZ?.content || article.content || '';
      const r = await fetch('/api/azexbuy/articles/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: article.id,
          title: azTitle,
          summary: azSummary,
          content: azContent,
          sourceLang: 'AZ',
          targetLang: lang,
        }),
      });
      if (r.ok) {
        const data = await r.json();
        if (data?.translation) {
          setLiveTranslations(prev => ({ ...prev, [lang]: data.translation }));
        }
      }
    } catch {
      // keep fallback text
    } finally {
      setTranslating(false);
    }
  };

  const activeTitle = postLang === 'AZ'
    ? (article.translations?.AZ?.title || article.title)
    : (liveTranslations[postLang]?.title || article.title);
  const activeSummary = postLang === 'AZ'
    ? (article.translations?.AZ?.summary || article.summary)
    : (liveTranslations[postLang]?.summary || article.summary);
  const activeContent = postLang === 'AZ'
    ? (article.translations?.AZ?.content || article.content)
    : (liveTranslations[postLang]?.content || article.content);

  const mins = readingMins(activeContent || activeSummary || '');
  return (
    <div style={{ backgroundColor: '#F8F8F3', minHeight: '100vh' }} dir={postLang === 'AR' ? 'rtl' : 'ltr'}>
      <div style={{ backgroundColor: '#fff', borderBottom: '1px solid #E8EAE3', position: 'sticky', top: 0, zIndex: 30 }}>
        <div className="custom-container" style={{ paddingTop: '10px', paddingBottom: '10px' }}>
          <div className="flex items-center justify-between gap-3 min-w-0" style={{ fontSize: '12px' }}>
            <div className="flex items-center gap-2 min-w-0">
              <button onClick={onBack} className="flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                style={{ color: '#7C857D', fontWeight: 500 }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#17231D'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#7C857D'}>
                <i className="fa-solid fa-arrow-left" style={{ fontSize: '10px' }}></i>
                <span>Insights</span>
              </button>
              <span style={{ color: '#E8EAE3', flexShrink: 0 }}>/</span>
              <span className="truncate" style={{ color: '#17231D', fontWeight: 600, minWidth: 0 }}>{activeTitle}</span>
            </div>
            <div ref={langMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setLangMenuOpen(v => !v)}
                disabled={translating}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-all duration-200 border"
                style={{
                  backgroundColor: '#fff',
                  borderColor: langMenuOpen ? '#00243E' : '#E8EAE3',
                  color: '#00243E',
                }}
              >
                {translating ? (
                  <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '11px', color: '#00B58D' }}></i>
                ) : (
                  <i className="fa-solid fa-globe" style={{ fontSize: '11px', color: '#00B58D' }}></i>
                )}
                <span>{ARTICLE_DETAIL_LANGS.find(l => l.code === postLang)?.label || postLang}</span>
                <i
                  className="fa-solid fa-chevron-down transition-transform duration-200"
                  style={{ fontSize: '9px', transform: langMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
                ></i>
              </button>
              <div
                className="absolute right-0 mt-1.5 w-40 rounded-xl bg-white border shadow-lg overflow-hidden transition-all duration-200 origin-top-right z-40"
                style={{
                  borderColor: '#E8EAE3',
                  opacity: langMenuOpen ? 1 : 0,
                  transform: langMenuOpen ? 'translateY(0) scale(1)' : 'translateY(-6px) scale(0.96)',
                  pointerEvents: langMenuOpen ? 'auto' : 'none',
                }}
              >
                {ARTICLE_DETAIL_LANGS.map(l => {
                  const active = postLang === l.code;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => selectPostLang(l.code)}
                      className="w-full px-3 py-2 text-left text-[12px] flex items-center justify-between cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? '#f0fbf7' : 'transparent',
                        color: active ? '#00243E' : '#374151',
                        fontWeight: active ? 700 : 500,
                      }}
                      onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.backgroundColor = '#F8F8F3'; }}
                      onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
                    >
                      <span>{l.label}</span>
                      <span className="text-[10px] font-bold" style={{ color: active ? '#00B58D' : '#9CA3AF' }}>{l.code}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="custom-container" style={{ maxWidth: '800px', margin: '0 auto', paddingTop: 'clamp(20px,4vw,48px)', paddingBottom: 'clamp(32px,6vw,64px)' }}>
        <div className="mb-5">
          <span className="rounded-full" style={{ fontSize: '10px', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#00243E', backgroundColor: '#D4E9F4', padding: '4px 12px' }}>
            {article.category}
          </span>
        </div>
        <h1 className="font-sans font-extrabold" style={{ fontSize: 'clamp(28px,5vw,42px)', color: '#00243E', lineHeight: 1.15, marginBottom: '16px', letterSpacing: '-0.02em' }}>
          {activeTitle}
        </h1>
        <div className="flex flex-wrap items-center gap-4" style={{ fontSize: '13px', color: '#7C857D', marginBottom: '24px' }}>
          <span style={{ fontWeight: 600, color: '#17231D' }}>{article.author}</span>
          <span>·</span>
          <span>{fmtDateLong(article.publishedAt || article.createdAt)}</span>
          <span>·</span>
          <span>{mins} min read</span>
          {article.viewCount > 0 && <><span>·</span><span>{article.viewCount.toLocaleString()} views</span></>}
        </div>
        {activeSummary && (
          <p className="font-medium italic" style={{ fontSize: '16px', color: 'rgba(23,35,29,0.7)', lineHeight: 1.65, borderLeft: '3px solid #00B58D', paddingLeft: '20px', paddingTop: '8px', paddingBottom: '8px', marginBottom: '28px', backgroundColor: '#f0fbf7', borderRadius: '0 8px 8px 0' }}>
            {activeSummary}
          </p>
        )}
        <button onClick={() => onShare({ ...article, title: activeTitle, summary: activeSummary })} className="inline-flex items-center gap-2 rounded-full cursor-pointer transition-colors mb-8"
          style={{ backgroundColor: '#00243E', color: '#fff', fontSize: '12px', fontWeight: 700, padding: '10px 20px' }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = '#001728'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = '#00243E'}>
          <i className="fa-solid fa-share-nodes" style={{ fontSize: '10px' }}></i>
          <span>Share</span>
        </button>
        {article.coverImage && (
          <div className="rounded-2xl overflow-hidden mb-8 shadow-sm" style={{ aspectRatio: '16/7' }}>
            <img src={optimizeImageUrl(article.coverImage, 900)} alt={activeTitle} referrerPolicy="no-referrer" loading="lazy" decoding="async" className="w-full h-full object-cover" />
          </div>
        )}
        <div>{activeContent ? renderBBCode(activeContent) : <p style={{ fontSize: '15px', color: 'rgba(23,35,29,0.7)', lineHeight: 1.7 }}>{activeSummary}</p>}</div>
        <div className="flex items-center justify-between" style={{ marginTop: '48px', paddingTop: '24px', borderTop: '1px solid #E8EAE3' }}>
          <div>
            <p style={{ fontSize: '13px', fontWeight: 600, color: '#17231D', marginBottom: '2px' }}>Found this useful?</p>
            <p style={{ fontSize: '11px', color: '#7C857D' }}>Share it with your trade partners.</p>
          </div>
          <button onClick={() => onShare(article)} className="inline-flex items-center gap-2 rounded-full cursor-pointer transition-colors"
            style={{ border: '1px solid #E8EAE3', color: '#17231D', fontSize: '13px', fontWeight: 600, padding: '10px 20px', backgroundColor: '#fff' }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = '#00243E'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = '#E8EAE3'}>
            <i className="fa-solid fa-share-nodes" style={{ fontSize: '12px', color: '#00243E' }}></i>
            <span>Share</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── LEFT: Featured Card (large, image-bg, ~400–450px) ───────────────────────
const FeaturedCard: React.FC<{
  article: AzArticle;
  onRead: (a: AzArticle) => void;
  onShare: (a: AzArticle) => void;
}> = ({ article, onRead, onShare }) => {
  return (
    <article
      onClick={() => onRead(article)}
      className="relative overflow-hidden cursor-pointer group"
      style={{
        borderRadius: '10px',
        height: '425px',
        backgroundColor: '#00243E',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
      }}
    >
      {/* Background image */}
      {article.coverImage && (
        <img
          src={optimizeImageUrl(article.coverImage, 800)}
          alt={article.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          style={{ opacity: 0.55 }}
        />
      )}

      {/* Gradient overlay — dark at bottom */}
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(to top, rgba(0,36,62,0.98) 0%, rgba(0,36,62,0.65) 42%, rgba(0,36,62,0.08) 100%)' }}
      />

      {/* Top-left category label */}
      <div className="absolute top-4 left-4 z-10">
        <span className="rounded-full" style={{
          fontSize: '10px', fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase',
          color: '#00243E', backgroundColor: '#D4E9F4', padding: '3px 10px',
        }}>
          {article.category}
        </span>
      </div>

      {/* Bottom content */}
      <div className="relative z-10" style={{ padding: '0 24px 24px' }}>
        <h2 className="font-sans font-bold text-white" style={{
          fontSize: 'clamp(18px,2.2vw,24px)',
          lineHeight: 1.2,
          marginBottom: '8px',
          letterSpacing: '-0.01em',
        }}>
          {article.title}
        </h2>
        {article.summary && (
          <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.6)', lineHeight: 1.5, marginBottom: '16px' }} className="line-clamp-2">
            {article.summary}
          </p>
        )}
        <div className="flex items-center gap-3">
          <button
            onClick={(e) => { e.stopPropagation(); onRead(article); }}
            className="inline-flex items-center gap-1.5 rounded-full cursor-pointer transition-colors"
            style={{ backgroundColor: '#fff', color: '#00243E', fontSize: '11px', fontWeight: 800, padding: '7px 16px' }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = '#F8F8F3'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = '#fff'}
          >
            <span>Read more</span>
            <i className="fa-solid fa-arrow-right" style={{ fontSize: '8px' }}></i>
          </button>
          <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.4)' }}>{fmtDate(article.publishedAt || article.createdAt)}</span>
          <button
            onClick={(e) => { e.stopPropagation(); onShare(article); }}
            className="ml-auto rounded-full flex items-center justify-center cursor-pointer transition-colors"
            style={{ width: '28px', height: '28px', backgroundColor: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.6)' }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.22)'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.12)'}
            title="Share"
          >
            <i className="fa-solid fa-share-nodes" style={{ fontSize: '10px' }}></i>
          </button>
        </div>
      </div>
    </article>
  );
};

// ─── RIGHT: Side Card (horizontal, thumbnail left + text right, ~115px high) ──
const SideCard: React.FC<{
  article: AzArticle;
  onRead: (a: AzArticle) => void;
  onShare: (a: AzArticle) => void;
  showDivider: boolean;
}> = ({ article, onRead, onShare, showDivider }) => {
  return (
    <div>
      <article
        onClick={() => onRead(article)}
        className="flex gap-3 cursor-pointer group transition-colors duration-300"
        style={{ padding: '14px 0', alignItems: 'flex-start' }}
      >
        {/* Thumbnail — 120×90px */}
        <div
          className="shrink-0 overflow-hidden"
          style={{ width: 'clamp(80px,20vw,120px)', height: 'clamp(60px,15vw,90px)', borderRadius: '8px', backgroundColor: '#E8EAE3' }}
        >
          {article.coverImage ? (
            <img
              src={optimizeImageUrl(article.coverImage, 300)}
              alt={article.title}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: 'rgba(0,36,62,0.06)' }}>
              <i className="fa-solid fa-newspaper" style={{ fontSize: '20px', color: 'rgba(0,36,62,0.25)' }}></i>
            </div>
          )}
        </div>

        {/* Text */}
        <div className="flex-1 min-w-0" style={{ paddingTop: '2px' }}>
          <span style={{
            fontSize: '9px', fontWeight: 800, letterSpacing: '0.08em',
            textTransform: 'uppercase', color: '#00243E', display: 'block', marginBottom: '5px',
          }}>
            {article.category}
          </span>
          <h3
            className="font-sans font-bold group-hover:text-[#00243E] transition-colors line-clamp-3"
            style={{ fontSize: '13px', lineHeight: 1.3, color: '#17231D', marginBottom: '8px', letterSpacing: '-0.01em' }}
          >
            {article.title}
          </h3>
          <div className="flex items-center justify-between">
            <span style={{ fontSize: '10px', color: '#7C857D' }}>
              {fmtDate(article.publishedAt || article.createdAt)}
              {article.author && <> · {article.author}</>}
            </span>
            <button
              onClick={(e) => { e.stopPropagation(); onShare(article); }}
              className="cursor-pointer transition-colors"
              style={{ color: '#7C857D', fontSize: '10px', padding: '2px 4px' }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#00243E'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#7C857D'}
              title="Share"
            >
              <i className="fa-solid fa-share-nodes"></i>
            </button>
          </div>
        </div>
      </article>
      {showDivider && <div style={{ borderBottom: '1px solid #E8EAE3' }} />}
    </div>
  );
};

// ─── Standard Grid Card (for "More Reports") ──────────────────────────────────
const GridCard: React.FC<{
  article: AzArticle;
  onRead: (a: AzArticle) => void;
  onShare: (a: AzArticle) => void;
}> = ({ article, onRead, onShare }) => (
  <article className="group flex flex-col h-full">
    <div
      className="overflow-hidden cursor-pointer mb-3 shrink-0"
      style={{ borderRadius: '8px', aspectRatio: '16/9', backgroundColor: '#E8EAE3' }}
      onClick={() => onRead(article)}
    >
      {article.coverImage ? (
        <img src={optimizeImageUrl(article.coverImage, 500)} alt={article.title} referrerPolicy="no-referrer" loading="lazy" decoding="async"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
      ) : (
        <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: 'rgba(0,36,62,0.06)' }}>
          <i className="fa-solid fa-newspaper" style={{ fontSize: '28px', color: 'rgba(0,36,62,0.2)' }}></i>
        </div>
      )}
    </div>
    <span style={{ fontSize: '9px', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#00243E', display: 'block', marginBottom: '6px' }}>
      {article.category}
    </span>
    <h3
      className="font-sans font-bold group-hover:text-[#00243E] transition-colors line-clamp-3 cursor-pointer flex-1"
      style={{ fontSize: '15px', lineHeight: 1.3, color: '#17231D', marginBottom: '8px', letterSpacing: '-0.01em' }}
      onClick={() => onRead(article)}
    >
      {article.title}
    </h3>
    <p className="line-clamp-2" style={{ fontSize: '12px', color: '#7C857D', lineHeight: 1.55, marginBottom: '12px' }}>
      {article.summary || exc(article.content)}
    </p>
    <div className="flex items-center justify-between mt-auto" style={{ paddingTop: '10px', borderTop: '1px solid #E8EAE3' }}>
      <span style={{ fontSize: '10px', color: '#7C857D' }}>{fmtDate(article.publishedAt || article.createdAt)}</span>
      <div className="flex items-center gap-3">
        <button onClick={() => onShare(article)} className="cursor-pointer transition-colors"
          style={{ fontSize: '10px', color: '#7C857D' }} title="Share"
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#00243E'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#7C857D'}>
          <i className="fa-solid fa-share-nodes"></i>
        </button>
        <button onClick={() => onRead(article)} className="inline-flex items-center gap-1 cursor-pointer transition-colors"
          style={{ fontSize: '10px', fontWeight: 800, color: '#00243E' }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#001728'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#00243E'}>
          <span>Read more</span>
          <i className="fa-solid fa-arrow-right" style={{ fontSize: '8px' }}></i>
        </button>
      </div>
    </div>
  </article>
);

// ─── Main InsightsView ────────────────────────────────────────────────────────
interface InsightsViewProps { locale: Locale; onNavigateHome?: () => void; }
const PAGE_SIZE = 6;

export const InsightsView: React.FC<InsightsViewProps> = ({ locale, onNavigateHome }) => {
  const loc = locale || 'EN';
  const [articles, setArticles] = useState<AzArticle[]>([]);
  const [featured, setFeatured] = useState<AzArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<AzArticle | null>(null);
  const [shareTarget, setShareTarget] = useState<AzArticle | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterLabel>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const searchRef = useRef<HTMLInputElement>(null);

  const fetchData = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [ar, fr] = await Promise.all([
        fetch('/api/azexbuy/articles?limit=100'),
        fetch('/api/azexbuy/articles/featured'),
      ]);
      if (!ar.ok) throw new Error('API error');
      setArticles(await ar.json());
      if (fr.ok) { const f = await fr.json(); setFeatured(f || null); }
    } catch { setError('Could not load articles. Please try again.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleRead = async (article: AzArticle) => {
    try {
      const res = await fetch(`/api/azexbuy/articles/${article.slug}`);
      setSelectedArticle(res.ok ? await res.json() : article);
    } catch { setSelectedArticle(article); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => { setSelectedArticle(null); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const localizeArt = (a: AzArticle): AzArticle => ({
    ...a,
    title: getArticleText(a, 'title', locale),
    summary: getArticleText(a, 'summary', locale),
    content: getArticleText(a, 'content', locale),
  });

  const locArticles = articles.map(localizeArt);
  const locFeatured = featured ? localizeArt(featured) : null;

  // Filter
  const catFilter = FILTER_MAP[activeFilter];
  const filtered = locArticles.filter(a => {
    const mc = !catFilter || a.category === catFilter;
    const q = searchQuery.trim().toLowerCase();
    const ms = !q || a.title.toLowerCase().includes(q) || (a.summary || '').toLowerCase().includes(q);
    return mc && ms;
  });

  const showFeaturedHero = activeFilter === 'All' && !searchQuery && !!locFeatured;
  // Right: 4 stacked side articles (excluding featured)
  const sideArticles = showFeaturedHero
    ? filtered.filter(a => a.id !== locFeatured!.id).slice(0, 4)
    : [];
  // Grid: remaining after featured + side
  const usedIds = new Set([...(showFeaturedHero ? [locFeatured!.id] : []), ...sideArticles.map(a => a.id)]);
  const gridArticles = filtered.filter(a => !usedIds.has(a.id));
  const visibleGrid = gridArticles.slice(0, visibleCount);

  if (selectedArticle) {
    return (
      <>
        <ArticleDetail article={selectedArticle} initialLang={locale} onBack={handleBack} onShare={setShareTarget} />
        {shareTarget && <ShareModal article={localizeArt(shareTarget)} onClose={() => setShareTarget(null)} />}
      </>
    );
  }

  return (
    <div style={{ backgroundColor: '#F8F8F3', minHeight: '100vh' }}>
      {/* ═══════════════════════════════════════════
          2. HERO — ~200px, deep navy, 2-column
      ═══════════════════════════════════════════ */}
      <section style={{ backgroundColor: '#00243E', display: 'flex', alignItems: 'center' }}>
        <div className="custom-container w-full" style={{ paddingTop: '24px', paddingBottom: '24px' }}>
          <div className="flex flex-col lg:flex-row lg:items-center" style={{ gap: '24px' }}>

            {/* Left — large modern sans headline */}
            <div style={{ flex: '1 1 0', minWidth: 0 }}>
              <h1 className="font-sans font-black text-white" style={{
                fontSize: 'clamp(24px,3.5vw,42px)',
                lineHeight: 1.15,
                letterSpacing: '-0.02em',
                margin: 0,
              }}>
                {loc === 'AZ'
                  ? <>{`Azərbaycan ixracatı üzrə`}<br />{`bilik və `}<span style={{ color: '#00B58D' }}>analitika</span></>
                  : loc === 'TR'
                  ? <>{`Azerbaycan ticareti üzerine`}<br />{`bilgi ve `}<span style={{ color: '#00B58D' }}>analitik</span></>
                  : loc === 'RU'
                  ? <>{`Знания и аналитика`}<br />{`по `}<span style={{ color: '#00B58D' }}>азербайджанской торговле</span></>
                  : <>{`Azerbaijan trade`}<br />{`knowledge & `}<span style={{ color: '#00B58D' }}>insights</span></>
                }
              </h1>
            </div>

            {/* Right — small desc, hidden on mobile */}
            <div className="hidden lg:block" style={{ width: '280px', flexShrink: 0 }}>
              <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.65)', lineHeight: 1.65, marginBottom: '16px' }}>
                {loc === 'AZ' ? 'Azərbaycan ixracat dəhlizləri, beynəlxalq satınalma və qlobal ticarət bazarı üzrə ekspert analitikası.' : loc === 'TR' ? "Azerbaycan ihracat koridorları, uluslararası satın alma ve küresel ticaret pazarı üzerine uzman analizi." : loc === 'RU' ? 'Экспертная аналитика по экспортным коридорам Азербайджана, международным закупкам и мировым торговым рынкам.' : "Expert analysis on Azerbaijan's export corridors, international procurement insights, and global trade market intelligence."}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => searchRef.current?.focus()}
                  className="rounded-full cursor-pointer transition-colors"
                  style={{ border: '1px solid rgba(255,255,255,0.22)', color: 'rgba(255,255,255,0.75)', fontSize: '11px', fontWeight: 600, padding: '6px 16px', backgroundColor: 'rgba(255,255,255,0.07)', letterSpacing: '0.01em' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.13)'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.07)'}>
                  {loc === 'AZ' ? 'Məqalələrə bax' : loc === 'TR' ? 'Makalelere göz at' : loc === 'RU' ? 'Смотреть статьи' : 'Explore articles'}
                </button>
                <div
                  className="rounded-full flex items-center justify-center cursor-pointer"
                  style={{ width: '28px', height: '28px', border: '1px solid rgba(255,255,255,0.22)', color: 'rgba(255,255,255,0.6)' }}
                  onClick={() => searchRef.current?.focus()}>
                  <i className="fa-solid fa-arrow-right" style={{ fontSize: '10px' }}></i>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          CONTENT AREA
      ═══════════════════════════════════════════ */}
      <div style={{ backgroundColor: '#F8F8F3' }}>
        <div className="custom-container" style={{ paddingTop: '28px', paddingBottom: '48px' }}>

          {/* ── Section heading + subtitle + search + filters ── */}
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <h2 className="font-sans font-extrabold" style={{ fontSize: 'clamp(26px,3vw,36px)', color: '#00243E', margin: '0 0 6px', letterSpacing: '-0.02em' }}>
              {loc === 'AZ' ? 'Beynəlxalq ticarət haqqında məlumat və analitika mərkəzi' : loc === 'TR' ? 'Uluslararası ticaret hakkında bilgi ve analitik merkezi' : loc === 'RU' ? 'Аналитический центр о международной торговле' : 'International Trade Knowledge & Analytics Hub'}
            </h2>
            <p style={{ fontSize: '12px', color: '#7C857D', marginBottom: '18px' }}>
              {loc === 'AZ' ? 'İxracatçılar, istehsalçılar və beynəlxalq alıcılar üçün praktik bilgilər' : loc === 'TR' ? 'İhracatçılar, üreticiler ve uluslararası alıcılar için pratik bilgiler' : loc === 'RU' ? 'Практические знания для экспортёров, производителей и международных покупателей' : 'Practical knowledge for exporters, producers and international buyers'}
            </p>

            {/* Search — hidden when not needed but functional */}
            <div style={{ maxWidth: '340px', margin: '0 auto 16px' }}>
              <div style={{ position: 'relative' }}>
                <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', fontSize: '11px', color: '#7C857D' }}></i>
                <input
                  ref={searchRef}
                  type="text"
                  value={searchQuery}
                  onChange={e => { setSearchQuery(e.target.value); setVisibleCount(PAGE_SIZE); setActiveFilter('All'); }}
                  placeholder={loc === 'AZ' ? 'Məqalə axtar...' : loc === 'TR' ? 'Makale ara...' : loc === 'RU' ? 'Поиск статей...' : 'Search articles...'}
                  style={{
                    width: '100%', paddingLeft: '36px', paddingRight: searchQuery ? '36px' : '14px',
                    paddingTop: '8px', paddingBottom: '8px',
                    fontSize: '12px', borderRadius: '999px',
                    border: '1px solid #E8EAE3', backgroundColor: '#fff',
                    color: '#17231D', outline: 'none', boxSizing: 'border-box',
                  }}
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')}
                    style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', color: '#7C857D', background: 'none', border: 'none', fontSize: '11px' }}>
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ── States ── */}
          {loading && (
            <div style={{ textAlign: 'center', padding: '80px 0' }}>
              <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '20px', color: '#00243E', marginRight: '10px' }}></i>
              <span style={{ fontSize: '13px', color: '#7C857D' }}>Loading reports...</span>
            </div>
          )}

          {!loading && error && (
            <div style={{ textAlign: 'center', padding: '64px 0' }}>
              <p style={{ fontSize: '13px', color: '#7C857D', marginBottom: '12px' }}>{error}</p>
              <button onClick={fetchData} style={{ fontSize: '11px', fontWeight: 700, color: '#00243E', textDecoration: 'underline', cursor: 'pointer', background: 'none', border: 'none' }}>Retry</button>
            </div>
          )}

          {!loading && !error && filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: '64px 0' }}>
              <p style={{ fontSize: '13px', fontWeight: 600, color: '#17231D', marginBottom: '8px' }}>No articles found</p>
              <button onClick={() => { setActiveFilter('All'); setSearchQuery(''); }}
                style={{ fontSize: '11px', fontWeight: 700, color: '#00243E', textDecoration: 'underline', cursor: 'pointer', background: 'none', border: 'none' }}>
                Show all
              </button>
            </div>
          )}

          {/* ═══════════════════════════════════════════
              ASYMMETRIC GRID: 52% left + 48% right
          ═══════════════════════════════════════════ */}
          {!loading && !error && filtered.length > 0 && (
            <>
              {showFeaturedHero && (
                <div className="flex flex-col lg:flex-row" style={{ gap: '18px', marginBottom: '36px' }}>
                  {/* LEFT — full width on mobile, 52% on desktop */}
                  <div className="w-full lg:w-[52%] lg:flex-shrink-0">
                    <FeaturedCard article={locFeatured!} onRead={handleRead} onShare={setShareTarget} />
                  </div>
                  {/* RIGHT — 4 stacked side cards (smooth vertical flow) */}
                  {sideArticles.length > 0 && (
                    <div className="flex flex-col flex-1 min-w-0" style={{ gap: '2px' }}>
                      {sideArticles.map((a, i) => (
                        <SideCard
                          key={a.id}
                          article={a}
                          onRead={handleRead}
                          onShare={setShareTarget}
                          showDivider={i < sideArticles.length - 1}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* More reports grid */}
              {visibleGrid.length > 0 && (
                <div>
                  {showFeaturedHero && (
                    <div className="flex items-center gap-4" style={{ marginBottom: '24px' }}>
                      <h3 className="font-sans font-bold" style={{ fontSize: '18px', color: '#17231D', letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>More Reports</h3>
                      <div style={{ flex: 1, borderTop: '1px solid #E8EAE3' }}></div>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" style={{ gap: '20px 24px' }}>
                    {visibleGrid.map(a => (
                      <GridCard key={a.id} article={a} onRead={handleRead} onShare={setShareTarget} />
                    ))}
                  </div>
                  {visibleCount < gridArticles.length && (
                    <div style={{ textAlign: 'center', marginTop: '48px' }}>
                      <button
                        onClick={() => setVisibleCount(v => v + PAGE_SIZE)}
                        className="inline-flex items-center gap-2 rounded-full cursor-pointer transition-all"
                        style={{ border: '1px solid #E8EAE3', color: '#17231D', fontSize: '13px', fontWeight: 600, padding: '12px 28px', backgroundColor: '#fff' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = '#00243E'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = '#E8EAE3'}>
                        <span>Load more reports</span>
                        <span style={{ fontSize: '11px', color: '#7C857D' }}>({gridArticles.length - visibleCount})</span>
                        <i className="fa-solid fa-chevron-down" style={{ fontSize: '10px' }}></i>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

        </div>
      </div>

      {shareTarget && <ShareModal article={shareTarget} onClose={() => setShareTarget(null)} />}
    </div>
  );
};

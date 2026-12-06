import React, { useState, useRef, useCallback, useEffect } from 'react';

declare global {
  interface Window {
    sceditor?: {
      create: (textarea: HTMLTextAreaElement, options: Record<string, any>) => void;
      instance: (textarea: HTMLTextAreaElement) => SCEditorInstance | undefined;
    };
  }
}

interface SCEditorInstance {
  val: (value?: string) => string;
  insert: (text: string, endText?: string) => void;
  bind: (events: string, fn: () => void) => void;
  unbind: (events: string, fn: () => void) => void;
  destroy: () => void;
  sourceMode: (enable?: boolean) => boolean;
}

// ─── BBCode → HTML ────────────────────────────────────────────────────────────
export function bbcodeToHtml(input: string): string {
  if (!input) return '';
  let html = input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    // Headings (BBCode & Markdown)
    .replace(/\[h1\]([\s\S]*?)\[\/h1\]/gi, '<h1 style="font-size:1.8em;font-weight:700;margin:.6em 0;line-height:1.2">$1</h1>')
    .replace(/\[h2\]([\s\S]*?)\[\/h2\]/gi, '<h2 style="font-size:1.4em;font-weight:700;margin:.5em 0;line-height:1.2">$1</h2>')
    .replace(/\[h3\]([\s\S]*?)\[\/h3\]/gi, '<h3 style="font-size:1.15em;font-weight:700;margin:.4em 0;line-height:1.2">$1</h3>')
    .replace(/^### (.*$)/gim, '<h3 style="font-size:1.15em;font-weight:700;margin:.4em 0;line-height:1.2">$1</h3>')
    .replace(/^## (.*$)/gim, '<h2 style="font-size:1.4em;font-weight:700;margin:.5em 0;line-height:1.2">$1</h2>')
    .replace(/^# (.*$)/gim, '<h1 style="font-size:1.8em;font-weight:700;margin:.6em 0;line-height:1.2">$1</h1>')
    // Basic (BBCode & Markdown)
    .replace(/\[b\]([\s\S]*?)\[\/b\]/gi, '<strong>$1</strong>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[i\]([\s\S]*?)\[\/i\]/gi, '<em>$1</em>')
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
    .replace(/\[u\]([\s\S]*?)\[\/u\]/gi, '<span style="text-decoration:underline">$1</span>')
    .replace(/\[s\]([\s\S]*?)\[\/s\]/gi, '<span style="text-decoration:line-through">$1</span>')
    // HR (BBCode & Markdown)
    .replace(/\[hr\]/gi, '<hr style="border:none;border-top:1px solid #e2e8f0;margin:1em 0">')
    .replace(/^(\-{3,}|\*{3,}|_{3,})$/gim, '<hr style="border:none;border-top:1px solid #e2e8f0;margin:1em 0">')
    // Color & size
    .replace(/\[color=(#?[a-zA-Z0-9]+)\]([\s\S]*?)\[\/color\]/gi, '<span style="color:$1">$2</span>')
    .replace(/\[size=(\d+)\]([\s\S]*?)\[\/size\]/gi, '<span style="font-size:$1px">$2</span>')
    // Align
    .replace(/\[left\]([\s\S]*?)\[\/left\]/gi, '<div style="text-align:left">$1</div>')
    .replace(/\[center\]([\s\S]*?)\[\/center\]/gi, '<div style="text-align:center">$1</div>')
    .replace(/\[right\]([\s\S]*?)\[\/right\]/gi, '<div style="text-align:right">$1</div>')
    // URL
    .replace(/\[url=([^\]]+)\]([\s\S]*?)\[\/url\]/gi, '<a href="$1" target="_blank" rel="noopener noreferrer" style="color:#2563eb;text-decoration:underline">$2</a>')
    .replace(/\[url\]([\s\S]*?)\[\/url\]/gi, '<a href="$1" target="_blank" rel="noopener noreferrer" style="color:#2563eb;text-decoration:underline">$1</a>')
    // Table
    .replace(/\[table\]([\s\S]*?)\[\/table\]/gi, '<table style="border-collapse:collapse;width:100%;margin:1em 0;border:1px solid #cbd5e1;font-size:0.9em">$1</table>')
    .replace(/\[tr\]([\s\S]*?)\[\/tr\]/gi, '<tr>$1</tr>')
    .replace(/\[th\]([\s\S]*?)\[\/th\]/gi, '<th style="border:1px solid #cbd5e1;padding:6px 10px;background:#f8fafc;text-align:left;font-weight:700">$1</th>')
    .replace(/\[td\]([\s\S]*?)\[\/td\]/gi, '<td style="border:1px solid #cbd5e1;padding:6px 10px">$1</td>')
    // Image
    .replace(/\[img\]([\s\S]*?)\[\/img\]/gi, '<img src="$1" alt="" style="max-width:100%;height:auto;object-fit:contain;border-radius:4px;display:block;margin:0.5em 0" />')
    .replace(/\[img=(\d+)x(\d+)\]([\s\S]*?)\[\/img\]/gi, '<img src="$3" width="$1" height="$2" alt="" style="max-width:100%;height:auto;object-fit:contain;border-radius:4px;display:block;margin:0.5em 0" />')
    // Quote
    .replace(/\[quote=([^\]]+)\]([\s\S]*?)\[\/quote\]/gi, '<blockquote style="border-left:4px solid #94a3b8;margin:1em 0;padding:.5em 1em;background:#f8fafc;border-radius:0 4px 4px 0"><strong style="display:block;margin-bottom:.3em">$1:</strong>$2</blockquote>')
    .replace(/\[quote\]([\s\S]*?)\[\/quote\]/gi, '<blockquote style="border-left:4px solid #94a3b8;margin:1em 0;padding:.5em 1em;background:#f8fafc;border-radius:0 4px 4px 0">$1</blockquote>')
    // Code
    .replace(/\[code\]([\s\S]*?)\[\/code\]/gi, '<pre style="background:#f1f5f9;color:#0f172a;border:1px solid #cbd5e1;border-radius:6px;padding:1em;overflow-x:auto;font-family:monospace;font-size:.88em;margin:.8em 0"><code>$1</code></pre>')
    // Spoiler
    .replace(/\[spoiler\]([\s\S]*?)\[\/spoiler\]/gi, '<details style="margin:.5em 0;border:1px solid #e2e8f0;border-radius:4px;padding:.4em .8em"><summary style="cursor:pointer;color:#64748b;font-size:.9em">Spoiler</summary><div style="padding:.5em 0">$1</div></details>')
    // Newlines → <br>
    .replace(/\n/g, '<br>');

  // Lists (after newline conversion, so handle specially)
  html = html.replace(/\[list=1\]([\s\S]*?)\[\/list\]/gi, (_: string, inner: string) => {
    const items = inner.split(/\[\*\]/).filter((s: string) => s.replace(/<br>/g, '').trim());
    return '<ol style="margin:.5em 0;padding-left:1.6em">' + items.map((item: string) => `<li>${item.replace(/^<br>/, '').trim()}</li>`).join('') + '</ol>';
  });
  html = html.replace(/\[list\]([\s\S]*?)\[\/list\]/gi, (_: string, inner: string) => {
    const items = inner.split(/\[\*\]/).filter((s: string) => s.replace(/<br>/g, '').trim());
    return '<ul style="margin:.5em 0;padding-left:1.6em">' + items.map((item: string) => `<li>${item.replace(/^<br>/, '').trim()}</li>`).join('') + '</ul>';
  });

  return html;
}

// ─── BBCodeRenderer ───────────────────────────────────────────────────────────
export const BBCodeRenderer: React.FC<{ content: string; className?: string }> = ({ content, className }) => (
  <div
    className={className}
    style={{ lineHeight: 1.7, wordBreak: 'break-word' }}
    dangerouslySetInnerHTML={{ __html: bbcodeToHtml(content) }}
  />
);

// ─── BBCodeEditor (Light Theme SCEditor v3 CDN + Fallback) ────────────────────
interface BBCodeEditorProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  minHeight?: number;
  rows?: number;
  simple?: boolean;
  onUploadImage?: (file: File) => Promise<string | null>;
}

export const BBCodeEditor: React.FC<BBCodeEditorProps> = ({
  value,
  onChange,
  placeholder = 'BBCode ilə məzmun yazın...',
  minHeight,
  rows,
  simple = false,
  onUploadImage,
}) => {
  const resolvedHeight = minHeight ?? (rows ? Math.max(260, rows * 22) : 320);

  const [preview, setPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editorReady, setEditorReady] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const onChangeRef = useRef(onChange);
  const lastValueRef = useRef<string>(value || '');

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Initialize SCEditor v3 (jsDelivr CDN) when available
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;

    let cancelled = false;
    let pollTimer: number | undefined;
    let instance: SCEditorInstance | undefined;
    let syncHandler: (() => void) | undefined;

    const toolbar = simple
      ? 'bold,italic,underline|color|bulletlist,orderedlist|horizontalrule,link,image|removeformat,source'
      : 'bold,italic,underline,strike|left,center,right|size,color|bulletlist,orderedlist|quote,code,horizontalrule|link,image|removeformat,source';

    const initEditor = () => {
      if (cancelled || !ta || !window.sceditor) return false;
      try {
        window.sceditor.create(ta, {
          format: 'bbcode',
          style: 'https://cdn.jsdelivr.net/npm/sceditor@3/minified/themes/content/default.min.css',
          emoticonsEnabled: false,
          width: '100%',
          height: resolvedHeight,
          resizeWidth: false,
          autoUpdate: true,
          toolbar,
        });

        instance = window.sceditor.instance(ta);
        if (!instance) return false;

        const initial = lastValueRef.current || '';
        instance.val(initial);

        syncHandler = () => {
          if (!instance) return;
          const next = instance.val();
          if (next !== lastValueRef.current) {
            lastValueRef.current = next;
            onChangeRef.current(next);
          }
        };

        instance.bind('valuechanged nodechanged keyup blur', syncHandler);
        setEditorReady(true);
        return true;
      } catch {
        return false;
      }
    };

    if (!initEditor()) {
      let attempts = 0;
      pollTimer = window.setInterval(() => {
        attempts += 1;
        if (initEditor() || attempts >= 30) {
          if (pollTimer) window.clearInterval(pollTimer);
        }
      }, 150);
    }

    return () => {
      cancelled = true;
      if (pollTimer) window.clearInterval(pollTimer);
      if (instance) {
        if (syncHandler) {
          try {
            instance.unbind('valuechanged nodechanged keyup blur', syncHandler);
          } catch {
            // ignore
          }
        }
        try {
          instance.destroy();
        } catch {
          // ignore
        }
      }
      setEditorReady(false);
    };
  }, [resolvedHeight, simple]);

  // Sync external prop changes (template switching, placeholder chip insert, reset)
  useEffect(() => {
    const nextVal = value || '';
    if (nextVal === lastValueRef.current) return;
    lastValueRef.current = nextVal;

    const ta = textareaRef.current;
    if (editorReady && ta && window.sceditor) {
      const inst = window.sceditor.instance(ta);
      if (inst && inst.val() !== nextVal) {
        inst.val(nextVal);
      }
    }
  }, [value, editorReady]);

  const insertSnippet = useCallback((snippet: string) => {
    const ta = textareaRef.current;
    if (editorReady && ta && window.sceditor) {
      const inst = window.sceditor.instance(ta);
      if (inst) {
        inst.insert(snippet);
        const next = inst.val();
        lastValueRef.current = next;
        onChangeRef.current(next);
        return;
      }
    }
    if (!ta) {
      onChange((value || '') + snippet);
      return;
    }
    const s = ta.selectionStart ?? value.length;
    const e = ta.selectionEnd ?? value.length;
    const next = value.substring(0, s) + snippet + value.substring(e);
    lastValueRef.current = next;
    onChange(next);
  }, [editorReady, value, onChange]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      let url: string | null = null;
      if (onUploadImage) {
        url = await onUploadImage(file);
      } else {
        const fd = new FormData();
        fd.append('image', file);
        const token = localStorage.getItem('octotech_admin_jwt') || '';
        const res = await fetch('/api/azexbuy/upload-image', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        });
        if (res.ok) {
          const d = await res.json();
          url = d.url;
        }
      }
      if (url) {
        insertSnippet(`\n[center][img]${url}[/img][/center]\n`);
      } else {
        alert('Şəkil yüklənərkən xəta baş verdi.');
      }
    } catch {
      alert('Şəkil yüklənərkən xəta baş verdi.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="azex-sceditor-wrap bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
      <style>{`
        .azex-sceditor-wrap .sceditor-container {
          border: none !important;
          border-radius: 0 !important;
          background: #ffffff !important;
          font-family: inherit !important;
        }
        .azex-sceditor-wrap .sceditor-toolbar {
          background: #f8fafc !important;
          border-bottom: 1px solid #e2e8f0 !important;
          padding: 6px 8px !important;
        }
        .azex-sceditor-wrap .sceditor-group {
          background: #ffffff !important;
          border: 1px solid #e2e8f0 !important;
          border-radius: 6px !important;
          margin: 2px 4px 2px 0 !important;
          padding: 1px 2px !important;
        }
        .azex-sceditor-wrap .sceditor-button {
          border-radius: 4px !important;
        }
        .azex-sceditor-wrap .sceditor-button:hover,
        .azex-sceditor-wrap .sceditor-button.active {
          background: #e2e8f0 !important;
        }
        .azex-sceditor-wrap iframe,
        .azex-sceditor-wrap .sceditor-container textarea {
          background: #ffffff !important;
          color: #0f172a !important;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        }
        .azex-sceditor-wrap .sceditor-resize-cover {
          background: rgba(255,255,255,0.6) !important;
        }
        .azex-sceditor-wrap .sceditor-grip {
          background-color: #f8fafc !important;
          border-top: 1px solid #e2e8f0 !important;
        }
      `}</style>

      {/* Header Bar (hidden in simple mode) */}
      {!simple && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-bold text-slate-700 shadow-2xs">
              <span className={`w-2 h-2 rounded-full ${editorReady ? 'bg-emerald-500' : 'bg-amber-400'}`} />
              <span>{editorReady ? 'SCEditor · BBCode' : 'BBCode Redaktor'}</span>
            </span>
            <span className="text-[11px] text-slate-500 hidden sm:inline">
              Vizual və ya <code className="px-1 py-0.5 bg-slate-200/70 rounded text-slate-700 font-mono">&lt;&gt;</code> mənbə rejimi
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="px-2.5 py-1 text-[11px] font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-md cursor-pointer transition-colors disabled:opacity-50"
            >
              {uploading ? '⏳ Yüklənir...' : '📷 Şəkil Yüklə'}
            </button>
            <button
              type="button"
              onClick={() => setPreview(v => !v)}
              className={`px-2.5 py-1 text-[11px] font-semibold border rounded-md cursor-pointer transition-colors ${
                preview
                  ? 'bg-[#0f3156] text-white border-[#0f3156]'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {preview ? '✏️ Redaktora Qayıt' : '👁 Önizlə'}
            </button>
          </div>
        </div>
      )}

      {/* Hidden Multer upload input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileUpload}
        style={{ display: 'none' }}
      />

      {uploading && (
        <div className="px-3 py-1.5 bg-sky-50 border-b border-sky-200 text-sky-800 text-[11px] font-medium flex items-center gap-1.5">
          <span>⏳ Şəkil serverə yüklənir və BBCode-a əlavə edilir...</span>
        </div>
      )}

      {/* Live Preview Panel */}
      {!simple && preview && (
        <div
          style={{ minHeight: resolvedHeight }}
          className="p-4 bg-white text-slate-800 overflow-y-auto text-sm"
        >
          <BBCodeRenderer content={value} />
        </div>
      )}

      {/* Keep SCEditor host mounted so state/cursor isn't lost on preview toggle */}
      <div style={{ display: !simple && preview ? 'none' : 'block' }}>
        <textarea
          ref={textareaRef}
          data-sceditor-host="true"
          value={value}
          onChange={e => {
            const v = e.target.value;
            lastValueRef.current = v;
            onChange(v);
          }}
          placeholder={placeholder}
          style={{
            width: '100%',
            minHeight: resolvedHeight,
            padding: '12px 14px',
            background: '#ffffff',
            color: '#0f172a',
            border: 'none',
            outline: 'none',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            fontSize: 13,
            lineHeight: 1.6,
            resize: 'vertical',
            boxSizing: 'border-box',
          }}
        />
      </div>

      {/* Light Footer Hint (hidden in simple mode) */}
      {!simple && (
        <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-[10px] text-slate-500">
          Open-Source SCEditor · BBCode: [b]qalın[/b] · [i]italik[/i] · [url=https://...]link[/url] · [img]url[/img] · [list][*]maddə[/list]
        </div>
      )}
    </div>
  );
};

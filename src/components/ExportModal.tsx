import { useMemo, useState } from 'react';
import { Check, Copy, Download, Printer, X } from 'lucide-react';
import { generateBlueprintMarkdown, generateBlueprintSvg } from '../lib/exporters';
import type { Blueprint } from '../types/blueprint';

interface ExportModalProps {
  blueprint: Blueprint;
  onClose: () => void;
}

type ExportTab = 'poster' | 'markdown' | 'json';

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ExportModal({ blueprint, onClose }: ExportModalProps) {
  const [tab, setTab] = useState<ExportTab>('poster');
  const [copied, setCopied] = useState(false);

  const svgContent = useMemo(() => generateBlueprintSvg(blueprint), [blueprint]);
  const svgPreviewDataUrl = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgContent)}`,
    [svgContent],
  );
  const markdownContent = useMemo(() => generateBlueprintMarkdown(blueprint), [blueprint]);
  const jsonContent = useMemo(() => JSON.stringify(blueprint, null, 2), [blueprint]);

  const slug = blueprint.blueprintId.replace(/[^a-z0-9-_]/gi, '-').toLowerCase();

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export Executive Poster and Engineering Data"
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-[1px]"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Export Executive Poster &amp; Engineering Handoff
            </h2>
            <p className="text-xs text-slate-500">
              Deterministic vector SVG, print-ready landscape PDF, Confluence Markdown, and normalized JSON.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-4 flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" className="inline-flex p-1 bg-slate-100 rounded-lg">
            {(
              [
                ['poster', 'Executive Poster (SVG / PDF)'],
                ['markdown', 'Engineering Handoff (Markdown)'],
                ['json', 'Blueprint-as-Data (JSON)'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => {
                  setTab(id);
                  setCopied(false);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  tab === id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {tab === 'poster' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    window.setTimeout(() => window.print(), 120);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(`${slug}.svg`, svgContent, 'image/svg+xml')
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download SVG</span>
                </button>
              </>
            )}

            {tab === 'markdown' && (
              <>
                <button
                  type="button"
                  onClick={() => handleCopy(markdownContent)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy Markdown'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(`${slug}.md`, markdownContent, 'text/markdown')
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download .md</span>
                </button>
              </>
            )}

            {tab === 'json' && (
              <>
                <button
                  type="button"
                  onClick={() => handleCopy(jsonContent)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy JSON'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(`${slug}.json`, jsonContent, 'application/json')
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download .json</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Preview Area */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'poster' && (
            <div className="border border-slate-200 rounded-lg bg-slate-50 p-3 overflow-auto">
              <img
                src={svgPreviewDataUrl}
                alt={`Vector executive poster preview for ${blueprint.title}`}
                className="w-full h-auto rounded border border-slate-200 bg-white"
              />
            </div>
          )}

          {tab === 'markdown' && (
            <pre className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 overflow-x-auto whitespace-pre-wrap leading-relaxed">
              {markdownContent}
            </pre>
          )}

          {tab === 'json' && (
            <pre className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 overflow-x-auto whitespace-pre leading-relaxed">
              {jsonContent}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}

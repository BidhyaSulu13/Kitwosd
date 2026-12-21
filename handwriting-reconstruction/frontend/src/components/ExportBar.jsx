import React from 'react';
import { Download, FileImage, FileCode2, FileText, FileSpreadsheet } from 'lucide-react';
import { getExportUrl } from '../api';

export default function ExportBar({ sessionId }) {
  if (!sessionId) return null;

  const items = [
    { fmt: 'png', label: 'PNG', icon: FileImage, title: 'Download reconstructed handwriting as PNG' },
    { fmt: 'svg', label: 'SVG', icon: FileCode2, title: 'Download editable vector handwriting as SVG' },
    { fmt: 'txt', label: 'TXT', icon: FileText, title: 'Download extracted text & evidence report as TXT' },
    { fmt: 'pdf', label: 'PDF Report', icon: FileSpreadsheet, title: 'Download complete forensic report as PDF' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 hidden items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-slate-400 lg:inline-flex">
        <Download className="h-3.5 w-3.5" />
        Export
      </span>
      {items.map(({ fmt, label, icon: Icon, title }) => (
        <a
          key={fmt}
          href={getExportUrl(sessionId, fmt)}
          download
          title={title}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-amber-400/60 hover:bg-slate-800 hover:text-amber-200"
        >
          <Icon className="h-3.5 w-3.5 text-amber-400" />
          {label}
        </a>
      ))}
    </div>
  );
}

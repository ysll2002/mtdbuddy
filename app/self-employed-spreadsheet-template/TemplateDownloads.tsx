'use client';
import { Download } from 'lucide-react';
import { trackClient } from '@/components/PageViewTracker';

const FILES = [
  { kind: 'sole_trader', file: 'self-employed-records-2026-27.csv', name: 'Download the template' },
];

export default function TemplateDownloads() {
  return (
    <div className="mt-6 flex flex-col sm:flex-row gap-3">
      {FILES.map(f => (
        <a key={f.kind} href={`/downloads/${f.file}`} download
          onClick={() => trackClient('tool_completed', { tool: 'record_template', kind: f.kind, exp: 'E-261228-01' })}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold"
          style={{ backgroundColor: '#1C1208', color: '#FDFCF8', minHeight: '44px' }}>
          <Download size={16} aria-hidden /> {f.name}
        </a>
      ))}
    </div>
  );
}

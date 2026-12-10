'use client';
import { useState } from 'react';

export default function CopyLink({ text, label = 'Link kopieren' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="sm" onClick={async () => {
      try { await navigator.clipboard.writeText(text); } catch { window.prompt('Link kopieren:', text); }
      setDone(true); setTimeout(() => setDone(false), 2000);
    }}>{done ? 'Kopiert ✓' : label}</button>
  );
}

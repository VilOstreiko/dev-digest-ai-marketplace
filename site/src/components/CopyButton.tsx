import { useEffect, useRef, useState } from 'react';
import { showToast } from '../lib/toast';

const COPIED_MS = 2000;

interface Props {
  text: string;
  label?: string;
  describe?: string;
  className?: string;
}

export function CopyButton({ text, label = 'Copy install', describe, className }: Props) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      showToast("Couldn't copy. Select the text and copy it by hand");
      return;
    }
    showToast('Copied to the clipboard');
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
  }

  return (
    <button type="button" className={className} data-copied={copied || undefined} onClick={copy}>
      {copied ? 'Copied ✓' : label}
      {describe && <span className="visually-hidden"> {describe}</span>}
    </button>
  );
}

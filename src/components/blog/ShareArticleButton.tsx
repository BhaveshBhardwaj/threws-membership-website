'use client';

import React, { useState } from 'react';
import { Check, Share2 } from 'lucide-react';

interface ShareArticleButtonProps {
  title: string;
}

export default function ShareArticleButton({ title }: ShareArticleButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // Fall back to clipboard copy if share sheet is dismissed
      }
    }

    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        padding: '0.5rem 1rem',
        borderRadius: '6px',
        border: '1px solid var(--color-border)',
        background: 'transparent',
        color: 'var(--color-text-secondary)',
        cursor: 'pointer',
        fontSize: '0.85rem',
        fontWeight: 600,
      }}
    >
      {copied ? <Check size={14} /> : <Share2 size={14} />}
      {copied ? 'Link Copied' : 'Share'}
    </button>
  );
}

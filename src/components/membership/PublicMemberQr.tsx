'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface PublicMemberQrProps {
  membershipId: string;
}

export default function PublicMemberQr({ membershipId }: PublicMemberQrProps) {
  const [qrUrl, setQrUrl] = useState<string>('');

  useEffect(() => {
    const target = `${window.location.origin}/members/verify?id=${encodeURIComponent(membershipId)}`;
    QRCode.toDataURL(target, {
      width: 140,
      margin: 1,
      color: { dark: '#0F1F33', light: '#FFFFFF' },
    })
      .then(setQrUrl)
      .catch(() => {});
  }, [membershipId]);

  if (!qrUrl) return null;

  return (
    <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={qrUrl}
        alt={`QR verification code for ${membershipId}`}
        style={{
          width: 88,
          height: 88,
          borderRadius: 10,
          border: '1px solid var(--color-border)',
          background: '#fff',
          padding: 4,
        }}
      />
      <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
        Scan this QR code with any camera or our verification hub to confirm active membership credentials.
      </span>
    </div>
  );
}

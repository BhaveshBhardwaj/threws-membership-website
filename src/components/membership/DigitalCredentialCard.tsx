'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Award, Download, Printer, ShieldCheck } from 'lucide-react';

import Button from '@/components/ui/Button';
import { ORG } from '@/lib/site-content';

import styles from './DigitalCredentialCard.module.css';

interface DigitalCredentialCardProps {
  member: {
    membershipId: string;
    fullName: string;
    type: string;
    status: string;
    designation: string;
    institution: string;
    joinedAt: string;
  };
}

function formatTier(value: string): string {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function DigitalCredentialCard({ member }: DigitalCredentialCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    const verifyUrl = `${window.location.origin}/members/verify?id=${encodeURIComponent(member.membershipId)}`;
    QRCode.toDataURL(verifyUrl, {
      width: 200,
      margin: 1,
      color: {
        dark: '#0F1F33',
        light: '#FFFFFF',
      },
    })
      .then(setQrDataUrl)
      .catch((err) => {
        console.error('Failed to generate QR code:', err);
      });
  }, [member.membershipId]);

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${member.membershipId}-qr.png`;
    link.click();
  };

  const joinedLabel = new Date(member.joinedAt).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarCopy}>
          <h2>Digital Membership Card &amp; Certificate</h2>
          <p>Present your QR-verified digital credential or print your official membership certificate.</p>
        </div>
        <div className={styles.toolbarActions}>
          <Button variant="outline" size="sm" onClick={handleDownloadQr} disabled={!qrDataUrl}>
            <Download size={15} /> Download QR
          </Button>
          <Button variant="primary" size="sm" onClick={() => window.print()}>
            <Printer size={15} /> Print Certificate
          </Button>
        </div>
      </div>

      <div className={styles.cardGrid}>
        <div className={styles.idCard}>
          <div className={styles.idTop}>
            <div className={styles.orgBrand}>
              <strong>{ORG.name}</strong>
              <span>Official Digital Credential</span>
            </div>
            <span className={styles.tierPill}>{formatTier(member.type)}</span>
          </div>

          <div className={styles.idBody}>
            <div className={styles.memberInfo}>
              <h3>{member.fullName}</h3>
              <p>{member.designation}</p>
              <p>{member.institution}</p>
              <div className={styles.idMeta}>
                <span>ID: {member.membershipId}</span>
                <span>Joined {joinedLabel}</span>
              </div>
            </div>

            {qrDataUrl && (
              <div className={styles.qrBox}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrDataUrl} alt={`Verification QR for ${member.membershipId}`} />
                <span>SCAN TO VERIFY</span>
              </div>
            )}
          </div>

          <div className={styles.idFooter}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <ShieldCheck size={15} /> Status: {formatTier(member.status)}
            </span>
            <span>{ORG.domain}</span>
          </div>
        </div>

        <div className={styles.certificatePreview}>
          <div>
            <div className={styles.certHeader}>{ORG.legalName}</div>
            <h3 className={styles.certTitle}>Certificate of Membership</h3>
          </div>

          <div>
            <p className={styles.certText}>This is to certify that</p>
            <div className={styles.certName}>{member.fullName}</div>
            <p className={styles.certText}>
              {member.designation}, {member.institution}
              <br />
              is an active <strong>{formatTier(member.type)}</strong> of {ORG.name} in good standing.
            </p>
          </div>

          <div className={styles.certFooter}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Award size={15} /> ID: {member.membershipId}
            </span>
            <span>Issued {joinedLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

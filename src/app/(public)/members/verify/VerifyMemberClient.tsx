'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Search,
  QrCode,
  CheckCircle,
  AlertTriangle,
  User,
  ExternalLink,
  Loader2,
  X,
  Camera,
} from 'lucide-react';

import Button from '@/components/ui/Button';
import { verifyMember } from '@/actions/member.actions';
import type { MemberData } from '@/types';
import styles from './page.module.css';

function formatTier(type: string) {
  return type.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

function extractMembershipQuery(rawValue: string): string {
  const trimmed = rawValue.trim();
  try {
    const parsed = new URL(trimmed);
    const idParam = parsed.searchParams.get('id');
    if (idParam) return idParam.trim();
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1].trim();
  } catch {
    // Not a URL; treat as raw membership ID or email
  }
  return trimmed;
}

interface BarcodeDetectorInstance {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
}

interface BarcodeDetectorConstructor {
  new (options: { formats: string[] }): BarcodeDetectorInstance;
}

interface VerifyMemberClientProps {
  initialQuery?: string;
  initialResult?: MemberData | null;
  initialError?: string | null;
}

export default function VerifyMemberClient({
  initialQuery = '',
  initialResult = null,
  initialError = null,
}: VerifyMemberClientProps) {
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MemberData | null>(initialResult);
  const [error, setError] = useState<string | null>(initialError);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [mockScanCode, setMockScanCode] = useState('');
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'active' | 'unsupported' | 'denied'>('idle');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const handleVerify = useCallback(async (e?: React.FormEvent, searchVal?: string) => {
    if (e) e.preventDefault();

    const raw = searchVal !== undefined ? searchVal : query;
    const valueToSearch = extractMembershipQuery(raw);
    if (!valueToSearch) {
      setError('Please enter a Member ID or Email.');
      setResult(null);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await verifyMember(valueToSearch);
      if (res.success && res.data) {
        setResult(res.data);
      } else {
        setError(res.error || 'No active member found with this ID or Email.');
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [query]);

  const closeScanner = useCallback(() => {
    setIsScannerOpen(false);
    setCameraStatus('idle');
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isScannerOpen) {
      return;
    }

    let cancelled = false;
    let rafId = 0;

    async function startScanner() {
      const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }).BarcodeDetector;
      if (!navigator.mediaDevices?.getUserMedia || !Detector) {
        setCameraStatus('unsupported');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        setCameraStatus('active');

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const detector = new Detector({ formats: ['qr_code'] });

        const scanFrame = async () => {
          if (cancelled || !videoRef.current) return;
          try {
            if (videoRef.current.readyState >= 2) {
              const codes = await detector.detect(videoRef.current);
              const rawValue = codes[0]?.rawValue;
              if (rawValue) {
                const extracted = extractMembershipQuery(rawValue);
                setQuery(extracted);
                closeScanner();
                handleVerify(undefined, extracted);
                return;
              }
            }
          } catch {
            // Continue polling next animation frame
          }
          rafId = requestAnimationFrame(scanFrame);
        };

        rafId = requestAnimationFrame(scanFrame);
      } catch {
        if (!cancelled) {
          setCameraStatus('denied');
        }
      }
    }

    startScanner();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [isScannerOpen, handleVerify, closeScanner]);

  const handleMockScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (mockScanCode.trim()) {
      const extracted = extractMembershipQuery(mockScanCode);
      setQuery(extracted);
      setIsScannerOpen(false);
      handleVerify(undefined, extracted);
      setMockScanCode('');
    }
  };

  const simulateQuickScan = (code: string) => {
    setQuery(code);
    setIsScannerOpen(false);
    handleVerify(undefined, code);
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <ShieldCheck size={56} className={styles.headerIcon} />
        <h1>Verify Membership</h1>
        <p>
          Instantly verify the credentials, active status, and public records of any researcher or professional within
          the global Westbridge network.
        </p>
      </div>

      <div className={styles.verifyCard}>
        <h2>Search Database</h2>

        <form onSubmit={handleVerify} className={styles.searchForm}>
          <div className={styles.inputField}>
            <label htmlFor="member-search-input">Member ID or Registered Email</label>
            <div className={styles.inputWrapper}>
              <Search size={18} className={styles.searchIcon} />
              <input
                id="member-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. THR-F-2026-001 or scholar@institution.edu"
                required
              />
            </div>
          </div>

          <div className={styles.buttonGroup}>
            <Button type="submit" variant="primary" className={styles.verifyBtn} loading={loading}>
              Verify Member
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsScannerOpen(true)}
              className={styles.scanBtn}
            >
              <QrCode size={18} />
              Scan QR Code
            </Button>
          </div>
        </form>

        <p className={styles.disclaimer}>
          * To protect privacy, only authorized public directory profile attributes are exposed via this validation hub.
        </p>
      </div>

      <div className={styles.resultsArea}>
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
            <Loader2 size={36} className="animate-spin" style={{ color: 'var(--color-primary)' }} />
          </div>
        )}

        {error && !loading && (
          <div className={styles.resultError}>
            <AlertTriangle size={28} className={styles.errorIcon} />
            <div className={styles.errorText}>
              <h3>Verification Unsuccessful</h3>
              <p>{error}</p>
            </div>
          </div>
        )}

        {result && !loading && (
          <div className={styles.resultSuccess}>
            <div className={styles.resultHeader}>
              <CheckCircle size={32} className={styles.successIcon} />
              <div className={styles.resultTitle}>
                <h3>Verification Confirmed</h3>
                <span>Active Westbridge Research Credentials</span>
              </div>
            </div>

            <div className={styles.resultGrid}>
              <div className={styles.resultAvatar}>
                {result.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={result.photoUrl} alt={result.fullName} />
                ) : (
                  <User size={36} />
                )}
              </div>

              <div className={styles.detailsList}>
                <div className={styles.detailItem}>
                  <dt>Full Name</dt>
                  <dd>{result.fullName}</dd>
                </div>
                <div className={styles.detailItem}>
                  <dt>Membership ID</dt>
                  <dd>{result.membershipId}</dd>
                </div>
                <div className={styles.detailItem}>
                  <dt>Member Tier</dt>
                  <dd>{formatTier(result.type)}</dd>
                </div>
                <div className={styles.detailItem}>
                  <dt>Designation</dt>
                  <dd>{result.designation}</dd>
                </div>
                <div className={styles.detailItem}>
                  <dt>Institution</dt>
                  <dd>{result.institution}</dd>
                </div>
                <div className={styles.detailItem}>
                  <dt>Verification Status</dt>
                  <dd style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <ShieldCheck size={16} /> Active Member
                  </dd>
                </div>
              </div>
            </div>

            <div className={styles.viewProfileContainer}>
              <Link href={`/members/${result.membershipId}`}>
                <Button variant="primary" className={styles.viewProfileBtn}>
                  View Full Profile <ExternalLink size={14} />
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>

      {isScannerOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <button
              type="button"
              onClick={closeScanner}
              className={styles.closeModalBtn}
              aria-label="Close Scanner"
            >
              <X size={20} />
            </button>

            <Camera size={32} style={{ color: 'var(--color-primary)', margin: '0 auto 0.75rem auto' }} />
            <h3>QR Credential Scanner</h3>
            <p>
              Point your camera at a member&apos;s digital card QR code to verify their credentials automatically.
            </p>

            <div className={styles.scannerViewfinder}>
              {cameraStatus === 'active' ? (
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }}
                />
              ) : (
                <>
                  <div className={styles.scannerLine} />
                  <div className={styles.scannerCorners} />
                  <div className={styles.scannerCornersInner} />
                  <QrCode size={120} className={styles.qrPlaceholder} />
                </>
              )}
            </div>

            <p className={styles.scannerHelpText}>
              {cameraStatus === 'active'
                ? 'Camera active — align the QR code inside the frame'
                : cameraStatus === 'denied'
                  ? 'Camera permission denied — enter a Membership ID or verification URL below'
                  : cameraStatus === 'unsupported'
                    ? 'Live BarcodeDetector is unavailable in this browser — enter an ID or URL below'
                    : 'Initializing camera scanner...'}
            </p>

            <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '1.5rem', marginTop: '1rem' }}>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
                Manual QR payload or Membership ID lookup:
              </p>

              <form onSubmit={handleMockScan} className={styles.mockScannerInput}>
                <input
                  type="text"
                  value={mockScanCode}
                  onChange={(e) => setMockScanCode(e.target.value)}
                  placeholder="e.g. THR-F-2026-001 or verification URL"
                  required
                />
                <Button type="submit" variant="primary">
                  Verify
                </Button>
              </form>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginTop: '0.75rem' }}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => simulateQuickScan('THR-F-2026-001')}
                  style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem' }}
                >
                  Quick Scan Demo ID
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

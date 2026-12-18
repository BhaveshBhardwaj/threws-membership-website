'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, FileCheck, Search, XCircle } from 'lucide-react';

import {
  trackApplicationStatus,
  type ApplicationStatusSnapshot,
} from '@/actions/application.actions';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';

import styles from './page.module.css';

const STEPS = [
  { id: 'submitted', label: 'Submitted' },
  { id: 'under_review', label: 'Under Review' },
  { id: 'interview', label: 'Interview' },
  { id: 'decision', label: 'Decision' },
] as const;

function getStepIndex(status: ApplicationStatusSnapshot['status']): number {
  if (status === 'submitted' || status === 'draft') return 0;
  if (status === 'under_review') return 1;
  if (status === 'interview') return 2;
  return 3;
}

function formatLabel(value: string) {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function ApplicationStatusPage() {
  const [applicationId, setApplicationId] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<ApplicationStatusSnapshot | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSnapshot(null);

    try {
      const res = await trackApplicationStatus(applicationId, email);
      if (res.success && res.data) {
        setSnapshot(res.data);
      } else {
        setError(res.error || 'Application not found.');
      }
    } finally {
      setLoading(false);
    }
  };

  const currentIdx = snapshot ? getStepIndex(snapshot.status) : -1;

  return (
    <div className={styles.page}>
      <div className="container">
        <div className={styles.header}>
          <span className={styles.kicker}>Application Tracker</span>
          <h1>Check Your Membership Application</h1>
          <p>
            Enter the 24-character Application Reference ID and the email address used during submission to view your
            current review stage.
          </p>
        </div>

        <div className={styles.trackerWrap}>
          <Card padding="lg">
            <form onSubmit={handleLookup} className={styles.form}>
              <Input
                label="Application Reference ID"
                value={applicationId}
                onChange={(e) => setApplicationId(e.target.value)}
                placeholder="e.g. 67a1f3b2c4e5f60012345678"
                required
              />
              <Input
                label="Applicant Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@institution.edu"
                required
              />
              <Button type="submit" variant="primary" loading={loading}>
                <Search size={16} /> Track Application
              </Button>
            </form>
          </Card>

          {error && (
            <Card padding="lg">
              <p style={{ color: 'var(--color-error)', fontWeight: 600 }}>{error}</p>
            </Card>
          )}

          {snapshot && (
            <Card padding="lg">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <h2 style={{ marginBottom: '0.25rem' }}>{snapshot.fullName}</h2>
                  <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.92rem' }}>
                    {formatLabel(snapshot.type)} &bull; {snapshot.institution}
                  </p>
                </div>
                <Badge
                  variant={
                    snapshot.status === 'approved'
                      ? 'success'
                      : snapshot.status === 'rejected'
                        ? 'error'
                        : 'info'
                  }
                >
                  {formatLabel(snapshot.status)}
                </Badge>
              </div>

              <div className={styles.timeline}>
                {STEPS.map((step, idx) => {
                  const isCompleted = idx <= currentIdx;
                  const isRejectedEnd = idx === 3 && snapshot.status === 'rejected';
                  const className = [
                    styles.step,
                    isRejectedEnd ? styles.stepRejected : isCompleted ? styles.stepActive : '',
                  ]
                    .filter(Boolean)
                    .join(' ');

                  return (
                    <div key={step.id} className={className}>
                      {isRejectedEnd ? (
                        <XCircle size={20} />
                      ) : isCompleted ? (
                        <CheckCircle2 size={20} />
                      ) : (
                        <Clock size={20} />
                      )}
                      <span>
                        {idx === 3 && snapshot.status === 'approved'
                          ? 'Approved'
                          : isRejectedEnd
                            ? 'Not Approved'
                            : step.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className={styles.metaGrid}>
                <div className={styles.metaItem}>
                  <small>Reference ID</small>
                  <strong>{snapshot.id}</strong>
                </div>
                <div className={styles.metaItem}>
                  <small>Submitted On</small>
                  <strong>{new Date(snapshot.createdAt).toLocaleDateString()}</strong>
                </div>
                {snapshot.reviewedAt && (
                  <div className={styles.metaItem}>
                    <small>Last Reviewed</small>
                    <strong>{new Date(snapshot.reviewedAt).toLocaleDateString()}</strong>
                  </div>
                )}
              </div>

              {snapshot.status === 'approved' && (
                <div style={{ marginTop: '1.25rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <Link href="/login">
                    <Button variant="primary" size="sm">
                      <FileCheck size={15} /> Sign In to Member Portal
                    </Button>
                  </Link>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

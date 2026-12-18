import React from 'react';
import Link from 'next/link';
import { CheckCircle, AlertTriangle } from 'lucide-react';

import { unsubscribeByToken } from '@/actions/newsletter.actions';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Newsletter Unsubscribe',
  description: 'Manage your Westbridge Research newsletter subscription.',
};

interface UnsubscribePageProps {
  searchParams: Promise<{ email?: string; token?: string }>;
}

export default async function UnsubscribePage({ searchParams }: UnsubscribePageProps) {
  const { email = '', token = '' } = await searchParams;
  const result = await unsubscribeByToken(email, token);

  return (
    <div style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', padding: '4rem 1rem' }}>
      <Card padding="lg" style={{ maxWidth: '520px', width: '100%', textAlign: 'center' }}>
        {result.success ? (
          <CheckCircle size={40} style={{ color: 'var(--color-success)', margin: '0 auto 1rem' }} />
        ) : (
          <AlertTriangle size={40} style={{ color: 'var(--color-error)', margin: '0 auto 1rem' }} />
        )}
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.75rem' }}>
          {result.success ? 'Unsubscribed Successfully' : 'Unsubscribe Failed'}
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
          {result.success ? result.message : result.error}
        </p>
        <Link href="/">
          <Button variant="primary">Return Home</Button>
        </Link>
      </Card>
    </div>
  );
}

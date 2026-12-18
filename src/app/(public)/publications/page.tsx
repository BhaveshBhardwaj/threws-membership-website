import React from 'react';
import { getPublicPublications } from '@/actions/publication.actions';
import PublicationsClient from './PublicationsClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Publications Archive',
  description: 'Peer-reviewed research papers, white papers, and conference proceedings.',
};

export default async function PublicationsPage() {
  const res = await getPublicPublications();
  const publications = res.success && Array.isArray(res.data) ? res.data : [];
  return <PublicationsClient initialPublications={publications} />;
}

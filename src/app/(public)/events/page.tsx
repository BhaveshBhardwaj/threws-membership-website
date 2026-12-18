import React from 'react';
import { getEvents } from '@/actions/cms.actions';
import EventsClient, { type PublicEventItem } from './EventsClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Events & Announcements',
  description: 'Upcoming research symposia, announcements, milestones, and collaborative calls.',
};

function getCurrentTimestamp(): number {
  return new Date().getTime();
}

export default async function EventsPage() {
  const res = await getEvents();
  const events: PublicEventItem[] = res.success && Array.isArray(res.data) ? res.data : [];
  const referenceTime = getCurrentTimestamp();
  return <EventsClient initialEvents={events} referenceTime={referenceTime} />;
}

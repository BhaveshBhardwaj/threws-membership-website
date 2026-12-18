'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, CalendarPlus, ExternalLink, MapPin, Search } from 'lucide-react';

import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { ORG } from '@/lib/site-content';

import styles from './page.module.css';

export interface PublicEventItem {
  _id: string;
  title: string;
  description: string;
  date: string;
  location?: string;
  type: 'event' | 'announcement' | 'milestone' | 'achievement' | 'collaboration';
  image?: string;
  link?: string;
}

const EVENT_TYPES: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'event', label: 'Events' },
  { id: 'announcement', label: 'Announcements' },
  { id: 'collaboration', label: 'Collaborations' },
  { id: 'milestone', label: 'Milestones' },
  { id: 'achievement', label: 'Achievements' },
];

const TYPE_VARIANTS: Record<PublicEventItem['type'], 'info' | 'warning' | 'success' | 'primary' | 'default'> = {
  event: 'info',
  announcement: 'warning',
  milestone: 'success',
  achievement: 'primary',
  collaboration: 'default',
};

function formatIcsDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

function downloadEventIcs(event: PublicEventItem) {
  const start = new Date(event.date);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const uid = `${event._id}@westbridgeresearch.com`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${ORG.name}//Events//EN`,
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatIcsDate(new Date().toISOString())}`,
    `DTSTART:${formatIcsDate(start.toISOString())}`,
    `DTEND:${formatIcsDate(end.toISOString())}`,
    `SUMMARY:${event.title.replace(/[\r\n]/g, ' ')}`,
    `DESCRIPTION:${event.description.replace(/[\r\n]/g, ' ')}`,
    event.location ? `LOCATION:${event.location.replace(/[\r\n]/g, ' ')}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function EventsClient({
  initialEvents,
  referenceTime,
}: {
  initialEvents: PublicEventItem[];
  referenceTime: number;
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [timeframe, setTimeframe] = useState<'all' | 'upcoming' | 'past'>('all');

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return initialEvents.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      const itemTime = new Date(item.date).getTime();
      if (timeframe === 'upcoming' && itemTime < referenceTime) return false;
      if (timeframe === 'past' && itemTime >= referenceTime) return false;

      if (query) {
        const hay = `${item.title} ${item.description} ${item.location || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [initialEvents, referenceTime, search, typeFilter, timeframe]);

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className="container">
          <span className={styles.kicker}>Events &amp; Announcements</span>
          <h1>Research Calendar &amp; Community Updates</h1>
          <p>
            Explore upcoming symposia, collaborative calls, institutional milestones, and announcements from {ORG.name}.
          </p>
        </div>
      </section>

      <section className={styles.section}>
        <div className="container">
          <div className={styles.controls}>
            <div className={styles.topControls}>
              <div className={styles.searchWrap}>
                <Search size={18} />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search events, announcements, or locations..."
                />
              </div>

              <div className={styles.timeTabs}>
                {(['all', 'upcoming', 'past'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setTimeframe(tab)}
                    className={`${styles.tabBtn} ${timeframe === tab ? styles.tabBtnActive : ''}`}
                  >
                    {tab === 'all' ? 'All Dates' : tab === 'upcoming' ? 'Upcoming' : 'Past'}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.typeTabs}>
              {EVENT_TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTypeFilter(t.id)}
                  className={`${styles.tabBtn} ${typeFilter === t.id ? styles.tabBtnActive : ''}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {filteredEvents.length === 0 ? (
            <div className={styles.emptyState}>
              <strong>No matching events or announcements found.</strong>
              <p>Try clearing your filters or check back soon for upcoming updates.</p>
            </div>
          ) : (
            <div className={styles.grid}>
              {filteredEvents.map((item) => (
                <Card key={item._id} padding="lg" hover className={styles.card}>
                  <div>
                    <div className={styles.cardTop}>
                      <Badge variant={TYPE_VARIANTS[item.type]}>{item.type}</Badge>
                      <span className={styles.datePill}>
                        <Calendar size={14} />
                        {new Date(item.date).toLocaleDateString(undefined, {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>

                    <h2 className={styles.cardTitle}>{item.title}</h2>
                    <p className={styles.cardDesc}>{item.description}</p>

                    {item.location && (
                      <div className={styles.metaRow}>
                        <MapPin size={14} />
                        <span>{item.location}</span>
                      </div>
                    )}
                  </div>

                  <div className={styles.cardActions}>
                    <Button variant="outline" size="sm" onClick={() => downloadEventIcs(item)}>
                      <CalendarPlus size={15} /> Add to Calendar
                    </Button>
                    {item.link && (
                      <a href={item.link} target="_blank" rel="noreferrer">
                        <Button variant="primary" size="sm">
                          Details <ExternalLink size={14} />
                        </Button>
                      </a>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

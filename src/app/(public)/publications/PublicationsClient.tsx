'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Copy, Download, ExternalLink, Eye, Quote, Search } from 'lucide-react';

import { incrementPublicationView, type PublicPublicationItem } from '@/actions/publication.actions';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { useToast } from '@/components/ui/Toast';
import { ORG } from '@/lib/site-content';

import styles from './page.module.css';

const PUB_TYPES: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All Types' },
  { id: 'research_paper', label: 'Research Papers' },
  { id: 'white_paper', label: 'White Papers' },
  { id: 'conference_proceeding', label: 'Conference Proceedings' },
  { id: 'student_project', label: 'Student Projects' },
  { id: 'featured_research', label: 'Featured Research' },
];

function formatType(type: string) {
  return type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function buildBibtex(pub: PublicPublicationItem): string {
  const year = new Date(pub.publicationDate).getFullYear();
  const firstAuthor = pub.authors[0]?.fullName?.split(' ').pop()?.toLowerCase() || 'westbridge';
  const key = `${firstAuthor}${year}`;
  const authorList = pub.authors.map((a) => a.fullName).join(' and ') || ORG.name;

  return `@article{${key},
  title={${pub.title}},
  author={${authorList}},
  year={${year}},
  publisher={${ORG.name}}${pub.doi ? `,\n  doi={${pub.doi}}` : ''}
}`;
}

function buildApa(pub: PublicPublicationItem): string {
  const year = new Date(pub.publicationDate).getFullYear();
  const authors = pub.authors.map((a) => a.fullName).join(', ') || ORG.name;
  const doiPart = pub.doi ? ` https://doi.org/${pub.doi.replace(/^https?:\/\/doi\.org\//i, '')}` : '';
  return `${authors} (${year}). ${pub.title}. ${ORG.name}.${doiPart}`;
}

export default function PublicationsClient({
  initialPublications,
}: {
  initialPublications: PublicPublicationItem[];
}) {
  const { toast } = useToast();
  const [publications, setPublications] = useState(initialPublications);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publications.filter((pub) => {
      if (typeFilter !== 'all' && pub.type !== typeFilter) return false;
      if (tagFilter && !pub.tags.includes(tagFilter)) return false;
      if (q) {
        const hay = `${pub.title} ${pub.abstract} ${pub.doi || ''} ${pub.tags.join(' ')} ${pub.authors.map((a) => a.fullName).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [publications, search, typeFilter, tagFilter]);

  const handleCopy = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    toast('success', `${label} citation copied to clipboard.`);
  };

  const handleRecordView = (id: string) => {
    setPublications((prev) => prev.map((p) => (p._id === id ? { ...p, views: p.views + 1 } : p)));
    incrementPublicationView(id).catch(() => {});
  };

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className="container">
          <span className={styles.kicker}>Scholarly Archive</span>
          <h1>Publications &amp; Proceedings</h1>
          <p>
            Browse peer-reviewed papers, white papers, conference proceedings, and student research published across the{' '}
            {ORG.name} network.
          </p>
        </div>
      </section>

      <section className={styles.section}>
        <div className="container">
          <div className={styles.controls}>
            <div className={styles.searchWrap}>
              <Search size={18} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title, abstract, author, DOI, or keyword..."
              />
            </div>

            <div className={styles.tabs}>
              {PUB_TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTypeFilter(t.id)}
                  className={`${styles.tabBtn} ${typeFilter === t.id ? styles.tabBtnActive : ''}`}
                >
                  {t.label}
                </button>
              ))}
              {tagFilter && (
                <button
                  type="button"
                  onClick={() => setTagFilter(null)}
                  className={`${styles.tabBtn} ${styles.tabBtnActive}`}
                >
                  Tag: {tagFilter} &times;
                </button>
              )}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className={styles.emptyState}>
              <BookOpen size={32} style={{ margin: '0 auto 0.75rem', opacity: 0.6 }} />
              <strong>No publications found.</strong>
              <p>Try adjusting your search or filter criteria.</p>
            </div>
          ) : (
            <div className={styles.list}>
              {filtered.map((pub) => (
                <Card key={pub._id} padding="lg" className={styles.pubCard}>
                  <div className={styles.pubHeader}>
                    <Badge variant="info">{formatType(pub.type)}</Badge>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
                      <span>
                        {new Date(pub.publicationDate).toLocaleDateString(undefined, {
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Eye size={14} /> {pub.views}
                      </span>
                    </div>
                  </div>

                  <h2 className={styles.pubTitle}>{pub.title}</h2>

                  <div className={styles.authors}>
                    {pub.authors.length > 0 ? (
                      pub.authors.map((author, idx) => (
                        <React.Fragment key={author._id}>
                          {idx > 0 && ', '}
                          <Link href={`/members/${author.membershipId}`}>{author.fullName}</Link>
                        </React.Fragment>
                      ))
                    ) : (
                      <span>{ORG.name} Research Syndicate</span>
                    )}
                  </div>

                  <p className={styles.abstract}>{pub.abstract}</p>

                  {pub.tags.length > 0 && (
                    <div className={styles.tags}>
                      {pub.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setTagFilter(tag)}
                          className={styles.tag}
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className={styles.actions}>
                    <Button variant="outline" size="sm" onClick={() => handleCopy(buildBibtex(pub), 'BibTeX')}>
                      <Quote size={14} /> Copy BibTeX
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleCopy(buildApa(pub), 'APA')}>
                      <Copy size={14} /> Copy APA
                    </Button>
                    {pub.doi && (
                      <a
                        href={pub.doi.startsWith('http') ? pub.doi : `https://doi.org/${pub.doi}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => handleRecordView(pub._id)}
                      >
                        <Button variant="ghost" size="sm">
                          DOI <ExternalLink size={14} />
                        </Button>
                      </a>
                    )}
                    {pub.fileUrl && (
                      <a
                        href={pub.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => handleRecordView(pub._id)}
                      >
                        <Button variant="primary" size="sm">
                          <Download size={14} /> PDF
                        </Button>
                      </a>
                    )}
                    {pub.externalUrl && (
                      <a
                        href={pub.externalUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => handleRecordView(pub._id)}
                      >
                        <Button variant="primary" size="sm">
                          Read Paper <ExternalLink size={14} />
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

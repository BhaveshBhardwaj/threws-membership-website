'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Handshake, Search, UserCheck } from 'lucide-react';

import { requestProjectCollaboration, type PublicProjectItem } from '@/actions/project.actions';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Modal from '@/components/ui/Modal';
import Textarea from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';

import styles from './page.module.css';

function formatFunding(status: PublicProjectItem['fundingStatus']) {
  if (status === 'funded') return 'Funded';
  if (status === 'seeking_funding') return 'Seeking Funding';
  return 'Independent';
}

export default function ProjectsClient({ initialProjects }: { initialProjects: PublicProjectItem[] }) {
  const { data: session } = useSession();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [fundingFilter, setFundingFilter] = useState('all');
  const [onlySeeking, setOnlySeeking] = useState(false);

  const [selectedProject, setSelectedProject] = useState<PublicProjectItem | null>(null);
  const [collabMessage, setCollabMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialProjects.filter((project) => {
      if (onlySeeking && !project.seekingCollaborators) return false;
      if (fundingFilter !== 'all' && project.fundingStatus !== fundingFilter) return false;
      if (q) {
        const hay = `${project.title} ${project.description} ${project.requiredSkills.join(' ')} ${project.leadResearcher?.fullName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialProjects, search, fundingFilter, onlySeeking]);

  const handleSendInterest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;

    setSubmitting(true);
    try {
      const res = await requestProjectCollaboration(selectedProject._id, collabMessage);
      if (res.success) {
        toast('success', res.message || 'Collaboration inquiry sent!');
        setSelectedProject(null);
        setCollabMessage('');
      } else {
        toast('error', res.error || 'Could not send collaboration request.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className="container">
          <span className={styles.kicker}>Research Syndicate</span>
          <h1>Active Research Projects &amp; Collaborations</h1>
          <p>
            Discover ongoing scholarly initiatives led by Westbridge members and connect with principal investigators
            seeking co-authors, domain specialists, and technical collaborators.
          </p>
        </div>
      </section>

      <section className={styles.section}>
        <div className="container">
          <Card padding="lg" className={styles.filters}>
            <div className={styles.searchWrap}>
              <Search size={18} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title, skill, or lead researcher..."
              />
            </div>

            <select
              value={fundingFilter}
              onChange={(e) => setFundingFilter(e.target.value)}
              className={styles.select}
            >
              <option value="all">All funding statuses</option>
              <option value="funded">Funded</option>
              <option value="seeking_funding">Seeking Funding</option>
              <option value="not_applicable">Independent</option>
            </select>

            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={onlySeeking}
                onChange={(e) => setOnlySeeking(e.target.checked)}
              />
              Seeking collaborators only
            </label>
          </Card>

          {filteredProjects.length === 0 ? (
            <div className={styles.emptyState}>
              <strong>No research projects match the current filters.</strong>
              <p>Active members can publish new collaborative projects from their Member Portal.</p>
            </div>
          ) : (
            <div className={styles.grid}>
              {filteredProjects.map((project) => (
                <Card key={project._id} padding="lg" hover className={styles.card}>
                  <div>
                    <div className={styles.badges}>
                      <Badge variant={project.status === 'active' ? 'success' : 'default'}>
                        {project.status.replace(/_/g, ' ')}
                      </Badge>
                      <Badge variant="info">{formatFunding(project.fundingStatus)}</Badge>
                      {project.seekingCollaborators && (
                        <Badge variant="warning">Seeking Collaborators</Badge>
                      )}
                    </div>

                    <h2 className={styles.cardTitle}>{project.title}</h2>
                    <p className={styles.cardDesc}>{project.description}</p>

                    {project.requiredSkills.length > 0 && (
                      <div className={styles.skills}>
                        {project.requiredSkills.map((skill) => (
                          <span key={skill} className={styles.skillTag}>
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className={styles.leadBox}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                        <UserCheck size={14} />
                        {project.leadResearcher ? (
                          <Link href={`/members/${project.leadResearcher.membershipId}`}>
                            {project.leadResearcher.fullName}
                          </Link>
                        ) : (
                          'Lead Researcher'
                        )}
                      </div>
                      {project.leadResearcher?.institution && (
                        <small style={{ color: 'var(--color-text-muted)' }}>
                          {project.leadResearcher.institution}
                        </small>
                      )}
                    </div>

                    {project.seekingCollaborators && (
                      session ? (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => setSelectedProject(project)}
                        >
                          <Handshake size={15} /> Collaborate
                        </Button>
                      ) : (
                        <Link href="/login">
                          <Button variant="outline" size="sm">
                            Sign in to join
                          </Button>
                        </Link>
                      )
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      <Modal
        isOpen={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
        title={`Collaborate on ${selectedProject?.title || 'Project'}`}
      >
        <form onSubmit={handleSendInterest} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>
            Send an introduction to{' '}
            <strong>{selectedProject?.leadResearcher?.fullName || 'the lead researcher'}</strong> explaining your
            relevant skills and how you would like to contribute.
          </p>
          <Textarea
            label="Your Collaboration Proposal"
            value={collabMessage}
            onChange={(e) => setCollabMessage(e.target.value)}
            placeholder="Share your background, relevant publications or skills, and availability..."
            rows={4}
            required
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <Button type="button" variant="ghost" onClick={() => setSelectedProject(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Send Inquiry
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

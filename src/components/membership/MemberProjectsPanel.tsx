'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { FolderPlus, ExternalLink } from 'lucide-react';

import {
  createMemberProject,
  getMyResearchProjects,
  type PublicProjectItem,
} from '@/actions/project.actions';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Textarea from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';

export default function MemberProjectsPanel() {
  const { toast } = useToast();
  const [projects, setProjects] = useState<PublicProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [skills, setSkills] = useState('');
  const [fundingStatus, setFundingStatus] = useState<'funded' | 'seeking_funding' | 'not_applicable'>('not_applicable');
  const [seekingCollaborators, setSeekingCollaborators] = useState(true);
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);

  useEffect(() => {
    let active = true;
    getMyResearchProjects()
      .then((res) => {
        if (active && res.success && res.data) {
          setProjects(res.data);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await createMemberProject({
        title,
        description,
        seekingCollaborators,
        requiredSkills: skills.split(',').map((s) => s.trim()).filter(Boolean),
        fundingStatus,
        startDate,
      });

      if (!res.success || !res.data) {
        toast('error', res.error || 'Could not publish project.');
        return;
      }

      toast('success', res.message || 'Project published.');
      setProjects((prev) => [res.data!, ...prev]);
      setTitle('');
      setDescription('');
      setSkills('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ marginBottom: '0.25rem' }}>My Research Projects</h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.92rem' }}>
            Publish research initiatives to attract collaborators from the Westbridge network.
          </p>
        </div>
        <Link href="/projects">
          <Button variant="outline" size="sm">
            <ExternalLink size={15} /> Browse Directory
          </Button>
        </Link>
      </div>

      <form
        onSubmit={handleCreate}
        style={{
          display: 'grid',
          gap: '1rem',
          padding: '1.25rem',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--color-border)',
          background: 'var(--color-bg-primary)',
        }}
      >
        <Input
          label="Project Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Federated Learning for Clinical Edge Devices"
          required
        />
        <Textarea
          label="Project Abstract / Description"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe objectives, methodology, and expected deliverables..."
          required
        />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <Input
            label="Required Skills (comma-separated)"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            placeholder="PyTorch, Signal Processing, Statistics"
          />
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.4rem' }}>
              Funding Status
            </label>
            <select
              value={fundingStatus}
              onChange={(e) => setFundingStatus(e.target.value as 'funded' | 'seeking_funding' | 'not_applicable')}
              style={{
                width: '100%',
                padding: '0.68rem 0.9rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--color-border)',
                background: 'var(--color-bg-secondary)',
                color: 'var(--color-text-primary)',
              }}
            >
              <option value="not_applicable">Independent</option>
              <option value="seeking_funding">Seeking Funding</option>
              <option value="funded">Funded</option>
            </select>
          </div>
          <Input
            label="Start Date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
          />
        </div>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={seekingCollaborators}
            onChange={(e) => setSeekingCollaborators(e.target.checked)}
          />
          Open to collaborator applications
        </label>

        <div>
          <Button type="submit" variant="primary" loading={saving}>
            <FolderPlus size={16} /> Publish Project
          </Button>
        </div>
      </form>

      {loading ? (
        <p style={{ color: 'var(--color-text-muted)' }}>Loading your projects...</p>
      ) : projects.length === 0 ? (
        <p style={{ color: 'var(--color-text-secondary)' }}>You have not published any research projects yet.</p>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {projects.map((proj) => (
            <div
              key={proj._id}
              style={{
                padding: '1.1rem',
                borderRadius: 'var(--radius-xl)',
                border: '1px solid var(--color-border)',
                background: 'var(--color-bg-primary)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <strong>{proj.title}</strong>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <Badge variant={proj.status === 'active' ? 'success' : 'default'}>{proj.status}</Badge>
                  {proj.seekingCollaborators && <Badge variant="warning">Seeking Collaborators</Badge>}
                </div>
              </div>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', marginTop: '0.45rem' }}>
                {proj.description}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

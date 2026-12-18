import React from 'react';
import { getPublicResearchProjects } from '@/actions/project.actions';
import ProjectsClient from './ProjectsClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Research Projects & Collaborations',
  description: 'Explore active research projects and connect with Westbridge collaborators.',
};

export default async function ProjectsPage() {
  const res = await getPublicResearchProjects();
  const projects = res.success && Array.isArray(res.data) ? res.data : [];
  return <ProjectsClient initialProjects={projects} />;
}

import React from 'react';
import { verifyMember } from '@/actions/member.actions';
import type { MemberData } from '@/types';
import VerifyMemberClient from './VerifyMemberClient';

export const metadata = {
  title: 'Membership Verification',
  description: 'Verify the authenticity of a member.',
};

interface VerifyMemberPageProps {
  searchParams: Promise<{ id?: string }>;
}

export default async function VerifyMemberPage({ searchParams }: VerifyMemberPageProps) {
  const { id } = await searchParams;
  const trimmedId = id?.trim() || '';

  let initialResult: MemberData | null = null;
  let initialError: string | null = null;

  if (trimmedId) {
    const res = await verifyMember(trimmedId);
    if (res.success && res.data) {
      initialResult = res.data;
    } else {
      initialError = res.error || 'No active member found with this ID or Email.';
    }
  }

  return (
    <VerifyMemberClient
      initialQuery={trimmedId}
      initialResult={initialResult}
      initialError={initialError}
    />
  );
}

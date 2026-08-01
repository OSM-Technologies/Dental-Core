import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import type { TimelineEvent } from '../useClinicalRecord';

const TIMELINE_QUERY = gql`query Timeline($patientId: String!, $filter: ClinicalTimelineFilterInput) {
  clinicalTimeline(patientId: $patientId, filter: $filter) {
    id eventType date title summary authorName appointmentId
  }
}`;

interface TimelineQueryData { clinicalTimeline: TimelineEvent[] }

export function useTimeline(patientId: string) {
  const query = useQuery<TimelineQueryData>(TIMELINE_QUERY, {
    variables: { patientId },
    skip: !patientId,
  });

  return {
    events: query.data?.clinicalTimeline ?? [],
    loading: query.loading,
    error: query.error?.message ?? null,
    refetch: () => query.refetch(),
  };
}

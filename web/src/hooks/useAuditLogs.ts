import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';

export type AuditMetadata =
  | null
  | string
  | number
  | boolean
  | AuditMetadata[]
  | { [key: string]: AuditMetadata };

export interface AuditLogUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  status: string;
}

export interface AuditLog {
  id: string;
  userId?: string | null;
  action: string;
  resourceType?: string | null;
  resourceId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata: AuditMetadata;
  createdAt: string;
  user?: AuditLogUser | null;
}

export interface AuditLogFilter {
  search?: string;
  userId?: string;
  action?: string;
  resourceType?: string;
  resourceId?: string;
  fromDate?: string;
  toDate?: string;
}

interface Page<T> {
  items: T[];
  total: number;
  skip: number;
  take: number;
}

interface AuditLogsQueryData {
  auditLogs: Page<AuditLog>;
}

interface AuditLogQueryData {
  auditLogById: AuditLog | null;
}

export const AUDIT_LOG_FIELDS = gql`
  fragment AuditLogFields on AuditLogPayload {
    id
    userId
    action
    resourceType
    resourceId
    ipAddress
    userAgent
    metadata
    createdAt
    user {
      id
      firstName
      lastName
      email
      status
    }
  }
`;

export const AUDIT_LOGS_QUERY = gql`
  ${AUDIT_LOG_FIELDS}
  query AuditLogs($filter: AuditLogFilterInput, $skip: Int, $take: Int) {
    auditLogs(filter: $filter, skip: $skip, take: $take) {
      items {
        ...AuditLogFields
      }
      total
      skip
      take
    }
  }
`;

export const AUDIT_LOG_QUERY = gql`
  ${AUDIT_LOG_FIELDS}
  query AuditLogById($id: String!) {
    auditLogById(id: $id) {
      ...AuditLogFields
    }
  }
`;

export function useAuditLogs(filter?: AuditLogFilter, skip = 0, take = 20) {
  const { data, loading, error, refetch } = useQuery<AuditLogsQueryData>(
    AUDIT_LOGS_QUERY,
    {
      variables: { filter: filter || {}, skip, take },
      notifyOnNetworkStatusChange: true,
    },
  );

  return {
    logs: data?.auditLogs.items ?? [],
    total: data?.auditLogs.total ?? 0,
    skip: data?.auditLogs.skip ?? skip,
    take: data?.auditLogs.take ?? take,
    loading,
    error: error?.message ?? null,
    refetch,
  };
}

export function useAuditLogById(id?: string | null) {
  const { data, loading, error, refetch } = useQuery<AuditLogQueryData>(
    AUDIT_LOG_QUERY,
    {
      variables: { id },
      skip: !id,
    },
  );

  return {
    log: data?.auditLogById ?? null,
    loading,
    error: error?.message ?? null,
    refetch,
  };
}

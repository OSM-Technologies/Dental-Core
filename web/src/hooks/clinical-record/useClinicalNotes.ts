import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { notifySuccess } from '@/lib/toast';
import type { ClinicalNoteItem, NoteInput } from '../useClinicalRecord';

const NOTES_QUERY = gql`query Notes($clinicalRecordId: String!) {
  clinicalNotesByPatient(clinicalRecordId: $clinicalRecordId) {
    id clinicalRecordId appointmentId authorId noteType subjective objective
    assessment plan generalNote status amendedAt amendmentReason createdAt
  }
}`;

const CREATE_NOTE = gql`mutation CreateNote($input: CreateClinicalNoteInput!) {
  createClinicalNote(input: $input) { id noteType status }
}`;
const FINALIZE_NOTE = gql`mutation FinalizeNote($id: String!) {
  finalizeClinicalNote(id: $id) { id status }
}`;
const ARCHIVE_NOTE = gql`mutation ArchiveNote($id: String!) {
  archiveClinicalNote(id: $id) { id status }
}`;

interface NotesQueryData { clinicalNotesByPatient: ClinicalNoteItem[] }

export function useClinicalNotes(clinicalRecordId?: string) {
  const query = useQuery<NotesQueryData>(NOTES_QUERY, {
    variables: { clinicalRecordId: clinicalRecordId || '' },
    skip: !clinicalRecordId,
  });

  const [createNote] = useMutation(CREATE_NOTE);
  const [finalizeNote] = useMutation(FINALIZE_NOTE);
  const [archiveNote] = useMutation(ARCHIVE_NOTE);

  return {
    items: query.data?.clinicalNotesByPatient ?? [],
    loading: query.loading,
    error: query.error?.message ?? null,
    add: (input: NoteInput) => createNote({ variables: { input } }).then(() => { notifySuccess('Nota clínica guardada'); query.refetch(); }),
    finalize: (id: string) => finalizeNote({ variables: { id } }).then(() => { notifySuccess('Nota clínica finalizada'); query.refetch(); }),
    archive: (id: string) => archiveNote({ variables: { id } }).then(() => { notifySuccess('Nota clínica archivada'); query.refetch(); }),
    refetch: () => query.refetch(),
  };
}

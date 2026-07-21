import { useState, useCallback } from 'react';

// ─── Types ───
export interface Treatment {
  id: string;
  name: string;
  description: string;
  price: number;
  estimatedDuration: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TreatmentInput {
  name: string;
  description: string;
  price: number;
  estimatedDuration: number;
}

// ─── Mock data (remove when GraphQL backend exists) ───
const MOCK: Treatment[] = [
  {
    id: '1', name: 'Prophylaxis Cleaning',
    description: 'Routine dental cleaning to remove plaque and tartar, polish teeth, and prevent gum disease.',
    price: 120, estimatedDuration: 45, isActive: true,
    createdAt: '2026-06-01T08:00:00Z', updatedAt: '2026-06-01T08:00:00Z',
  },
  {
    id: '2', name: 'Composite Filling',
    description: 'Tooth-colored resin filling used to restore decayed or damaged teeth with a natural appearance.',
    price: 210, estimatedDuration: 60, isActive: true,
    createdAt: '2026-06-02T08:00:00Z', updatedAt: '2026-06-02T08:00:00Z',
  },
  {
    id: '3', name: 'Endodontic Therapy',
    description: 'Root canal treatment to remove infected pulp, clean the canal, and seal the tooth.',
    price: 850, estimatedDuration: 120, isActive: true,
    createdAt: '2026-06-03T08:00:00Z', updatedAt: '2026-06-03T08:00:00Z',
  },
  {
    id: '4', name: 'Teeth Whitening',
    description: 'Professional bleaching treatment to lighten teeth and remove stains for a brighter smile.',
    price: 350, estimatedDuration: 90, isActive: true,
    createdAt: '2026-06-04T08:00:00Z', updatedAt: '2026-06-04T08:00:00Z',
  },
  {
    id: '5', name: 'Dental Implant',
    description: 'Surgical placement of a titanium post to replace a missing tooth root, followed by crown.',
    price: 2500, estimatedDuration: 180, isActive: false,
    createdAt: '2026-06-05T08:00:00Z', updatedAt: '2026-06-05T08:00:00Z',
  },
];

// ─── Hook ───
export function useTreatments() {
  const [treatments, setTreatments] = useState<Treatment[]>(MOCK);
  const [loading, setLoading] = useState(false);

  const search = useCallback((query: string) => {
    setLoading(true);
    setTimeout(() => {
      const q = query.toLowerCase();
      const filtered = MOCK.filter(
        (t) => t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q),
      );
      setTreatments(filtered);
      setLoading(false);
    }, 200);
  }, []);

  const create = useCallback((input: TreatmentInput) => {
    const novo: Treatment = {
      id: String(Date.now()),
      ...input,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setTreatments((prev) => [novo, ...prev]);
  }, []);

  const update = useCallback((id: string, input: Partial<TreatmentInput>) => {
    setTreatments((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...input, updatedAt: new Date().toISOString() } : t)),
    );
  }, []);

  const deactivate = useCallback((id: string) => {
    setTreatments((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isActive: false } : t)),
    );
  }, []);

  return { treatments, loading, search, create, update, deactivate };
}

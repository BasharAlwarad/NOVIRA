// Mirrors backend/Endpoints/FamilyShareEndpoints.cs and
// backend/Services/FamilyShareSnapshot.cs (G14 "Share with family").
import type { PlanPath } from '@/lib/my-plan';

export type FamilyVerdictKind = 'confirmed' | 'alternative' | 'suggested' | 'unclear';
export type FamilyEvaluablePath = 'university' | 'ausbildung' | 'employment';
export type FamilyFit = 'strong' | 'borderline' | 'weak';

// Only ids, numbers and known options: the backend refuses anything else.
export interface FamilyShareSnapshot {
  path: PlanPath;
  startMonth: string; // yyyy-MM
  germanLevel: string | null;
  schoolCertificateOnly: boolean;
  occupationField: string | null;
  documents: number;
  applications: number;
  entered: Record<string, number> | null;
  verdictKind: FamilyVerdictKind | null;
  highlightedPath: FamilyEvaluablePath | null;
  fit: Partial<Record<FamilyEvaluablePath, FamilyFit>> | null;
}

export interface FamilyShareStatus {
  active: boolean;
  createdAt: string | null;
  expiresAt: string | null;
}

export interface FamilyShareCreated {
  token: string;
  expiresAt: string;
}

export interface FamilySharePublic {
  snapshot: FamilyShareSnapshot;
  createdAt: string;
}

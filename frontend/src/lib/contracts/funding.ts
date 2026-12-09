// Mirrors backend/Endpoints/FundingEndpoints.cs (G16 funding finder).
export type FundingPath = 'Study' | 'Research' | 'Ausbildung';
export type FundingLevel = 'Bachelor' | 'Master' | 'PhD' | 'Ausbildung' | 'SkilledWork';
export type FundingFromAbroad = 'Yes' | 'AfterArrival' | 'PartnerUniversityOnly' | 'Unclear';

export interface FundingOption {
  id: string;
  name: string;
  provider: string;
  path: FundingPath;
  levels: FundingLevel[];
  amount: string | null;
  whoApplies: string;
  fromAbroad: FundingFromAbroad;
  german: string | null;
  minWorkYears: number | null;
  condition: string | null;
  nextDeadline: string | null; // yyyy-MM-dd
  deadlineNote: string | null;
  url: string;
  remindable: boolean;
}

export interface FundingListResponse {
  checked: string;
  options: FundingOption[];
}

export interface FundingIdsResponse {
  ids: string[];
}

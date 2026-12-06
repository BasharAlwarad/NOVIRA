import {
  DesiredPath,
  EducationLevel,
  FinancialSituation,
  LanguageCertificateStatus,
  LanguageLevel,
  OccupationField,
  PassportStatus,
  RegionFlexibility,
  StartTimeline,
  WorkExperience,
  type AssessmentAnswers,
} from '@/types/assessment';

// A complete, realistic answer set for unit tests; override what a test
// is about.
export function makeAnswers(overrides: Partial<AssessmentAnswers> = {}): AssessmentAnswers {
  return {
    country: 'egypt',
    age: '24',
    highestEducation: EducationLevel.Bachelors,
    occupationField: OccupationField.SoftwareDevelopment,
    targetOccupationFields: [],
    workExperience: WorkExperience.TwoToFiveYears,
    desiredPath: DesiredPath.University,
    germanLevel: LanguageLevel.B2,
    englishLevel: LanguageLevel.Fluent,
    languageCertificate: LanguageCertificateStatus.CertifiedBoth,
    passportStatus: PassportStatus.Yes,
    germanyConnection: [],
    financialSituation: FinancialSituation.MoreThan12000,
    startTimeline: StartTimeline.SixToTwelveMonths,
    regionFlexibility: RegionFlexibility.OpenToAnyRegion,
    ...overrides,
  } as AssessmentAnswers;
}

'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import {
  deleteMyIntakePhoto,
  fetchMyIntake,
  fetchMyIntakePhotoUrl,
  generateMyIntakeSummary,
  saveMyIntake,
  submitMyIntake,
  uploadMyIntakePhoto,
} from '@/lib/api/intake';
import { updateMyProfile } from '@/lib/api/account';
import { assessmentAnswersFromProfileSnapshot, buildProfileSnapshot } from '@/lib/profile-snapshot';
import {
  ASSESSMENT_QUESTION_DEFINITIONS,
  createDefaultAssessmentAnswers,
  LanguageCertificateStatus,
  type AssessmentAnswers,
  type AssessmentAnswerValue,
  type AssessmentQuestionDefinition,
  type AssessmentQuestionId,
} from '@/types/assessment';
import { CvDownload } from '@/components/cv-download';
import { CollapsibleSection } from '@/components/collapsible-section';
import { SearchableSelect } from '@/components/assessment/SearchableSelect';
import type { SearchableSelectOption } from '@/components/assessment/SearchableSelect';
import { FieldMultiPicker } from '@/components/assessment/FieldMultiPicker';
import { MultiSelectDropdown } from '@/components/assessment/MultiSelectDropdown';
import type { MultiSelectDropdownOption } from '@/components/assessment/MultiSelectDropdown';
import type { Account } from '@/lib/contracts/account';
import type { ProfileSnapshot } from '@/lib/contracts/leads';
import type {
  IntakeEducationEntry,
  IntakeExperienceEntry,
  IntakePrefill,
  IntakeStatus,
  SaveIntakeRequest,
} from '@/lib/contracts/intake';

// Round 16: absorbs everything the old standalone /account/intake page did —
// that page is now just a redirect. The founder's ask was "no navigation to
// edit, show the data and let me update it right here" — this component is
// the whole editable surface, rendered inline on /account itself, same
// self-contained/self-fetching pattern MessagesPanel and Tier3RequestCard
// already use (keeps account/page.tsx from having to own all this state).

const VERIFIABLE_QUESTION_IDS: AssessmentQuestionId[] = [
  'highestEducation',
  'occupationField',
  'germanLevel',
  'englishLevel',
  'passportStatus',
];

function sanitizeAnswers(answers: AssessmentAnswers): AssessmentAnswers {
  const sanitized = { ...answers } as Record<string, AssessmentAnswerValue>;
  for (const definition of ASSESSMENT_QUESTION_DEFINITIONS as ReadonlyArray<
    AssessmentQuestionDefinition<AssessmentQuestionId>
  >) {
    if (!definition.options) continue;
    const validValues = new Set(definition.options.map((o) => o.value));
    const current = sanitized[definition.id];
    if (definition.multiSelect && Array.isArray(current)) {
      sanitized[definition.id] = current.filter((v) => validValues.has(v));
    } else if (typeof current === 'string' && current && !validValues.has(current)) {
      sanitized[definition.id] = definition.id === 'country' ? '' : null;
    }
  }
  return sanitized as unknown as AssessmentAnswers;
}

// Whole years between a date-of-birth string and today — used only once a
// document has actually confirmed the DOB (see the "age" special-case in
// the fields grid below), never from the self-reported DOB in Contact
// details, which is no more reliable than the self-reported age range it
// would be replacing.
function computeAgeFromDob(dob: string): number | null {
  const date = new Date(dob);
  if (Number.isNaN(date.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - date.getFullYear();
  const monthDiff = now.getMonth() - date.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < date.getDate())) {
    age -= 1;
  }
  return age;
}

const verifiedTagClass =
  'ms-1.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700';

// G8 / App-Review C1 (2026-12-10): the occupation list (110 fields) used to
// sit fully open on /account, about a phone screen tall on its own. Now it
// shows the current choice and opens the same search list on "Change",
// closing again once something is picked. An empty value opens straight away.
export function ClosedSearchableSelect({
  options,
  value,
  onChange,
  placeholder,
  label,
}: {
  options: ReadonlyArray<SearchableSelectOption>;
  value: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = value ? options.find((option) => option.value === value) : undefined;

  if (!open && selected) {
    return (
      <div className="mt-1 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5">
        <span className="text-sm text-slate-900" data-testid="closed-select-value">
          {selected.label}
        </span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Change ${label.toLowerCase()}`}
          className="shrink-0 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
        >
          Change
        </button>
      </div>
    );
  }

  return (
    <div className="mt-1 space-y-2">
      <SearchableSelect
        options={options}
        value={value}
        onChange={(v) => {
          onChange(v);
          setOpen(false);
        }}
        placeholder={placeholder}
        label={label}
      />
      {selected && (
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs font-semibold text-slate-500 underline-offset-2 hover:underline"
        >
          Keep {selected.label}
        </button>
      )}
    </div>
  );
}

function ProfileField({
  definition,
  value,
  onChange,
  verifiedInfo,
  referenceNote,
  excludeValues,
}: {
  definition: AssessmentQuestionDefinition<AssessmentQuestionId>;
  // Options not offered (the background field, for "fields to move into").
  excludeValues?: ReadonlyArray<string>;
  value: AssessmentAnswerValue;
  onChange: (value: AssessmentAnswerValue) => void;
  verifiedInfo?: VerifiedFieldInfo | null;
  // A plain informational fact from a document — deliberately NOT a
  // confirmed/diverges badge like verifiedInfo above (added 2026-11-30 for
  // Country specifically: a passport only proves nationality/citizenship,
  // never "where you currently live," which is what this question actually
  // asks — someone can legitimately hold a different passport nationality
  // than their country of residence. Claiming this field is "✓ Verified"
  // from a passport would confirm a different fact than the one asked, so
  // it's surfaced as a neutral reference note instead, never a match/
  // mismatch judgment).
  referenceNote?: string | null;
}) {
  // Connects the visible label to the select for screen readers — axe
  // flagged all 11 profile selects as unnamed (docs/product/App-Review.md D2).
  const fieldId = useId();
  return (
    <div>
      <label className={labelClass} htmlFor={definition.searchable || definition.multiSelect ? undefined : fieldId}>
        {definition.label}
      </label>
      {definition.searchable && definition.multiSelect ? (
        <div className="mt-1 space-y-2">
          {definition.helpText && <p className="text-xs leading-5 text-slate-500">{definition.helpText}</p>}
          <FieldMultiPicker
            options={(definition.options ?? []) as SearchableSelectOption[]}
            value={(Array.isArray(value) ? (value as string[]) : []).filter((v) => !excludeValues?.includes(v))}
            onChange={onChange}
            max={definition.maxSelections ?? 3}
            label={definition.label}
            placeholder={definition.placeholder}
            exclude={excludeValues}
          />
        </div>
      ) : definition.searchable ? (
        <ClosedSearchableSelect
          options={(definition.options ?? []) as SearchableSelectOption[]}
          value={typeof value === 'string' ? value : null}
          onChange={(v) => onChange(v)}
          placeholder={definition.placeholder}
          label={definition.label}
        />
      ) : definition.multiSelect ? (
        <MultiSelectDropdown
          options={(definition.options ?? []) as MultiSelectDropdownOption[]}
          selectedValues={Array.isArray(value) ? (value as string[]) : []}
          onChange={onChange}
          exclusiveValue={definition.exclusiveOptionValue as string | undefined}
        />
      ) : (
        <select
          id={fieldId}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          className={`mt-1 ${inputClass}`}
        >
          <option value="" disabled>
            Select…
          </option>
          {definition.options?.map((option) => (
            <option key={option.value as string} value={option.value as string}>
              {option.label}
            </option>
          ))}
        </select>
      )}
      {verifiedInfo && !verifiedInfo.diverges && (
        <p className="mt-1 text-[11px] font-semibold text-emerald-700">
          ✓ {verifiedInfo.confirmedMessage ?? `Confirmed as ${verifiedInfo.label} from a document`}
        </p>
      )}
      {verifiedInfo && verifiedInfo.diverges && (
        <p className="mt-1 text-xs font-semibold text-amber-700">
          {verifiedInfo.unconfirmedMessage ??
            (verifiedInfo.affectsMatching && !verifiedInfo.canUpdateViaNewDocument
              ? `An approved document confirmed "${verifiedInfo.label}" — matching still uses that, not what you just entered here. If this is a deliberate change (a different path you're now pursuing), let us know via Messages so we can take a look.`
              : verifiedInfo.affectsMatching
                ? `An approved document confirmed "${verifiedInfo.label}" — matching still uses that, not what you just entered here. If you've genuinely improved since (e.g. a new certificate or a finished qualification), upload the updated document and we'll update this once it's approved.`
                : `An approved document confirmed "${verifiedInfo.label}" — this doesn't affect matching, just shown for reference. If it's changed since (e.g. a renewed passport), upload the updated document to keep this current.`)}
        </p>
      )}
      {referenceNote && <p className="mt-1 text-[11px] text-slate-500">{referenceNote}</p>}
    </div>
  );
}

// Added 2026-11-08 alongside the divergence check below — a verified field
// used to only ever show a quiet green confirmation, even when the current
// self-report answer had since drifted away from it. That was silently
// misleading for the 4 fields MatchingService.cs actually prefers the
// verified value for (occupationField/highestEducation/germanLevel/
// englishLevel): the edit looked like it took effect, but real /matches
// results kept using the old verified value with no explanation anywhere.
// passportStatus is verifiable too but isn't read by matching at all, so
// its divergence note is informational only (affectsMatching: false).
//
// canUpdateViaNewDocument (added 2026-11-09, after thinking through where
// this app's data-verification design should and shouldn't lock a field —
// see the conversation this came out of) splits the verifiable fields into
// two different kinds: highestEducation/germanLevel/englishLevel/
// passportStatus are facts a document can legitimately supersede (someone
// finishes a degree, re-tests into a higher level, renews a passport) —
// the real fix for those is a new document, which RecomputeVerifiedData
// already picks up automatically once approved, no extra code needed.
// occupationField is different in kind: it's a declared choice of path,
// not a fact a document corrects, so a career pivot away from a verified
// degree is never "fixed" by uploading something — it just needs a human
// to notice the change was deliberate.
interface VerifiedFieldInfo {
  label: string;
  diverges: boolean;
  affectsMatching: boolean;
  canUpdateViaNewDocument: boolean;
  // languageCertificate (added 2026-11-30) doesn't fit the label-equality
  // shape the other fields use — self-report is a 4-way enum (which
  // language(s)), but the only thing a document can actually confirm is a
  // boolean (VerifiedHasCertifiedLanguageProof: does ANY approved
  // certificate exist). These override the generic interpolated text with
  // wording that matches what was actually confirmed/not confirmed.
  confirmedMessage?: string;
  unconfirmedMessage?: string;
}

// Backend enums arrive as PascalCase member names (JsonStringEnumConverter)
// — same humanizing trick already used on the admin user-detail page, kept
// as its own small local copy rather than a shared import for something
// this trivial.
function humanizeEnumValue(value: string): string {
  return value.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
}

const inputClass =
  'w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100';
const labelClass = 'text-xs font-semibold text-slate-600';

function emptyExperience(): IntakeExperienceEntry {
  return { title: '', employer: '', location: null, startDate: null, endDate: null, bullets: [] };
}

function emptyEducation(): IntakeEducationEntry {
  return {
    institution: '',
    qualification: '',
    fieldOfStudy: null,
    city: null,
    startDate: null,
    endDate: null,
    grade: null,
  };
}

function formFromPrefill(prefill: IntakePrefill | null): SaveIntakeRequest {
  const education: IntakeEducationEntry[] = [];
  if (prefill && (prefill.institutionName || prefill.highestEducation || prefill.fieldOfStudy)) {
    education.push({
      ...emptyEducation(),
      institution: prefill.institutionName ?? '',
      qualification: prefill.highestEducation ? humanizeEnumValue(prefill.highestEducation) : '',
      fieldOfStudy: prefill.fieldOfStudy,
    });
  }

  return {
    fullName: prefill?.fullName ?? null,
    phoneNumber: null,
    address: null,
    dateOfBirth: prefill?.dateOfBirth ?? null,
    summary: null,
    experience: [],
    education,
    technicalSkills: null,
    drivingLicence: false,
    certifications: null,
    hobbies: null,
  };
}

const STATUS_LABELS: Record<IntakeStatus, string> = {
  NotStarted: 'Not started',
  InProgress: 'In progress',
  Submitted: 'Submitted for review',
};

// No title/h2 here (round 22) — this now renders inside CollapsibleSection's
// own body, which already owns the title (plus an entry-count teaser as its
// description, visible even collapsed). Keeping a second h2 here read as the
// section name appearing twice.
function RepeatableSectionHeader({
  description,
  onAdd,
  addLabel,
}: {
  description: string;
  onAdd: () => void;
  addLabel: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <p className="text-xs text-slate-500">{description}</p>
      <button
        type="button"
        onClick={onAdd}
        className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
      >
        {addLabel}
      </button>
    </div>
  );
}

function ExperienceCard({
  entry,
  onChange,
  onRemove,
}: {
  entry: IntakeExperienceEntry;
  onChange: (entry: IntakeExperienceEntry) => void;
  onRemove: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          value={entry.title}
          onChange={(e) => onChange({ ...entry, title: e.target.value })}
          placeholder="Role / position (or internship, part-time job, school project)"
          className={inputClass}
        />
        <input
          value={entry.employer}
          onChange={(e) => onChange({ ...entry, employer: e.target.value })}
          placeholder="Employer / organization"
          className={inputClass}
        />
        <input
          value={entry.location ?? ''}
          onChange={(e) => onChange({ ...entry, location: e.target.value || null })}
          placeholder="Location (optional)"
          className={inputClass}
        />
        <div className="flex gap-2">
          <input
            value={entry.startDate ?? ''}
            onChange={(e) => onChange({ ...entry, startDate: e.target.value || null })}
            placeholder="Start (e.g. Sep 2023)"
            className={inputClass}
          />
          <input
            value={entry.endDate ?? ''}
            onChange={(e) => onChange({ ...entry, endDate: e.target.value || null })}
            placeholder="End (blank = present)"
            className={inputClass}
          />
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <p className={labelClass}>What did you do — a few short lines</p>
        {entry.bullets.map((bullet, index) => (
          <div key={index} className="flex gap-2">
            <input
              value={bullet}
              onChange={(e) => {
                const bullets = [...entry.bullets];
                bullets[index] = e.target.value;
                onChange({ ...entry, bullets });
              }}
              placeholder="e.g. Assisted with patient care under supervision"
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => onChange({ ...entry, bullets: entry.bullets.filter((_, i) => i !== index) })}
              className="shrink-0 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-500 hover:bg-slate-100"
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange({ ...entry, bullets: [...entry.bullets, ''] })}
          className="text-xs font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
        >
          + Add a line
        </button>
      </div>

      <button
        type="button"
        onClick={onRemove}
        className="mt-3 text-xs font-semibold text-red-600 underline underline-offset-2 hover:text-red-700"
      >
        Remove this entry
      </button>
    </div>
  );
}

function EducationCard({
  entry,
  onChange,
  onRemove,
}: {
  entry: IntakeEducationEntry;
  onChange: (entry: IntakeEducationEntry) => void;
  onRemove: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          value={entry.institution}
          onChange={(e) => onChange({ ...entry, institution: e.target.value })}
          placeholder="Institution (school, university, training provider)"
          className={inputClass}
        />
        <input
          value={entry.qualification}
          onChange={(e) => onChange({ ...entry, qualification: e.target.value })}
          placeholder="Qualification (e.g. Thanaweya Amma, Bachelor's)"
          className={inputClass}
        />
        <input
          value={entry.fieldOfStudy ?? ''}
          onChange={(e) => onChange({ ...entry, fieldOfStudy: e.target.value || null })}
          placeholder="Field of study (optional)"
          className={inputClass}
        />
        <input
          value={entry.city ?? ''}
          onChange={(e) => onChange({ ...entry, city: e.target.value || null })}
          placeholder="City (optional)"
          className={inputClass}
        />
        <div className="flex gap-2">
          <input
            value={entry.startDate ?? ''}
            onChange={(e) => onChange({ ...entry, startDate: e.target.value || null })}
            placeholder="Start (e.g. 2021)"
            className={inputClass}
          />
          <input
            value={entry.endDate ?? ''}
            onChange={(e) => onChange({ ...entry, endDate: e.target.value || null })}
            placeholder="End (blank = present)"
            className={inputClass}
          />
        </div>
        <input
          value={entry.grade ?? ''}
          onChange={(e) => onChange({ ...entry, grade: e.target.value || null })}
          placeholder="Grade (optional — only if it helps your case)"
          className={inputClass}
        />
      </div>

      <button
        type="button"
        onClick={onRemove}
        className="mt-3 text-xs font-semibold text-red-600 underline underline-offset-2 hover:text-red-700"
      >
        Remove this entry
      </button>
    </div>
  );
}

function PhotoSection({
  photoUrl,
  hasPhoto,
  onUploaded,
  onRemoved,
}: {
  photoUrl: string | null;
  hasPhoto: boolean;
  onUploaded: () => void;
  onRemoved: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      await uploadMyIntakePhoto(file);
      setFile(null);
      onUploaded();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteMyIntakePhoto();
      onRemoved();
    } catch {
      setError('Failed to remove photo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-slate-900">Photo</h2>
      <p className="mt-1 text-xs text-slate-500">
        Entirely optional. A photo is customary on a German CV but never required — employers
        legally can&apos;t demand one. Include it only if you&apos;re comfortable doing so.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        {hasPhoto && photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- a short-lived SAS URI, not a static asset Next's optimizer should cache
          <img
            src={photoUrl}
            alt="Your CV photo"
            className="h-20 w-20 rounded-2xl border border-slate-200 object-cover"
          />
        )}
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <input
            type="file"
            aria-label="CV photo (JPEG or PNG)"
            accept="image/jpeg,image/png"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="text-xs text-slate-600 file:me-3 file:rounded-full file:border-0 file:bg-emerald-400 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-950"
          />
          <button
            type="button"
            disabled={!file || busy}
            onClick={handleUpload}
            className="rounded-full bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Working…' : hasPhoto ? 'Replace photo' : 'Upload photo'}
          </button>
          {hasPhoto && (
            <button
              type="button"
              disabled={busy}
              onClick={handleRemove}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Remove
            </button>
          )}
        </div>
      </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </section>
  );
}

type LoadState = { status: 'loading' } | { status: 'error' } | { status: 'loaded' };

export function EditableProfileSection({ account }: { account: Account }) {
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });
  const [profileAnswers, setProfileAnswers] = useState<AssessmentAnswers>(createDefaultAssessmentAnswers());
  const [form, setForm] = useState<SaveIntakeRequest | null>(null);
  const [intakeStatus, setIntakeStatus] = useState<IntakeStatus>('NotStarted');
  const [hasPhoto, setHasPhoto] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  // One consolidated save action for the whole page (round 2026-11-01,
  // replacing the earlier "Save profile" button + bottom "Save" button —
  // the founder's explicit ask: "i dont want to have many buttons saving
  // changes"). `saveStatus` drives the floating button's color/label;
  // `initialSnapshot` is the JSON snapshot taken right after load, used to
  // detect unsaved changes so the button only appears once something's
  // actually been edited. Plain state rather than a ref — this project's
  // lint config flags reading a ref's `.current` during render (it bypasses
  // React's re-render guarantees), and `isDirty` below is computed during
  // render on every keystroke anyway, so a ref bought nothing here.
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error' | 'blocked'>('idle');
  const [cvGroupOpen, setCvGroupOpen] = useState(false);
  const [saveDetail, setSaveDetail] = useState<string | null>(null);
  const [initialSnapshot, setInitialSnapshot] = useState<string | null>(null);
  // Tracked separately from initialSnapshot above (added 2026-11-08) so a
  // save can tell WHICH half actually changed, not just "something did."
  const [initialProfileAnswersJson, setInitialProfileAnswersJson] = useState<string | null>(null);
  const [initialFormJson, setInitialFormJson] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'blocked' | 'error' | 'success'>('idle');

  // The "AI summary" draft button (built 2026-11-29) — gate state comes
  // straight from the backend (tier + approved-document count + "changed
  // since last generation", see EvaluateSummaryGateAsync) rather than being
  // re-derived here, so the button's disabled reason always matches what
  // the server would actually say if clicked anyway.
  const [canGenerateSummary, setCanGenerateSummary] = useState(false);
  const [cannotGenerateSummaryReason, setCannotGenerateSummaryReason] = useState<string | null>(null);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [generateSummaryError, setGenerateSummaryError] = useState<string | null>(null);
  // History: this started 2026-11-08 as a Summary-only, session-only
  // nudge, then generalized the same day to a banner covering the whole
  // CV-content block (Summary, Experience, Skills, Certifications) shown
  // as the OUTCOME of a save (a profile-only save left the banner up,
  // meant as a reminder to go check the CV afterward) — an even earlier
  // version that set it live on every keystroke, before Save, was found to
  // read as "this already happened" and was reverted the same day.
  // Redesigned again 2026-11-27 (founder's own call): rather than silently
  // saving and then reminding the user to go check their CV afterward,
  // Save is now a hard block — computed fresh at the moment Save is
  // clicked (see handleSaveAll/handleSubmit below), not tracked as its own
  // standing piece of state anymore. If the matching profile changed but
  // none of the CV sections did in that same attempt, the save never
  // happens at all, and `saveStatus` flips to `'blocked'` with an
  // explanatory message instead. Deliberately NOT "summary specifically"
  // (the founder's first proposal) — any one of summary/experience/
  // education/skills/hobbies counts, since a user who genuinely updated
  // their skills list has still done the real work this gate exists to
  // force, even if they never touched the summary paragraph itself. No
  // bypass — the founder's explicit choice over a "save anyway" escape
  // hatch, accepting that an edit to one profile field with truly no
  // bearing on the CV still requires some CV touch before anything
  // (including unrelated fields like phone number) can be saved in that
  // same action.

  const reloadPhoto = () => {
    fetchMyIntakePhotoUrl()
      .then((url) => {
        setPhotoUrl(url);
        setHasPhoto(url !== null);
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchMyIntake()
      .then((intake) => {
        const sanitizedAnswers = sanitizeAnswers({
          ...createDefaultAssessmentAnswers(),
          ...assessmentAnswersFromProfileSnapshot(account),
        } as AssessmentAnswers);
        setProfileAnswers(sanitizedAnswers);

        let resolvedForm: SaveIntakeRequest;
        if (intake.profile) {
          const p = intake.profile;
          resolvedForm = {
            fullName: account.fullName,
            phoneNumber: p.phoneNumber,
            address: p.address,
            dateOfBirth: p.dateOfBirth,
            summary: p.summary,
            experience: p.experience,
            education: p.education,
            technicalSkills: p.technicalSkills,
            drivingLicence: p.drivingLicence,
            certifications: p.certifications,
            hobbies: p.hobbies,
          };
          setIntakeStatus(p.status);
          setHasPhoto(p.hasPhoto);
        } else {
          resolvedForm = formFromPrefill(intake.prefill);
          if (account.fullName) resolvedForm.fullName = account.fullName;
        }
        setForm(resolvedForm);
        setCanGenerateSummary(intake.canGenerateSummary);
        setCannotGenerateSummaryReason(intake.cannotGenerateSummaryReason);
        // Snapshot the just-loaded values so the floating save button can
        // tell "edited" from "untouched" — see its render below.
        setInitialSnapshot(JSON.stringify({ profileAnswers: sanitizedAnswers, form: resolvedForm }));
        setInitialProfileAnswersJson(JSON.stringify(sanitizedAnswers));
        setInitialFormJson(JSON.stringify(resolvedForm));

        setLoadState({ status: 'loaded' });
        reloadPhoto();
      })
      .catch(() => setLoadState({ status: 'error' }));
    // account is loaded once by the parent page and passed down — this
    // effect only needs to run on mount, not every time the reference
    // identity happens to change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Only pre-fills the textarea — never saved to the backend by itself.
  // The user keeps full control: edit it, discard it by not saving, or
  // just hit the normal Save action once happy. SummaryGeneratedAt (the
  // rate-limit marker) is set server-side the moment generation succeeds,
  // regardless of whether the result is ever saved — see that field's own
  // comment on why.
  const handleGenerateSummary = async () => {
    setGeneratingSummary(true);
    setGenerateSummaryError(null);
    try {
      const result = await generateMyIntakeSummary();
      setForm((current) => (current ? { ...current, summary: result.summary } : current));
      setCanGenerateSummary(false);
      setCannotGenerateSummaryReason(
        "You've already generated a summary for your current profile — update your profile or CV details, or get a new document approved, then try again."
      );
    } catch (err) {
      setGenerateSummaryError(err instanceof Error ? err.message : 'Failed to generate — try again.');
    } finally {
      setGeneratingSummary(false);
    }
  };

  // Shared by both save actions below (added 2026-11-27) — a profile
  // change with no matching CV touch blocks the save outright rather than
  // just warning about it afterward. See the `saveStatus`/`submitStatus`
  // state declarations above for the full reasoning.
  const isMissingRequiredCvUpdate = () => {
    // Fields to move into (study §10) are a wish, not part of the
    // background the CV describes, so changing them alone never asks for
    // a CV update.
    const withoutTargets = (answers: AssessmentAnswers) =>
      JSON.stringify({ ...answers, targetOccupationFields: [] });
    const profileChangedThisSave =
      initialProfileAnswersJson === null ||
      withoutTargets(profileAnswers) !== withoutTargets(JSON.parse(initialProfileAnswersJson) as AssessmentAnswers);
    const cvContentChangedThisSave = JSON.stringify(form) !== initialFormJson;
    return profileChangedThisSave && !cvContentChangedThisSave;
  };
  const CV_UPDATE_REQUIRED_MESSAGE =
    "Your profile changed, but your CV hasn't — update at least one of summary, experience, education, skills, or hobbies below, then save.";

  // The one save action for the whole page — matching-profile fields and
  // the CV form together, triggered only from the floating button below.
  // /matches always computes fresh on every load (MatchingEndpoints.cs's
  // GET /matches re-runs MatchingService.Match() against the current
  // profile, no caching), so saving here is already enough to update
  // matches — no separate "recalculate" step exists to call.
  const handleSaveAll = async () => {
    if (!form) return;

    if (isMissingRequiredCvUpdate()) {
      setSaveStatus('blocked');
      setSaveDetail(CV_UPDATE_REQUIRED_MESSAGE);
      return;
    }

    setSaveStatus('saving');
    setSaveDetail(null);
    try {
      await updateMyProfile(buildProfileSnapshot(profileAnswers));
      const saved = await saveMyIntake(form);
      setIntakeStatus(saved.status);
      setInitialSnapshot(JSON.stringify({ profileAnswers, form }));
      setInitialProfileAnswersJson(JSON.stringify(profileAnswers));
      setInitialFormJson(JSON.stringify(form));
      setSaveStatus('success');
      setSaveDetail('Your matches are already up to date.');
      window.setTimeout(() => {
        setSaveStatus((current) => (current === 'success' ? 'idle' : current));
      }, 2500);
    } catch (err) {
      setSaveStatus('error');
      setSaveDetail(err instanceof Error ? err.message : 'Failed to save — try again.');
    }
  };

  const handleSubmit = async () => {
    if (!form) return;

    if (isMissingRequiredCvUpdate()) {
      setSubmitStatus('blocked');
      setSubmitMessage(CV_UPDATE_REQUIRED_MESSAGE);
      return;
    }

    setSubmitting(true);
    setSubmitStatus('idle');
    setSubmitMessage(null);
    try {
      await updateMyProfile(buildProfileSnapshot(profileAnswers));
      await saveMyIntake(form);
      const submitted = await submitMyIntake();
      setIntakeStatus(submitted.status);
      setInitialSnapshot(JSON.stringify({ profileAnswers, form }));
      setInitialProfileAnswersJson(JSON.stringify(profileAnswers));
      setInitialFormJson(JSON.stringify(form));
      setSubmitStatus('success');
      setSubmitMessage("Submitted — we'll be in touch once we've reviewed it.");
    } catch (err) {
      setSubmitStatus('error');
      setSubmitMessage(err instanceof Error ? err.message : 'Failed to submit — try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const verifiedAnswers: Partial<AssessmentAnswers> = assessmentAnswersFromProfileSnapshot({
    country: account.country,
    age: account.age,
    highestEducation: account.verifiedHighestEducation ?? account.highestEducation,
    occupationField: account.verifiedOccupationField ?? account.occupationField,
    workExperience: account.workExperience,
    desiredPath: account.desiredPath,
    germanLevel: account.verifiedGermanLevel ?? account.germanLevel,
    englishLevel: account.verifiedEnglishLevel ?? account.englishLevel,
    languageCertificate: account.languageCertificate,
    passportStatus: account.verifiedPassportStatus ?? account.passportStatus,
    germanyConnection: account.germanyConnection,
    financialSituation: account.financialSituation,
    startTimeline: account.startTimeline,
    regionFlexibility: account.regionFlexibility,
  } satisfies ProfileSnapshot);

  function verifiedFieldInfo(questionId: AssessmentQuestionId): VerifiedFieldInfo | null {
    // languageCertificate: only meaningful once the self-report actually
    // claims some certified proof — "Not yet" has nothing to confirm or
    // diverge from. VerifiedHasCertifiedLanguageProof is additive (an OR,
    // never an override, see its own backend comment), so matching already
    // benefits from either side being true — this badge is purely about
    // telling the user whether their claim is backed by an approved
    // document yet, not about which value "wins."
    if (questionId === 'languageCertificate') {
      const selfReportedValue = profileAnswers.languageCertificate;
      const claimsProof =
        typeof selfReportedValue === 'string' && selfReportedValue !== LanguageCertificateStatus.None;
      if (!claimsProof) return null;

      const diverges = !account.verifiedHasCertifiedLanguageProof;
      return {
        label: 'certified language proof',
        diverges,
        affectsMatching: true,
        canUpdateViaNewDocument: true,
        confirmedMessage: 'Confirmed by an approved language certificate document.',
        unconfirmedMessage:
          "You've marked this as certified, but no approved language certificate document confirms it yet — upload one (e.g. Goethe-Zertifikat, telc, IELTS, TOEFL) to confirm this.",
      };
    }

    if (!VERIFIABLE_QUESTION_IDS.includes(questionId)) return null;
    const isVerified =
      (questionId === 'highestEducation' && account.verifiedHighestEducation !== null) ||
      (questionId === 'occupationField' && account.verifiedOccupationField !== null) ||
      (questionId === 'germanLevel' && account.verifiedGermanLevel !== null) ||
      (questionId === 'englishLevel' && account.verifiedEnglishLevel !== null) ||
      (questionId === 'passportStatus' && account.verifiedPassportStatus !== null);
    if (!isVerified) return null;

    const def = ASSESSMENT_QUESTION_DEFINITIONS.find((d) => d.id === questionId);
    const verifiedValue = verifiedAnswers[questionId];
    if (!def || typeof verifiedValue !== 'string') return null;
    const label = def.options?.find((o) => o.value === verifiedValue)?.label;
    if (!label) return null;

    const currentValue = profileAnswers[questionId];
    const diverges = typeof currentValue === 'string' && currentValue !== verifiedValue;
    // MatchingService.cs prefers the verified value over self-report for
    // these four; passportStatus is verifiable but never read by matching.
    const affectsMatching = questionId !== 'passportStatus';
    // Everything except occupationField is a fact a new document can
    // legitimately update — see this interface's own comment above.
    const canUpdateViaNewDocument = questionId !== 'occupationField';
    return { label, diverges, affectsMatching, canUpdateViaNewDocument };
  }

  if (loadState.status === 'loading') {
    return (
      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <p className="text-sm text-slate-500">Loading your profile…</p>
      </section>
    );
  }

  if (loadState.status === 'error' || !form) {
    return (
      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <p className="text-sm text-slate-500">
          We couldn&apos;t load this right now. Please try again shortly.
        </p>
      </section>
    );
  }

  const computedAge = account.verifiedDateOfBirth ? computeAgeFromDob(account.verifiedDateOfBirth) : null;

  // Edited-since-load check (round 2026-11-01) — the floating button below
  // only renders once this is true, or a save is in flight / just
  // finished, instead of sitting on screen from the moment the page loads
  // with nothing to save yet.
  const currentSnapshot = JSON.stringify({ profileAnswers, form });
  const isDirty = initialSnapshot !== null && currentSnapshot !== initialSnapshot;
  const cvGroupVisible = cvGroupOpen || saveStatus === 'blocked';
  const showSaveButton = isDirty || saveStatus !== 'idle';

  const saveButtonClass =
    saveStatus === 'success'
      ? 'bg-emerald-500 shadow-emerald-900/30 hover:bg-emerald-600'
      : saveStatus === 'error'
        ? 'bg-red-600 shadow-red-900/30 hover:bg-red-700'
        : saveStatus === 'blocked'
          ? 'bg-amber-500 shadow-amber-900/30 hover:bg-amber-600'
          : 'bg-blue-600 shadow-blue-900/30 hover:bg-blue-700';

  const saveButtonLabel =
    saveStatus === 'saving'
      ? 'Saving…'
      : saveStatus === 'success'
        ? 'Saved successfully'
        : saveStatus === 'error'
          ? 'Failed to save'
          : saveStatus === 'blocked'
            ? "Can't save yet"
            : 'Save changes';

  const saveDetailClass =
    saveStatus === 'blocked'
      ? 'text-amber-700'
      : saveStatus === 'error'
        ? 'text-red-600'
        : saveStatus === 'success'
          ? 'text-emerald-700'
          : 'text-slate-500';

  return (
    <div className="space-y-4">
      {/* Found live 2026-11-01: the "where do I save" complaint repeated
          across sections (Your profile, then Contact details) once each
          only had its own one-off Save button — the founder's explicit
          ask was one button for every update on the page, not several —
          so this is the only save action anywhere on the page besides the
          distinct "Save & submit CV for review" action at the bottom.
          Redesigned 2026-11-27 (founder's own call, replacing the earlier
          small floating pill at bottom-5 left-5 plus a separate DaisyUI
          toast for the staleness reminder) into one full-width bar fixed
          to the bottom of the screen, carrying both the button AND its own
          status message inline (no more hover-only tooltip for the error
          detail, and no more separate toast now that the CV-update check
          is enforced before saving instead of warned about after — see
          handleSaveAll/handleSubmit above). Hidden until something's
          actually been edited, then blue while there's something to save,
          green on a successful save (fading back to hidden after a couple
          seconds), red on a real failure, amber when blocked pending a CV
          update. `z-30` — one notch below SiteNav's FloatingContactButton
          (`z-40`, bottom-5 inset-e-5) and the sticky nav itself (`z-50`), so
          the FAB always floats visually above this bar rather than fighting
          it for stacking order; the bar's own content reserves extra right
          padding (`pe-20`/`sm:pe-24`) so the Save button itself never sits
          directly under the FAB's own footprint — verified live, not
          guessed (see CLAUDE.md). */}
      {showSaveButton && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] backdrop-blur-sm">
          <div className="mx-auto flex w-full max-w-2xl flex-col items-stretch gap-2 px-4 py-3 pe-20 sm:flex-row sm:items-center sm:gap-4 sm:px-6 sm:pe-24">
            {saveDetail && <p className={`text-xs font-medium ${saveDetailClass}`}>{saveDetail}</p>}
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saveStatus === 'saving' || submitting}
              className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-lg transition disabled:cursor-not-allowed disabled:opacity-70 sm:ms-auto ${saveButtonClass}`}
            >
              {saveButtonLabel}
            </button>
          </div>
        </div>
      )}

      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Matching profile</h2>
            <p className="mt-1 text-xs text-slate-500">
              Used to find your matches. Editable here regardless of anything a document has
              already confirmed.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            CV status: {STATUS_LABELS[intakeStatus]}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(
            ASSESSMENT_QUESTION_DEFINITIONS as ReadonlyArray<AssessmentQuestionDefinition<AssessmentQuestionId>>
          ).map((definition) => {
            // A verified DOB is a confirmed fact, not a self-report — once
            // one exists, Age becomes a plain computed number instead of
            // the editable range select, and isn't itself editable (fixing
            // it means fixing the underlying DOB, not this derived value).
            if (definition.id === 'age' && computedAge !== null) {
              return (
                <div key="age">
                  <label className={labelClass}>Age</label>
                  <p className="mt-1 text-sm text-slate-900">
                    {computedAge}
                    <span className={verifiedTagClass}>✓ Verified</span>
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Calculated from your verified date of birth.
                  </p>
                </div>
              );
            }
            return (
              <div
                key={definition.id}
                className={definition.searchable || definition.multiSelect ? 'sm:col-span-2' : undefined}
              >
                <ProfileField
                  definition={definition}
                  value={profileAnswers[definition.id]}
                  onChange={(value) => setProfileAnswers({ ...profileAnswers, [definition.id]: value })}
                  verifiedInfo={verifiedFieldInfo(definition.id)}
                  excludeValues={
                    definition.id === 'targetOccupationFields' && typeof profileAnswers.occupationField === 'string'
                      ? [profileAnswers.occupationField]
                      : undefined
                  }
                  referenceNote={
                    definition.id === 'country' && account.verifiedNationality
                      ? `Passport confirms nationality: ${account.verifiedNationality}.`
                      : null
                  }
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* G8 / App-Review C1 (2026-12-10): everything below is for the CV,
          not for matching — grouped behind one toggle (closed by default)
          so the page opens on the matching profile. Opens by itself when a
          save is blocked on a CV update, since that's where the fix is. */}
      <div className="rounded-3xl border border-slate-200 bg-slate-50/60">
        <button
          type="button"
          onClick={() => setCvGroupOpen((open) => !open)}
          aria-expanded={cvGroupVisible}
          data-testid="cv-details-toggle"
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-start"
        >
          <div>
            <h2 className="text-sm font-semibold text-slate-900">CV details</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Contact details, photo, summary, experience, education and skills: used for your CV, not
              for matching. CV status: {STATUS_LABELS[intakeStatus]}.
            </p>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${cvGroupVisible ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
        {cvGroupVisible && (
          <div className="space-y-4 px-3 pb-3 sm:px-4 sm:pb-4">
            <section className="rounded-3xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">Contact details</h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  value={form.fullName ?? ''}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Full name (as in your passport)"
                  aria-label="Full name"
                  autoComplete="name"
                  className={`sm:col-span-2 ${inputClass}`}
                />
                <input
                  value={form.phoneNumber ?? ''}
                  onChange={(e) => setForm({ ...form, phoneNumber: e.target.value || null })}
                  placeholder="Phone number"
                  className={inputClass}
                />
                <input
                  value={form.address ?? ''}
                  onChange={(e) => setForm({ ...form, address: e.target.value || null })}
                  placeholder="Address / city"
                  className={inputClass}
                />
                <div className="sm:col-span-2">
                  <input
                    value={form.dateOfBirth ?? ''}
                    onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value || null })}
                    placeholder="Date of birth (optional — customary, not required)"
                    className={inputClass}
                  />
                  {account.verifiedDateOfBirth && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      Confirmed from a document — used for your exact age above.
                    </p>
                  )}
                </div>
              </div>
            </section>

            <PhotoSection
              photoUrl={photoUrl}
              hasPhoto={hasPhoto}
              onUploaded={reloadPhoto}
              onRemoved={() => {
                setHasPhoto(false);
                setPhotoUrl(null);
              }}
            />

            <section className="rounded-3xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Summary</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    A few lines about yourself — optional, write your own or have AI draft one from your
                    verified profile.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!canGenerateSummary || generatingSummary}
                  title={!canGenerateSummary ? (cannotGenerateSummaryReason ?? undefined) : undefined}
                  onClick={handleGenerateSummary}
                  className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400 disabled:hover:bg-slate-50"
                >
                  {generatingSummary ? 'Generating…' : 'AI summary'}
                </button>
              </div>
              <textarea
                aria-label="Summary"
                value={form.summary ?? ''}
                onChange={(e) => setForm({ ...form, summary: e.target.value || null })}
                rows={3}
                className={`mt-3 ${inputClass}`}
              />
              {generateSummaryError ? (
                <p className="mt-1.5 text-[11px] text-red-600">{generateSummaryError}</p>
              ) : (
                !canGenerateSummary &&
                cannotGenerateSummaryReason && (
                  <p className="mt-1.5 text-[11px] text-slate-500">{cannotGenerateSummaryReason}</p>
                )
              )}
            </section>

            {/* These four collapse by default now (found live 2026-11-09) — with
              the profile fields, CV form, documents, and messages all on one
              page since round 16, the fully-expanded version of this page ran
              to roughly 5000px. Each still shows a count/status teaser in its
              collapsed header so there's a reason to open it without guessing. */}
            <CollapsibleSection
              title="Experience"
              description={
                form.experience.length === 0
                  ? 'Nothing added yet'
                  : `${form.experience.length} ${form.experience.length === 1 ? 'entry' : 'entries'} added`
              }
              defaultOpen={false}
            >
              <RepeatableSectionHeader
                description="Internships, part-time jobs, volunteer work, or school projects count — not just formal employment."
                addLabel="+ Add experience"
                onAdd={() => setForm({ ...form, experience: [...form.experience, emptyExperience()] })}
              />
              <div className="mt-4 space-y-3">
                {form.experience.length === 0 && (
                  <p className="text-sm text-slate-500">Nothing added yet.</p>
                )}
                {form.experience.map((entry, index) => (
                  <ExperienceCard
                    key={index}
                    entry={entry}
                    onChange={(updated) => {
                      const experience = [...form.experience];
                      experience[index] = updated;
                      setForm({ ...form, experience });
                    }}
                    onRemove={() =>
                      setForm({ ...form, experience: form.experience.filter((_, i) => i !== index) })
                    }
                  />
                ))}
              </div>
            </CollapsibleSection>

            <CollapsibleSection
              title="Education"
              description={
                form.education.length === 0
                  ? 'Nothing added yet'
                  : `${form.education.length} ${form.education.length === 1 ? 'entry' : 'entries'} added`
              }
              defaultOpen={false}
            >
              <RepeatableSectionHeader
                description="School, vocational training, and university — newest first is fine, we'll order it correctly."
                addLabel="+ Add education"
                onAdd={() => setForm({ ...form, education: [...form.education, emptyEducation()] })}
              />
              <div className="mt-4 space-y-3">
                {form.education.length === 0 && (
                  <p className="text-sm text-slate-500">Nothing added yet.</p>
                )}
                {form.education.map((entry, index) => (
                  <EducationCard
                    key={index}
                    entry={entry}
                    onChange={(updated) => {
                      const education = [...form.education];
                      education[index] = updated;
                      setForm({ ...form, education });
                    }}
                    onRemove={() =>
                      setForm({ ...form, education: form.education.filter((_, i) => i !== index) })
                    }
                  />
                ))}
              </div>
            </CollapsibleSection>

            <CollapsibleSection
              title="Skills & certifications"
              description={
                form.technicalSkills || form.certifications || form.drivingLicence
                  ? 'Some details added'
                  : 'Nothing added yet'
              }
              defaultOpen={false}
            >
              <div className="space-y-3">
                <div>
                  <label className={labelClass}>Technical / software skills</label>
                  <input
                    value={form.technicalSkills ?? ''}
                    onChange={(e) => setForm({ ...form, technicalSkills: e.target.value || null })}
                    placeholder="e.g. MS Office, AutoCAD, basic first aid"
                    className={`mt-1 ${inputClass}`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Certifications (beyond language certificates)</label>
                  <input
                    value={form.certifications ?? ''}
                    onChange={(e) => setForm({ ...form, certifications: e.target.value || null })}
                    placeholder="e.g. First aid certificate, forklift license"
                    className={`mt-1 ${inputClass}`}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.drivingLicence}
                    onChange={(e) => setForm({ ...form, drivingLicence: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-500 focus:ring-emerald-400"
                  />
                  I have a driving licence
                </label>
              </div>
            </CollapsibleSection>

            <CollapsibleSection
              title="Hobbies & interests"
              description={form.hobbies ? 'Added' : 'Optional — nothing added yet'}
              defaultOpen={false}
            >
              <p className="text-xs text-slate-500">
                Entirely optional — only include something if it&apos;s genuinely relevant.
              </p>
              <textarea
                aria-label="Hobbies and interests"
                value={form.hobbies ?? ''}
                onChange={(e) => setForm({ ...form, hobbies: e.target.value || null })}
                rows={2}
                className={`mt-3 ${inputClass}`}
              />
            </CollapsibleSection>
          </div>
        )}
      </div>

      <CvDownload hasUnsavedChanges={isDirty} />

      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        {account.effectiveTier === 'Tier2' || account.effectiveTier === 'Tier3' ? (
          <>
            {/* Clarifying line added 2026-11-09 (tier-journey study) — this
              button's label only names the CV, but handleSubmit also saves
              "Your profile" above in the same action. That's correct and
              intentional (the floating Save button already does the same
              combined save, just without submitting) — the gap was purely
              that a user reading just the button label had no way to know
              their matching-profile answers were part of it too. */}
            <p className="text-xs text-slate-500">
              Submits your CV content below for a human review. Your profile answers above are
              saved in the same action, but aren&apos;t part of what gets reviewed here — they&apos;re
              what your matches are based on.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={saveStatus === 'saving' || submitting}
                className="rounded-full bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? 'Submitting…' : 'Save & submit CV for review'}
              </button>
              {submitMessage && (
                <p
                  className={`text-xs font-medium ${
                    submitStatus === 'blocked'
                      ? 'text-amber-700'
                      : submitStatus === 'error'
                        ? 'text-red-600'
                        : 'text-slate-500'
                  }`}
                >
                  {submitMessage}
                </p>
              )}
            </div>
          </>
        ) : (
          // Gated to Tier2+ 2026-11-29 (founder's own call) — server-side
          // gated too (IntakeEndpoints.cs's /submit), this is just the UI
          // half, same "hide the action, don't show it disabled" pattern
          // CvRequestAction (matches/page.tsx) already uses for its own
          // Tier2+ action. An unbounded free-tier human-CV-review queue
          // doesn't scale, and Silver/Tier2's own pricing already lists
          // "CV & cover letter per application" as a paid deliverable —
          // this was quietly giving that away for free to anyone signed in.
          <>
            <p className="text-xs text-slate-500">
              A real human review of your CV content (summary, experience, education, skills,
              hobbies) is part of Tier 2 — upgrade to have our team actually read through it and
              help you get it ready.
            </p>
            <Link
              href="/plans/tier-2"
              className="mt-3 inline-flex items-center justify-center rounded-full bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
            >
              Upgrade to Tier 2
            </Link>
          </>
        )}
      </section>
    </div>
  );
}

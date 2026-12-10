// Seeds the LOCAL test database with the 10 personas from
// docs/engineering/Testing.md §1 and approved "[test] Seed:" listings in
// their fields (testing track Stage 4, MVP plan §1.5 item 7).
//
// Run it through `scripts/test-backend.sh seed`, which starts a backend on
// the test database with the stand-ins on (no email, Azure, Stripe or paid
// AI call) and passes SEED_BACKEND_URL, SEED_ADMIN_KEY, SEED_WEBHOOK_SECRET.
// Everything goes through the real API, so the real rules run (verified
// fields from approved documents, the fraud flag, the free trial).
//
// Safe to repeat: existing personas and seed listings are deleted first.
// Addresses are <slug>@example.com; nobody can receive mail there.
import { createHmac, randomUUID } from 'node:crypto';

const BASE = process.env.SEED_BACKEND_URL;
const ADMIN_KEY = process.env.SEED_ADMIN_KEY;
const WEBHOOK_SECRET = process.env.SEED_WEBHOOK_SECRET;
if (!BASE || !ADMIN_KEY || !WEBHOOK_SECRET) {
  console.error('Run this through scripts/test-backend.sh seed.');
  process.exit(1);
}

const SEED_TITLE = '[test] Seed:';

// ---- the personas -------------------------------------------------------

const PERSONAS = [
  {
    slug: 'ahmed-nursing', name: 'Ahmed Mostafa Hassan', field: 'nursing', city: 'Cairo', path: 'University',
    education: 'Bachelors', german: 'B1', english: 'Advanced', certificate: 'CertifiedGerman', experience: 'TwoToFiveYears',
    funds: 'Between5000And12000', timeline: 'SixToTwelveMonths', region: 'OpenToAnyRegion', connection: ['FriendsInGermany'],
    tier: 'Tier2', gold: 'Requested',
    documents: [
      { name: 'Passport', type: 'Passport', review: 'Approved' },
      { name: 'Nursing degree', type: 'EducationCertificate', educationLevel: 'Bachelors', field: 'nursing', review: 'Approved' },
    ],
    job: { title: 'Staff Nurse', employer: 'Kasr Al Ainy Hospital', bullets: ['Cared for 12 patients per shift on a surgical ward', 'Trained two new nurses'] },
    school: { institution: 'Cairo University', qualification: 'BSc Nursing', fieldOfStudy: 'Nursing' },
    skills: 'Patient care, wound care, IV therapy', certifications: 'Goethe-Zertifikat B1',
  },
  {
    slug: 'mariam-software', name: 'Mariam Youssef Ibrahim', field: 'software-development', city: 'Alexandria', path: 'University',
    education: 'Bachelors', german: 'A2', english: 'Fluent', certificate: 'CertifiedEnglish', experience: 'LessThanTwoYears',
    funds: 'MoreThan12000', timeline: 'SixToTwelveMonths', region: 'MajorCitiesOnly', connection: ['None'],
    tier: 'Tier1',
    documents: [{ name: 'Passport', type: 'Passport', review: 'Approved' }],
    job: { title: 'Junior Developer', employer: 'Alex Soft', bullets: ['Built REST APIs in C#', 'Wrote unit tests for the billing module'] },
    school: { institution: 'Alexandria University', qualification: 'BSc Computer Science', fieldOfStudy: 'Computer Science' },
    skills: 'C#, TypeScript, SQL', certifications: 'IELTS 7.5',
  },
  {
    slug: 'omar-mechanical', name: 'Omar Khaled El-Sayed', field: 'mechanical-engineering', city: 'Giza', path: 'University',
    education: 'Bachelors', german: 'None', english: 'Intermediate', certificate: 'None', experience: 'None',
    funds: 'LessThan5000', timeline: 'StillExploring', region: 'NotSureYet', connection: ['None'],
    tier: 'Free', // in the free trial
    documents: [],
    job: null,
    school: { institution: 'Cairo University', qualification: 'BSc Mechanical Engineering', fieldOfStudy: 'Mechanical Engineering' },
    skills: 'AutoCAD, SolidWorks', certifications: null,
  },
  {
    slug: 'nour-finance', name: 'Nour Ahmed Fathy', field: 'accounting-finance', city: 'Mansoura', path: 'University',
    education: 'Bachelors', german: 'B2', english: 'Advanced', certificate: 'CertifiedBoth', experience: 'TwoToFiveYears',
    funds: 'Between5000And12000', timeline: 'AsSoonAsPossible', region: 'OpenToAnyRegion', connection: ['VisitedBefore'],
    tier: 'Tier2',
    documents: [
      { name: 'Passport', type: 'Passport', review: null }, // waits for review
      { name: 'Commerce degree', type: 'EducationCertificate', educationLevel: 'Bachelors', field: 'accounting-finance', review: 'Approved' },
    ],
    job: { title: 'Accountant', employer: 'Delta Trading', bullets: ['Prepared monthly closings', 'Reconciled 40 supplier accounts'] },
    school: { institution: 'Mansoura University', qualification: 'BCom Accounting', fieldOfStudy: 'Accounting' },
    skills: 'Excel, SAP FI, IFRS', certifications: 'telc Deutsch B2',
  },
  {
    slug: 'youssef-hotel', name: 'Youssef Tarek Aboul-Fotouh', field: 'hotel-management', city: 'Hurghada', path: 'Ausbildung',
    education: 'TechnicalDiploma', german: 'B1', english: 'Advanced', certificate: 'CertifiedGerman', experience: 'MoreThanFiveYears',
    funds: 'LessThan5000', timeline: 'AsSoonAsPossible', region: 'OpenToAnyRegion', connection: ['PriorApplicationOrContact'],
    tier: 'Tier1',
    documents: [
      { name: 'Passport', type: 'Passport', review: 'Approved' },
      { name: 'German certificate', type: 'LanguageCertificate', language: 'German B1', review: 'Approved' },
    ],
    job: { title: 'Front Office Agent', employer: 'Red Sea Resort', bullets: ['Checked in up to 80 guests a day', 'Handled German-speaking guests'] },
    school: { institution: 'Hurghada Hotel School', qualification: 'Diploma in Hospitality', fieldOfStudy: 'Hospitality' },
    skills: 'Opera PMS, guest service', certifications: 'Goethe-Zertifikat B1',
  },
  {
    slug: 'salma-electrical', name: 'Salma Reda Abdallah', field: 'electrical-engineering', city: 'Cairo', path: 'University',
    education: 'Bachelors', german: 'B2', english: 'Fluent', certificate: 'CertifiedBoth', experience: 'TwoToFiveYears',
    funds: 'MoreThan12000', timeline: 'SixToTwelveMonths', region: 'OpenToAnyRegion', connection: ['FamilyInGermany'],
    tier: 'Tier2', gold: 'ConsultationScheduled',
    documents: [
      { name: 'Passport', type: 'Passport', review: 'Approved' },
      { name: 'Engineering degree', type: 'EducationCertificate', educationLevel: 'Bachelors', field: 'electrical-engineering', review: 'Approved' },
    ],
    job: { title: 'Electrical Engineer', employer: 'Cairo Power Systems', bullets: ['Designed low-voltage panels', 'Led site inspections'] },
    school: { institution: 'Ain Shams University', qualification: 'BSc Electrical Engineering', fieldOfStudy: 'Electrical Engineering' },
    skills: 'EPLAN, PLC, MATLAB', certifications: 'TestDaF 4x4',
  },
  {
    slug: 'karim-civil', name: 'Karim Adel Mansour', field: 'civil-engineering', city: 'Tanta', path: 'University',
    education: 'Bachelors', german: 'A1', english: 'Intermediate', certificate: 'None', experience: 'LessThanTwoYears',
    funds: 'Unsure', timeline: 'MoreThanAYear', region: 'NotSureYet', connection: ['None'],
    tier: 'Free', trialEnded: true,
    documents: [{ name: 'Passport', type: 'Passport', concern: 'Passport expired', review: 'Denied', note: 'The passport has expired.' }],
    job: { title: 'Site Engineer', employer: 'Tanta Construction', bullets: ['Supervised concrete works'] },
    school: { institution: 'Tanta University', qualification: 'BSc Civil Engineering', fieldOfStudy: 'Civil Engineering' },
    skills: 'AutoCAD Civil 3D', certifications: null,
  },
  {
    slug: 'hana-cybersecurity', name: 'Hana Sherif Zaki', field: 'data-cybersecurity', city: 'Alexandria', path: 'University',
    education: 'Bachelors', german: 'A2', english: 'Fluent', certificate: 'CertifiedEnglish', experience: 'LessThanTwoYears',
    funds: 'Between5000And12000', timeline: 'SixToTwelveMonths', region: 'MajorCitiesOnly', connection: ['None'],
    tier: 'Tier1',
    documents: [{ name: 'Passport', type: 'Passport', concern: 'Photo and data page do not match', review: 'FlaggedRed', note: 'Flagged in seed data.' }],
    job: { title: 'SOC Analyst', employer: 'SecureNet Egypt', bullets: ['Triaged security alerts'] },
    school: { institution: 'Alexandria University', qualification: 'BSc Information Security', fieldOfStudy: 'Information Security' },
    skills: 'SIEM, Python, networking', certifications: 'TOEFL iBT 100',
  },
  {
    slug: 'mohamed-electrician', name: 'Mohamed Ehab Gaber', field: 'electrician', city: 'Zagazig', path: 'Ausbildung',
    education: 'TechnicalDiploma', german: 'B1', english: 'Beginner', certificate: 'CertifiedGerman', experience: 'TwoToFiveYears',
    funds: 'LessThan5000', timeline: 'AsSoonAsPossible', region: 'OpenToAnyRegion', connection: ['AttendedGermanSchoolOrInstitute'],
    tier: 'Tier2',
    documents: [{ name: 'Passport', type: 'Passport', review: 'Approved' }],
    job: { title: 'Electrician', employer: 'Zagazig Electric', bullets: ['Wired residential buildings', 'Installed distribution boards'] },
    school: { institution: 'Zagazig Technical School', qualification: 'Technical Diploma in Electricity', fieldOfStudy: 'Electrical installation' },
    skills: 'Installation, fault finding', certifications: 'ÖSD B1',
  },
  {
    slug: 'dina-culinary', name: 'Dina Walid Fahmy', field: 'culinary-arts', city: 'Luxor', path: 'Ausbildung',
    education: 'HighSchool', german: 'A2', english: 'Intermediate', certificate: 'None', experience: 'TwoToFiveYears',
    funds: 'LessThan5000', timeline: 'AsSoonAsPossible', region: 'OpenToAnyRegion', connection: ['None'],
    tier: 'Tier2', gold: 'ConsultationScheduled',
    documents: [{ name: 'Passport', type: 'Passport', review: 'Approved' }],
    job: { title: 'Line Cook', employer: 'Nile View Hotel', bullets: ['Prepared 200 covers per evening', 'Ran the pastry station'] },
    school: { institution: 'Luxor Secondary School', qualification: 'Secondary school certificate', fieldOfStudy: null },
    skills: 'Pastry, HACCP', certifications: null,
  },
];

// ---- HTTP ---------------------------------------------------------------

async function call(path, { method = 'GET', body, token, admin, headers = {} } = {}) {
  const h = { ...headers };
  if (body !== undefined && !(body instanceof FormData)) h['Content-Type'] = 'application/json';
  if (admin) h['X-Admin-Key'] = ADMIN_KEY;
  if (token) h['X-Session-Token'] = token;
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: h,
    body: body === undefined ? undefined : body instanceof FormData || typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${method} ${path}: HTTP ${response.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

const asAdmin = (path, options = {}) => call(path, { ...options, admin: true });

async function signIn(email, profile) {
  await call('/auth/request-link', { method: 'POST', body: { email, profile } });
  const links = await asAdmin('/admin/dev-magic-links');
  const { code } = links.find((l) => l.email === email);
  const { sessionToken } = await call('/auth/verify', { method: 'POST', body: { email, code } });
  const me = await call('/auth/me', { token: sessionToken });
  return { id: me.id, token: sessionToken };
}

async function pay(userId, tier) {
  const sessionId = `cs_test_seed_${randomUUID().replaceAll('-', '')}`;
  await asAdmin('/dev/fake-stripe/sessions', {
    method: 'POST',
    body: {
      id: sessionId, payment_status: 'paid', amount_total: { Tier1: 500, Tier2: 2000 }[tier], currency: 'eur',
      client_reference_id: userId, metadata: { novira_tier: tier, novira_kind: 'access' },
    },
  });
  const body = JSON.stringify({ id: `evt_seed_${randomUUID()}`, type: 'checkout.session.completed', data: { object: { id: sessionId, payment_status: 'paid' } } });
  const t = Math.floor(Date.now() / 1000);
  const v1 = createHmac('sha256', WEBHOOK_SECRET).update(`${t}.${body}`).digest('hex');
  await call('/stripe/webhook', { method: 'POST', body, headers: { 'Content-Type': 'application/json', 'Stripe-Signature': `t=${t},v1=${v1}` } });
}

// A tiny PDF whose text tells the stand-in document check what it is
// (FakeDocumentVerifier's NOVIRA-TEST-* lines). Marked synthetic, like the
// fixtures in Testing.md §2.
function syntheticPdf(doc) {
  const lines = ['%PDF-1.4', '% SYNTHETIC TEST DOCUMENT - not a real document', `NOVIRA-TEST-TYPE: ${doc.type}`];
  if (doc.educationLevel) lines.push(`NOVIRA-TEST-EDUCATION: ${doc.educationLevel}`);
  if (doc.field) lines.push(`NOVIRA-TEST-FIELD: ${doc.field}`);
  if (doc.language) lines.push(`NOVIRA-TEST-LANGUAGE: ${doc.language}`);
  if (doc.concern) lines.push(`NOVIRA-TEST-CONCERN: ${doc.concern}`);
  return new Blob([lines.join('\n') + '\n%%EOF\n'], { type: 'application/pdf' });
}

// ---- seeding --------------------------------------------------------------

async function removeOldSeed() {
  const personaIds = [];
  for (const p of PERSONAS) personaIds.push((await signIn(`${p.slug}@example.com`, null)).id);
  const listings = (await asAdmin('/admin/opportunities')).filter((o) => o.title.startsWith(SEED_TITLE));
  const result = await asAdmin('/dev/test-data/cleanup', {
    method: 'POST',
    body: { userIds: personaIds, opportunityIds: listings.map((o) => o.id) },
  });
  if (result.usersLeft || result.listingsLeft) throw new Error('Old seed data could not be removed.');
  return listings.length;
}

async function seedListings() {
  let count = 0;
  for (const field of new Set(PERSONAS.map((p) => p.field))) {
    const path = PERSONAS.find((p) => p.field === field).path;
    for (const city of ['Berlin', 'Munich']) {
      const created = await asAdmin('/admin/opportunities', {
        method: 'POST',
        body: {
          title: `${SEED_TITLE} ${path === 'University' ? 'Study programme' : 'Ausbildung'} in ${field} (${city})`,
          provider: `[test] Seed ${path === 'University' ? 'Hochschule' : 'GmbH'} ${city}`,
          path, location: city,
          description: '[test] Seed listing for manual testing on the local test database.',
          occupationField: field, requiresCertifiedLanguageProof: false,
          tuitionFeeEur: path === 'University' ? 0 : null,
          monthlyCompensationEur: path === 'Ausbildung' ? 1100 : null,
        },
      });
      await asAdmin(`/admin/opportunities/${created.id}`, { method: 'PATCH', body: { status: 'Approved' } });
      count++;
    }
  }
  return count;
}

async function seedPersona(p) {
  const email = `${p.slug}@example.com`;
  const profile = {
    country: 'egypt', age: '25-30', highestEducation: p.education, occupationField: p.field, workExperience: p.experience,
    desiredPath: p.path, germanLevel: p.german, englishLevel: p.english, languageCertificate: p.certificate,
    passportStatus: 'Yes', germanyConnection: p.connection, financialSituation: p.funds, startTimeline: p.timeline,
    regionFlexibility: p.region,
  };
  const { id, token } = await signIn(email, profile);

  await call('/intake', {
    method: 'PUT', token,
    body: {
      fullName: p.name, phoneNumber: '+20 100 000 0000', address: `${p.city}, Egypt`, dateOfBirth: '1998-05-01',
      summary: `[test] ${p.name.split(' ')[0]} is a seed persona for manual testing.`,
      experience: p.job ? [{ ...p.job, location: p.city, startDate: '2022-01', endDate: null }] : [],
      education: [{ ...p.school, city: p.city, startDate: '2016-09', endDate: '2020-06', grade: null }],
      technicalSkills: p.skills, drivingLicence: false, certifications: p.certifications, hobbies: null,
    },
  });

  for (const doc of p.documents) {
    const form = new FormData();
    form.append('name', doc.name);
    form.append('file', syntheticPdf(doc), `${doc.name.toLowerCase().replaceAll(' ', '-')}.pdf`);
    const uploaded = await call('/documents', { method: 'POST', token, body: form });
    if (doc.review) {
      await asAdmin(`/admin/users/${id}/documents/${uploaded.id}`, { method: 'PATCH', body: { status: doc.review, note: doc.note ?? null } });
    }
  }

  if (p.tier !== 'Free') await pay(id, p.tier);
  if (p.trialEnded) await asAdmin(`/dev/test-data/end-trial/${id}`, { method: 'POST' });

  if (p.gold) {
    const goldCase = await call('/tier3/request', { method: 'POST', token });
    if (p.gold !== 'Requested') {
      await asAdmin(`/admin/tier3-cases/${goldCase.id}`, { method: 'PATCH', body: { status: p.gold, adminNotes: '[test] Seed case.', targetOpportunityId: null } });
    }
  }

  const me = await call('/auth/me', { token });
  return { email, plan: me.effectiveTier, trial: me.effectiveTier !== 'Free' ? '' : me.trialEndsAt && new Date(me.trialEndsAt) > new Date() ? 'in trial' : 'trial ended', gold: p.gold ?? '', documents: p.documents.map((d) => `${d.type}:${d.review ?? 'PendingReview'}`).join(', ') };
}

const removed = await removeOldSeed();
const listings = await seedListings();
const rows = [];
for (const p of PERSONAS) rows.push(await seedPersona(p));

console.log(`Removed the previous seed (10 personas, ${removed} listings); created ${listings} approved "${SEED_TITLE}" listings.`);
console.table(rows);
console.log('Sign in as a persona on a backend started with scripts/test-backend.sh: the code is on /admin/dev-links.');

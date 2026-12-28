// Work & credentials — the "can I actually practise my profession there?" layer.
//
// HONESTY RULE (same bar as the rest of the tool): we invent no numbers and no
// legal advice. Occupation-level demand, wages and credential-recognition rules
// are NOT in one clean free API and differ by country AND profession AND (often)
// region. So this file does three honest things instead of pretending to a
// database it can't have:
//
//   1. Per-country RECOGNITION PORTALS — the official body + the generic process,
//      each linking to the government's own page. Verifiable, not invented.
//   2. Per-profession REGULATION PATTERN — is this generally a licensed
//      profession, and the universal step shape (assess → license → exam →
//      language). True almost everywhere for regulated roles.
//   3. A handful of deeply-researched EXEMPLAR pathways (nurse → Canada, engineer
//      → US/CA/AU, doctor → DE/RU) shown as concrete, cited examples.
//
// Everything is labelled "guidance — verify at the official source", and every
// country routes to its real recognition portal. The live "where are the jobs"
// numbers come from the World Bank sector-employment indicators (see work-panel).
//
// Sources (all official / primary):
//   Canada ECA:        https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/education-assessed.html
//   Canada nurses:     https://www.nnas.ca/  · provincial colleges
//   US engineers:      https://ncees.org/   US nurses: https://www.ncsbn.org/ (NCLEX)
//   Australia eng.:    https://www.engineersaustralia.org.au/  nurses: https://www.nmbi/… (AHPRA/NMBA)
//   EU:                https://ec.europa.eu/growth/tools-databases/regprof/
//   Germany:           https://www.anerkennung-in-deutschland.de/
//   Russia:            https://obrnadzor.gov.ru/  (Rosobrnadzor / Glavexpertcentre)
//   China:             work-permit + tiered talent system (provincial portals)

export interface Profession {
  id: string;
  label: string;
  /** Is this generally a government-regulated / licensed profession? */
  regulated: boolean;
  /** One-line plain summary of what practising it abroad usually takes. */
  note: string;
}

// A deliberately compact, high-coverage set: the professions people most often
// move for, and the ones where licensing actually bites. "Unregulated / varies"
// covers the large tail where you can usually just work once you have a visa.
export const PROFESSIONS: Profession[] = [
  { id: "nurse", label: "Nurse", regulated: true, note: "Almost always licensed: credential assessment, a registration exam, and language proof." },
  { id: "doctor", label: "Doctor / Physician", regulated: true, note: "Heavily regulated everywhere: credential recognition, licensing exams, and often supervised practice." },
  { id: "engineer", label: "Engineer", regulated: true, note: "Title and sign-off are protected; many jobs can be done under a licensed engineer's supervision first." },
  { id: "teacher", label: "Teacher (school)", regulated: true, note: "State/provincial certification, usually with a local teaching qualification or bridging." },
  { id: "pharmacist", label: "Pharmacist", regulated: true, note: "Licensed: credential evaluation plus a national board exam." },
  { id: "accountant", label: "Accountant", regulated: true, note: "You can often work in finance freely; the protected part is the local CPA/CA designation for audit/sign-off." },
  { id: "lawyer", label: "Lawyer", regulated: true, note: "Among the least portable: local law degree conversion/bar exam; a foreign qualification rarely transfers." },
  { id: "dentist", label: "Dentist", regulated: true, note: "Licensed: credential assessment plus clinical board exams, often with a bridging program." },
  { id: "architect", label: "Architect", regulated: true, note: "Title is protected: credential recognition plus local registration/exams." },
  { id: "it", label: "Software / IT", regulated: false, note: "Usually unregulated — you can work once you have the right to. No license needed; the visa is the gate." },
  { id: "trades", label: "Skilled trades (electrician, plumber…)", regulated: true, note: "Often licensed locally: a trade qualification assessment and sometimes a practical exam." },
  { id: "other", label: "Something else", regulated: false, note: "Most roles aren't licensed — check your specific title against the destination's regulated-professions list." },
];

export function findProfession(id: string): Profession | undefined {
  return PROFESSIONS.find((p) => p.id === id);
}

// ---- Per-country recognition portals ---------------------------------------

export interface RecognitionPortal {
  /** The official body / system that recognises foreign qualifications. */
  authority: string;
  /** The generic process, in plain words. */
  process: string;
  /** The real, official URL to start at. */
  url: string;
  /** Short label for the link. */
  urlLabel: string;
}

// Keyed by ISO-2 country code. Not every country in the picker has a bespoke
// entry — `genericPortal()` covers the rest with an honest, cited fallback.
export const RECOGNITION_PORTALS: Record<string, RecognitionPortal> = {
  CA: {
    authority: "IRCC-designated ECA bodies (WES, ICAS, IQAS, ICES, CES) + provincial regulators",
    process:
      "Get an Educational Credential Assessment, then license with the provincial regulator for your profession (licensing is provincial, not national). Doctors, pharmacists and architects use a designated professional body instead of a general ECA.",
    url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/education-assessed.html",
    urlLabel: "canada.ca — credential assessment",
  },
  US: {
    authority: "State licensing boards + profession bodies (e.g. NCEES for engineers, NCSBN/NCLEX for nurses)",
    process:
      "There is no national license. A profession body evaluates your foreign degree, then the state board where you'll work decides on exams and experience. A home-country license or chartered status does not transfer automatically.",
    url: "https://www.usa.gov/licenses-and-permits",
    urlLabel: "usa.gov — licenses & permits",
  },
  GB: {
    authority: "UK ENIC + the regulator for your profession",
    process:
      "UK ENIC compares your qualification to a UK level; then the profession's regulator (e.g. NMC for nurses, GMC for doctors, Engineering Council for engineers) handles registration.",
    url: "https://www.enic.org.uk/",
    urlLabel: "UK ENIC",
  },
  AU: {
    authority: "Profession assessing authorities (e.g. Engineers Australia; AHPRA/NMBA for health)",
    process:
      "Your qualification is assessed by the body for your occupation — Washington/Sydney Accord degrees get a faster pathway; others submit a competency report (e.g. a CDR for engineers). Health professions register through AHPRA.",
    url: "https://www.engineersaustralia.org.au/resources/migration-skills-assessment",
    urlLabel: "Engineers Australia / AHPRA",
  },
  NZ: {
    authority: "NZQA + the profession's registration board",
    process:
      "NZQA issues a qualification recognition, then the relevant board (e.g. Nursing Council, Engineering NZ) registers you to practise.",
    url: "https://www.nzqa.govt.nz/qualifications-standards/international-qualifications/",
    urlLabel: "NZQA — international qualifications",
  },
  DE: {
    authority: "Anerkennung in Deutschland (Recognition Act / BIBB) + Länder authorities",
    process:
      "Use the official Recognition Finder to reach the right authority. Doctors need the 'Approbation' licence; using the title 'engineer' needs recognition. A 'recognition partnership' can let you start work before the process finishes.",
    url: "https://www.anerkennung-in-deutschland.de/html/en/index.php",
    urlLabel: "anerkennung-in-deutschland.de",
  },
  RU: {
    authority: "Rosobrnadzor / Glavexpertcentre (nostrification) — plus Roszdravnadzor for doctors",
    process:
      "Foreign diplomas are 'nostrified' (recognised as equivalent) by Rosobrnadzor; some countries have mutual-recognition agreements that simplify it. Doctors face a second health-authority stage.",
    url: "https://obrnadzor.gov.ru/",
    urlLabel: "Rosobrnadzor",
  },
  CN: {
    authority: "Foreigner's Work Permit + tiered talent system (provincial portals)",
    process:
      "Recognition is embedded in the work-permit application rather than a standalone portal: regulated jobs need a letter of approval from the industry authority or a professional qualification certificate. Some cities (e.g. Shanghai) publish recognised-qualification lists.",
    url: "https://www.chinadaily.com.cn/china/foreignersinchina/",
    urlLabel: "Working in China — gov portals",
  },
  IN: {
    authority: "Profession councils (e.g. NMC for doctors, Bar Council, COA for architects)",
    process:
      "Each profession has a statutory council that registers practitioners; foreign-qualified applicants typically sit a screening/qualifying exam and register with the council.",
    url: "https://www.nmc.org.in/",
    urlLabel: "Profession councils (India)",
  },
};

// The 27 EU members + EEA share one database — route them there if not bespoke.
const EU_EEA = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "GR", "HU", "IE",
  "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
  "IS", "LI", "NO",
]);

/** The recognition portal for any country — bespoke where we have it, else honest fallback. */
export function portalFor(code: string): RecognitionPortal {
  const bespoke = RECOGNITION_PORTALS[code];
  if (bespoke) return bespoke;

  if (EU_EEA.has(code)) {
    return {
      authority: "EU Regulated Professions Database (REGPROF) + national competent authority",
      process:
        "For 7 sectoral professions (doctor, nurse, midwife, dentist, pharmacist, vet, architect) the EU recognises qualifications automatically under Directive 2005/36/EC. Everything else goes through the general system via the national authority listed in REGPROF.",
      url: "https://ec.europa.eu/growth/tools-databases/regprof/",
      urlLabel: "EU REGPROF database",
    };
  }

  return {
    authority: "The destination's national qualification-recognition authority",
    process:
      "Most countries route foreign qualifications through a national recognition body (often under the education ministry) plus the regulator for your specific profession. Search the official government site for your country and occupation.",
    url: "https://www.whed.net/home.php",
    urlLabel: "WHED — world recognition directory",
  };
}

// ---- Universal step pattern for a regulated profession ----------------------

export interface RecognitionStep {
  key: string;
  title: string;
  body: string;
}

/** The honest, near-universal shape of getting a regulated profession recognised. */
export function recognitionSteps(professionLabel: string, destName: string): RecognitionStep[] {
  return [
    {
      key: "assess",
      title: "Credential assessment",
      body: `An official body compares your ${professionLabel.toLowerCase()} qualification to ${destName}'s standard and reports the equivalence.`,
    },
    {
      key: "license",
      title: "License / registration",
      body: `You register with the regulator that controls who may practise as a ${professionLabel.toLowerCase()} — often regional (state/province), not national.`,
    },
    {
      key: "exam",
      title: "Qualifying exam(s)",
      body: `Most regulated roles require a local board or qualifying exam, and sometimes a bridging program to cover gaps.`,
    },
    {
      key: "language",
      title: "Language proof",
      body: `Proof you can work safely in the local language, to the regulator's standard — usually a recognised test score.`,
    },
  ];
}

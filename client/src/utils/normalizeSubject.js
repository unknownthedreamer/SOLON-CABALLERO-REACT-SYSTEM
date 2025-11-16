// Normalize various shapes of subject objects returned by different endpoints
export default function normalizeSubject(s = {}) {
  // Base canonical mapping from common backend aliases
  const result = {
    id: s.id ?? s.subject_id ?? s.subjectId ?? null,
    name: s.name ?? s.subject_name ?? s.subjectName ?? s.title ?? "",
    code: s.code ?? s.subject_code ?? s.subjectCode ?? s.code_value ?? "",
    credits: s.credits ?? s.credit ?? s.units ?? s.unit ?? "",
    description: s.description ?? s.desc ?? s.details ?? ""
  };

  // Coerce types: ids -> number, credits -> number when possible
  if (result.id != null) {
    const n = Number(result.id);
    result.id = Number.isNaN(n) ? result.id : n;
  }

  if (typeof result.credits === 'string' && result.credits.trim() !== '') {
    const n = Number(result.credits);
    result.credits = Number.isNaN(n) ? result.credits.trim() : n;
  }

  // Heuristic recovery: sometimes backend returns strangely-shaped objects
  // If name is empty but another string-like field (not purely numeric) exists, pick it.
  if ((!result.name || result.name === "") && typeof s === 'object') {
    const candidates = Object.keys(s)
      .map(k => ({ k, v: s[k] }))
      .filter(({ v }) => typeof v === 'string' && v.trim().length > 0)
      .map(({ k, v }) => ({ k, v: v.trim() }));

    // Prefer keys that look like names (contain letters and spaces, not just digits or codes)
    const nameCandidate = candidates.find(c => /[a-zA-Z]/.test(c.v) && c.v.length >= 2 && !/^\d+$/.test(c.v));
    if (nameCandidate) {
      result.name = nameCandidate.v;
    }
  }

  // If credits looks like a long numeric code, and code is numeric or empty, try to correct
  if ((result.credits === undefined || result.credits === "" || typeof result.credits === 'number') && result.code && typeof result.code === 'string') {
    // nothing
  }

  // Final sanitization: ensure strings are trimmed
  if (typeof result.name === 'string') result.name = result.name.trim();
  if (typeof result.code === 'string') result.code = result.code.trim();
  if (typeof result.description === 'string') result.description = result.description.trim();

  return result;
}

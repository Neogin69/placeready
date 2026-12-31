import { motion } from 'framer-motion';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useGsapPage } from '../lib/useGsapMotion';
import {
  createCompany,
  deleteCompany,
  importCompaniesBatch,
  seedSampleCompanies,
  updateCompany,
} from '../lib/firestoreService';
import type { Company, CompanyInput } from '../lib/types';
import {
  CSV_EXPECTED_HEADERS,
  parseCompaniesCsv,
  validateCompanyInput,
  type CsvPreviewRow,
} from '../lib/validation';
import { CardSkeleton } from './Skeletons';

interface AdminViewProps {
  companies: Company[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM = {
  name: '',
  role: '',
  packageLpa: '8',
  minTenth: '60',
  minTwelfth: '60',
  minCgpa: '7.0',
  maxBacklogs: '0',
  allowedBranches: 'CSE;IT;ECE',
  minProgramming: '2',
  minCommunication: '2',
  minAptitude: '2',
  internshipRequired: false,
  hiringHistory: '2025:10;2026:12',
  source: '',
  lastVerifiedDate: new Date().toISOString().slice(0, 10),
  isSample: false,
};

export function AdminView({ companies, loading, onRefresh }: AdminViewProps) {
  const rootRef = useRef<HTMLElement>(null);
  useGsapPage(rootRef, []);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const [csvText, setCsvText] = useState('');
  const [csvHeaderErrors, setCsvHeaderErrors] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<CsvPreviewRow[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormErrors({});
  };

  const startEdit = (c: Company) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      role: c.role,
      packageLpa: String(c.packageLpa),
      minTenth: String(c.minTenth),
      minTwelfth: String(c.minTwelfth),
      minCgpa: String(c.minCgpa),
      maxBacklogs: String(c.maxBacklogs),
      allowedBranches: c.allowedBranches.join(';'),
      minProgramming: String(c.minProgramming),
      minCommunication: String(c.minCommunication),
      minAptitude: String(c.minAptitude),
      internshipRequired: c.internshipRequired,
      hiringHistory: c.hiringHistory.map((h) => `${h.year}:${h.hired}`).join(';'),
      source: c.source,
      lastVerifiedDate: c.lastVerifiedDate,
      isSample: c.isSample,
    });
    setFormErrors({});
    setStatusMessage('');
    setErrorMessage('');
  };

  const handleSaveCompany = async (e: FormEvent) => {
    e.preventDefault();
    setFormErrors({});
    setStatusMessage('');
    setErrorMessage('');

    const validated = validateCompanyInput({ ...form });
    if (!validated.ok || !validated.data) {
      setFormErrors(validated.errors);
      return;
    }

    setBusy(true);
    try {
      if (editingId) {
        await updateCompany(editingId, validated.data);
        setStatusMessage(`Updated ${validated.data.name}.`);
      } else {
        await createCompany(validated.data);
        setStatusMessage(`Added ${validated.data.name}.`);
      }
      resetForm();
      await onRefresh();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save company.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setErrorMessage('');
    setStatusMessage('');
    setBusy(true);
    try {
      await deleteCompany(id);
      setConfirmDeleteId(null);
      setStatusMessage('Company deleted.');
      await onRefresh();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not delete company.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedSamples = async () => {
    setErrorMessage('');
    setStatusMessage('');
    setBusy(true);
    try {
      const count = await seedSampleCompanies();
      setStatusMessage(`Seeded ${count} fictional sample companies.`);
      await onRefresh();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not seed sample companies.');
    } finally {
      setBusy(false);
    }
  };

  const handlePreviewCsv = (text: string) => {
    setCsvText(text);
    if (!text.trim()) {
      setCsvHeaderErrors([]);
      setCsvRows([]);
      return;
    }
    const parsed = parseCompaniesCsv(text);
    setCsvHeaderErrors(parsed.headerErrors);
    setCsvRows(parsed.rows);
  };

  const handleCsvFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      handlePreviewCsv(String(reader.result ?? ''));
    };
    reader.readAsText(file);
  };

  const validCsvCompanies: CompanyInput[] = csvRows
    .filter((r) => r.errors.length === 0 && r.company)
    .map((r) => r.company!);

  const handleImportCsv = async () => {
    if (csvHeaderErrors.length > 0 || validCsvCompanies.length === 0) return;
    setErrorMessage('');
    setStatusMessage('');
    setBusy(true);
    try {
      const imported = await importCompaniesBatch(validCsvCompanies);
      setStatusMessage(`Imported ${imported} valid companies.`);
      setCsvText('');
      setCsvRows([]);
      setCsvHeaderErrors([]);
      await onRefresh();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'CSV import failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main ref={rootRef} className="max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-12 pb-28 md:pb-16 space-y-6">
      <div data-gsap="hero" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] text-slate-900 dark:text-slate-100">
            Admin
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Manage verified company cutoffs or import via CSV.
          </p>
        </div>
        <motion.button
          type="button"
          data-gsap-hover="btn"
          disabled={busy}
          whileTap={{ scale: 0.97 }}
          onClick={() => void handleSeedSamples()}
          className="pr-btn-secondary min-h-[44px] px-5 rounded-full text-sm font-medium disabled:opacity-60 cursor-pointer"
        >
          Seed 8 sample companies
        </motion.button>
      </div>

      {statusMessage && (
        <p role="status" className="text-sm font-medium text-[#059669] dark:text-[#34D399]">
          {statusMessage}
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="text-sm font-medium text-[#D70015] dark:text-[#FF6961]">
          {errorMessage}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add / Edit Company Form */}
        <section className="lg:col-span-5 glass-card rounded-[24px] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[18px] font-semibold text-slate-900 dark:text-slate-100">
              {editingId ? 'Edit company' : 'Add company'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] min-h-[36px] cursor-pointer"
              >
                Cancel edit
              </button>
            )}
          </div>

          <form onSubmit={handleSaveCompany} noValidate className="space-y-3.5 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="c-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Company name
                </label>
                <input
                  id="c-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/50"
                />
                {formErrors.name && <p className="text-xs text-[#D70015] dark:text-[#FF6961] mt-1">{formErrors.name}</p>}
              </div>
              <div>
                <label htmlFor="c-role" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Role
                </label>
                <input
                  id="c-role"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/50"
                />
                {formErrors.role && <p className="text-xs text-[#D70015] dark:text-[#FF6961] mt-1">{formErrors.role}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="c-pkg" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  LPA
                </label>
                <input
                  id="c-pkg"
                  type="number"
                  step="0.5"
                  value={form.packageLpa}
                  onChange={(e) => setForm({ ...form, packageLpa: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/50"
                />
              </div>
              <div>
                <label htmlFor="c-10" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Min 10th
                </label>
                <input
                  id="c-10"
                  type="number"
                  value={form.minTenth}
                  onChange={(e) => setForm({ ...form, minTenth: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/50"
                />
              </div>
              <div>
                <label htmlFor="c-12" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Min 12th
                </label>
                <input
                  id="c-12"
                  type="number"
                  value={form.minTwelfth}
                  onChange={(e) => setForm({ ...form, minTwelfth: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/50"
                />
              </div>
              <div>
                <label htmlFor="c-cgpa" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Min CGPA
                </label>
                <input
                  id="c-cgpa"
                  type="number"
                  step="0.1"
                  value={form.minCgpa}
                  onChange={(e) => setForm({ ...form, minCgpa: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/50"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="c-bl" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Max BL
                </label>
                <input
                  id="c-bl"
                  type="number"
                  value={form.maxBacklogs}
                  onChange={(e) => setForm({ ...form, maxBacklogs: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/50"
                />
              </div>
              <div>
                <label htmlFor="c-prog" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Prog (1-4)
                </label>
                <input
                  id="c-prog"
                  type="number"
                  min={1}
                  max={4}
                  value={form.minProgramming}
                  onChange={(e) => setForm({ ...form, minProgramming: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/50"
                />
              </div>
              <div>
                <label htmlFor="c-comm" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Comm (1-4)
                </label>
                <input
                  id="c-comm"
                  type="number"
                  min={1}
                  max={4}
                  value={form.minCommunication}
                  onChange={(e) => setForm({ ...form, minCommunication: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/50"
                />
              </div>
              <div>
                <label htmlFor="c-apt" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Apt (1-4)
                </label>
                <input
                  id="c-apt"
                  type="number"
                  min={1}
                  max={4}
                  value={form.minAptitude}
                  onChange={(e) => setForm({ ...form, minAptitude: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/50"
                />
              </div>
            </div>

            <div>
              <label htmlFor="c-branches" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Allowed branches (semicolon separated, or ALL)
              </label>
              <input
                id="c-branches"
                value={form.allowedBranches}
                onChange={(e) => setForm({ ...form, allowedBranches: e.target.value })}
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/50"
              />
              {formErrors.allowedBranches && (
                <p className="text-xs text-[#D70015] dark:text-[#FF6961] mt-1">{formErrors.allowedBranches}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="c-history" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Hiring history (e.g. 2025:10;2026:12)
                </label>
                <input
                  id="c-history"
                  value={form.hiringHistory}
                  onChange={(e) => setForm({ ...form, hiringHistory: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/50"
                />
                {formErrors.hiringHistory && (
                  <p className="text-xs text-[#D70015] dark:text-[#FF6961] mt-1">{formErrors.hiringHistory}</p>
                )}
              </div>
              <div>
                <label htmlFor="c-date" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Last verified (YYYY-MM-DD)
                </label>
                <input
                  id="c-date"
                  value={form.lastVerifiedDate}
                  onChange={(e) => setForm({ ...form, lastVerifiedDate: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/50"
                />
                {formErrors.lastVerifiedDate && (
                  <p className="text-xs text-[#D70015] dark:text-[#FF6961] mt-1">{formErrors.lastVerifiedDate}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="c-source" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Source
              </label>
              <input
                id="c-source"
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                placeholder="Placement cell notice, official portal"
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/50"
              />
              {formErrors.source && <p className="text-xs text-[#D70015] dark:text-[#FF6961] mt-1">{formErrors.source}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer min-h-[40px]">
                <input
                  type="checkbox"
                  checked={form.internshipRequired}
                  onChange={(e) => setForm({ ...form, internshipRequired: e.target.checked })}
                  className="w-4 h-4 accent-[#2563EB]"
                />
                Internship required
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer min-h-[40px]">
                <input
                  type="checkbox"
                  checked={form.isSample}
                  onChange={(e) => setForm({ ...form, isSample: e.target.checked })}
                  className="w-4 h-4 accent-[#2563EB]"
                />
                Mark as sample
              </label>
            </div>

            <motion.button
              type="submit"
              disabled={busy}
              whileTap={{ scale: 0.98 }}
              className="pr-btn-primary w-full min-h-[46px] rounded-full disabled:opacity-60 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingId ? 'Save changes' : 'Add company'}</span>
            </motion.button>
          </form>
        </section>

        {/* Right column: CSV Import + Companies List */}
        <div className="lg:col-span-7 space-y-6">
          {/* CSV Import */}
          <section className="glass-card rounded-[24px] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <h2 className="text-[18px] font-semibold text-slate-900 dark:text-slate-100">
                CSV import
              </h2>
              <label className="min-h-[40px] px-4 rounded-full border border-slate-300/80 dark:border-white/[0.16] bg-white/60 dark:bg-white/[0.04] text-xs font-medium text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer hover:bg-white/90 dark:hover:bg-white/[0.09] transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload CSV</span>
                <input type="file" accept=".csv,text/csv" onChange={handleCsvFile} className="hidden" />
              </label>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-3 break-words">
              Headers: {CSV_EXPECTED_HEADERS.join(', ')}
            </p>
            <textarea
              aria-label="CSV content"
              value={csvText}
              onChange={(e) => handlePreviewCsv(e.target.value)}
              rows={4}
              placeholder="Paste CSV rows here or upload a file to preview and validate…"
              className="w-full p-3 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/[0.08] text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/50"
            />

            {csvHeaderErrors.length > 0 && (
              <div className="mt-3 text-xs text-[#D70015] dark:text-[#FF6961] space-y-1">
                {csvHeaderErrors.map((e) => (
                  <p key={e}>{e}</p>
                ))}
              </div>
            )}

            {csvRows.length > 0 && (
              <div className="mt-4 space-y-3">
                <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  Preview: <span className="font-semibold text-[#059669] dark:text-[#34D399]">{validCsvCompanies.length} valid</span> ·{' '}
                  {csvRows.length - validCsvCompanies.length} with errors
                </div>
                <div className="max-h-56 overflow-y-auto overflow-x-auto border border-slate-200/80 dark:border-white/[0.08] rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900/[0.04] dark:bg-white/[0.06] text-slate-600 dark:text-slate-400">
                      <tr>
                        <th className="py-2 px-3">Row</th>
                        <th className="py-2 px-3">Company</th>
                        <th className="py-2 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.07]">
                      {csvRows.map((row) => (
                        <tr key={row.rowNumber}>
                          <td className="py-2 px-3 tabular-nums text-slate-600 dark:text-slate-400">{row.rowNumber}</td>
                          <td className="py-2 px-3 text-slate-900 dark:text-slate-100">
                            {row.raw.name || '—'}
                          </td>
                          <td className="py-2 px-3">
                            {row.errors.length === 0 ? (
                              <span className="text-[#059669] dark:text-[#34D399] font-medium">Valid</span>
                            ) : (
                              <span className="text-[#D70015] dark:text-[#FF6961]">
                                {row.errors.join(' ')}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  type="button"
                  disabled={busy || csvHeaderErrors.length > 0 || validCsvCompanies.length === 0}
                  onClick={() => void handleImportCsv()}
                  className="min-h-[44px] px-5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Import {validCsvCompanies.length} valid row{validCsvCompanies.length === 1 ? '' : 's'}
                </button>
              </div>
            )}
          </section>

          {/* Existing Companies */}
          {loading ? (
            <CardSkeleton rows={4} />
          ) : (
            <section className="glass-card rounded-[24px] p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[18px] font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  Companies ({companies.length})
                </h2>
              </div>
              {companies.length === 0 ? (
                <p className="text-sm text-slate-600 dark:text-slate-400 py-6 text-center">
                  No companies stored yet. Add one or seed the 8 sample companies above.
                </p>
              ) : (
                <div className="divide-y divide-slate-200/70 dark:divide-white/[0.08]">
                  {companies.map((c) => (
                    <div key={c.id} className="py-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {c.name}
                          </span>
                          {c.isSample && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#D97706]/15 text-[#B45309] dark:text-[#FBBF24]">
                              Sample
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums mt-0.5">
                          {c.role} · {c.packageLpa} LPA · CGPA {c.minCgpa} · Verified {c.lastVerifiedDate}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label={`Edit ${c.name}`}
                          onClick={() => startEdit(c)}
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-slate-500 hover:text-[#2563EB] dark:hover:text-[#60A5FA] hover:bg-[#2563EB]/10 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {confirmDeleteId === c.id ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDelete(c.id)}
                            className="min-h-[36px] px-3 rounded-full bg-[#D70015] text-white text-xs font-medium cursor-pointer"
                          >
                            Delete
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Delete ${c.name}`}
                            onClick={() => setConfirmDeleteId(c.id)}
                            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-slate-500 hover:text-[#D70015] hover:bg-[#D70015]/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </main>
  );
}

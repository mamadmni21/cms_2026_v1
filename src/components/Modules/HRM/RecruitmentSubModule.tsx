import { useState } from 'react';
import { Briefcase, CheckSquare, Plus, Square, UserPlus } from 'lucide-react';
import {
  CandidateRecord,
  CandidateStage,
  JobPosting,
  OnboardingTask,
} from '../../../modules/hrm/domain/types';

interface RecruitmentSubModuleProps {
  jobs: JobPosting[];
  candidates: CandidateRecord[];
  onboardingTasks: OnboardingTask[];
  onSaveCandidate: (cand: CandidateRecord) => void;
  onToggleOnboarding: (taskId: string) => void;
}

const STAGES: CandidateStage[] = ['Applied', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected'];

export function RecruitmentSubModule({
  jobs,
  candidates,
  onboardingTasks,
  onSaveCandidate,
  onToggleOnboarding,
}: RecruitmentSubModuleProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [jobId, setJobId] = useState(jobs[0]?.id ?? '');

  const handleAddCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    const job = jobs.find((j) => j.id === jobId) ?? jobs[0];
    if (!fullName.trim() || !job) return;
    onSaveCandidate({
      id: `CND-${Date.now().toString(36).toUpperCase()}`,
      jobId: job.id,
      jobTitle: job.title,
      fullName: fullName.trim(),
      email: email.trim() || 'kandidat@example.com',
      stage: 'Applied',
      score: 75,
      updatedAt: new Date().toISOString(),
    });
    setFullName('');
    setEmail('');
  };

  return (
    <div className="space-y-4">
      {/* Open Positions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {jobs.map((job) => (
          <div
            key={job.id}
            className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs space-y-1.5"
          >
            <div className="flex items-center justify-between">
              <Briefcase className="w-4 h-4 text-indigo-600" />
              <span
                className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${
                  job.status === 'Open'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-stone-100 text-stone-600 border-stone-200'
                }`}
              >
                {job.status}
              </span>
            </div>
            <h4 className="text-xs font-semibold text-stone-900">{job.title}</h4>
            <p className="text-[11px] text-stone-500">
              {job.department} · {job.location} · {job.headcount} posisi
            </p>
          </div>
        ))}
      </div>

      {/* Add Candidate */}
      <form
        onSubmit={handleAddCandidate}
        className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs flex flex-wrap items-end gap-2.5 text-xs"
      >
        <label className="flex-1 min-w-[160px] space-y-1">
          <span className="font-medium text-stone-700">Nama Kandidat</span>
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Dian Kurniawan"
            className="w-full h-9 px-3 border border-stone-200 rounded-lg"
          />
        </label>
        <label className="flex-1 min-w-[160px] space-y-1">
          <span className="font-medium text-stone-700">Email</span>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="dian@candidate.example"
            className="w-full h-9 px-3 border border-stone-200 rounded-lg"
          />
        </label>
        <label className="min-w-[180px] space-y-1">
          <span className="font-medium text-stone-700">Lowongan</span>
          <select
            value={jobId}
            onChange={(e) => setJobId(e.target.value)}
            className="w-full h-9 px-2.5 border border-stone-200 rounded-lg bg-white"
          >
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah Kandidat
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Candidate Pipeline */}
        <div className="lg:col-span-7 bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-x-auto">
          <div className="px-4 py-3 border-b border-stone-100 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs font-semibold text-stone-900">
              Pipeline Kandidat ({candidates.length})
            </h3>
          </div>
          <table className="w-full text-xs text-left">
            <thead className="bg-stone-50 text-stone-600 border-b border-stone-200/80">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Kandidat</th>
                <th className="py-2.5 px-4 font-semibold">Posisi</th>
                <th className="py-2.5 px-4 font-semibold">Skor</th>
                <th className="py-2.5 px-4 font-semibold">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {candidates.map((c) => (
                <tr key={c.id} className="hover:bg-stone-50/70">
                  <td className="py-2.5 px-4">
                    <p className="font-semibold text-stone-900">{c.fullName}</p>
                    <p className="text-[10px] text-stone-500">{c.email}</p>
                  </td>
                  <td className="py-2.5 px-4 text-stone-600">{c.jobTitle}</td>
                  <td className="py-2.5 px-4 font-mono font-semibold text-stone-800">{c.score}</td>
                  <td className="py-2.5 px-4">
                    <select
                      value={c.stage}
                      onChange={(e) =>
                        onSaveCandidate({
                          ...c,
                          stage: e.target.value as CandidateStage,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      aria-label={`Stage ${c.fullName}`}
                      className="text-[11px] font-semibold px-2 py-1 rounded border border-indigo-200 bg-indigo-50 text-indigo-800 cursor-pointer"
                    >
                      {STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Onboarding Document Checklist */}
        <div className="lg:col-span-5 bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs space-y-2.5">
          <h3 className="text-xs font-semibold text-stone-900">Checklist Onboarding Dokumen</h3>
          {onboardingTasks.map((task) => (
            <button
              key={task.id}
              type="button"
              onClick={() => onToggleOnboarding(task.id)}
              className="w-full text-left p-3 rounded-xl border border-stone-200 hover:bg-stone-50 flex items-start gap-2.5 cursor-pointer transition-colors"
            >
              {task.completed ? (
                <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p
                  className={`text-xs font-semibold ${
                    task.completed ? 'line-through text-stone-400' : 'text-stone-900'
                  }`}
                >
                  {task.documentName}
                </p>
                <p className="text-[11px] text-stone-500">
                  {task.candidateName} · Target {task.dueDate}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

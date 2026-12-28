import { BookOpen, GraduationCap } from 'lucide-react';
import { LearningCourse } from '../../../modules/hrm/domain/types';

interface LearningSubModuleProps {
  courses: LearningCourse[];
  onAdvanceCourse: (courseId: string, delta: number) => void;
}

export function LearningSubModule({ courses, onAdvanceCourse }: LearningSubModuleProps) {
  return (
    <div className="space-y-4">
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3">
        <span className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
          <GraduationCap className="w-5 h-5" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-stone-900">
            Learning &amp; Skill Graph Catalog
          </h3>
          <p className="text-xs text-stone-500">
            Pantau pelatihan wajib K3/5S, progres modul, dan area skill gap prioritas.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {courses.map((course) => {
          const isGap = course.completionPct < 65;
          return (
            <article
              key={course.id}
              className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-stone-100 text-stone-700">
                      {course.category}
                    </span>
                    {course.mandatory && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                        Wajib
                      </span>
                    )}
                    {isGap && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                        Skill Gap
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-semibold text-stone-900 inline-flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-sky-600 shrink-0" />
                    {course.title}
                  </h4>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Skill: <strong>{course.skillTag}</strong> · {course.durationHours} jam ·{' '}
                    {course.enrolledCount} peserta
                  </p>
                </div>
                <span className="font-mono text-sm font-bold text-stone-900">
                  {course.completionPct}%
                </span>
              </div>

              <div className="h-2 w-full bg-stone-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    course.completionPct >= 85
                      ? 'bg-emerald-500'
                      : course.completionPct >= 65
                      ? 'bg-sky-500'
                      : 'bg-amber-500'
                  }`}
                  style={{ width: `${course.completionPct}%` }}
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={course.completionPct >= 100}
                  onClick={() => onAdvanceCourse(course.id, 10)}
                  className="h-7 px-3 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
                >
                  +10% Progres
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

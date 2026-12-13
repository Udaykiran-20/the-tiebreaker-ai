import React from 'react';

export const AnalysisSkeleton: React.FC = () => {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Generating decision analysis">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 space-y-3">
          <div className="h-3.5 w-44 bg-slate-200 rounded" />
          <div className="h-7 w-2/3 bg-slate-200 rounded" />
          <div className="h-4 w-full max-w-xl bg-slate-100 rounded" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-slate-50/50">
          <div className="lg:col-span-7 p-6 space-y-2.5">
            <div className="h-3.5 w-40 bg-blue-100 rounded" />
            <div className="h-5 w-3/4 bg-slate-200 rounded" />
            <div className="h-4 w-full bg-slate-100 rounded" />
            <div className="h-4 w-5/6 bg-slate-100 rounded" />
          </div>
          <div className="lg:col-span-5 p-6 space-y-4">
            <div className="space-y-2">
              <div className="h-3 w-28 bg-slate-200 rounded" />
              <div className="h-4 w-full bg-slate-100 rounded" />
            </div>
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <div className="h-3 w-36 bg-slate-200 rounded" />
              <div className="h-4 w-4/5 bg-slate-100 rounded" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[0, 1].map((col) => (
          <div key={col} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="h-6 w-48 bg-slate-200 rounded" />
            <div className="h-1.5 w-full bg-slate-100 rounded-full" />
            <div className="space-y-3 pt-2">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="py-2 border-t border-slate-100 space-y-1.5">
                  <div className="h-4 w-2/3 bg-slate-200 rounded" />
                  <div className="h-3 w-full bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

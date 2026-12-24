import React from "react";

export const AssessmentsSkeleton = () => (
  <div className="p-5 md:px-6 md:py-5 space-y-4.5 animate-pulse max-w-[1600px] mx-auto w-full">
    {/* Clean Portal Header Card Skeleton */}
    <div className="rounded-[14px] bg-white border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-[3px] bg-blue-600/40" />
      <div className="flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-[11px] bg-blue-50 animate-shimmer shrink-0" />
        <div className="space-y-2">
          <div className="h-5 bg-slate-200 animate-shimmer rounded-md w-60" />
          <div className="h-3.5 bg-slate-100 animate-shimmer rounded-md w-80 max-w-full" />
        </div>
      </div>
      <div className="flex items-center gap-2.5">
        <div className="h-9 bg-slate-100 animate-shimmer rounded-lg w-48" />
        <div className="h-9 w-9 bg-slate-100 animate-shimmer rounded-lg" />
        <div className="h-9 bg-blue-100 animate-shimmer rounded-lg w-44" />
      </div>
    </div>

    {/* Overview Bar + Date Filter Skeleton */}
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="space-y-1.5">
        <div className="h-3.5 bg-slate-200 animate-shimmer rounded w-20" />
        <div className="h-3 bg-slate-100 animate-shimmer rounded w-64" />
      </div>
      <div className="space-y-1.5">
        <div className="h-3 bg-slate-100 animate-shimmer rounded w-32" />
        <div className="h-9.5 bg-white border border-slate-200 animate-shimmer rounded-[10px] w-[270px]" />
      </div>
    </div>

    {/* KPI Cards Skeleton */}
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {[...Array(4)].map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4 shadow-sm"
        >
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <div className="h-3.5 bg-slate-200/60 animate-shimmer rounded w-28" />
              <div className="h-7 bg-slate-200/70 animate-shimmer rounded-lg w-14" />
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100 animate-shimmer shrink-0" />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <div className="h-5 bg-slate-100 animate-shimmer rounded-full w-20" />
            <div className="h-3.5 bg-slate-100 animate-shimmer rounded w-24" />
          </div>
        </div>
      ))}
    </div>

    {/* Tabs + Content Card Skeleton */}
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Tabs Header */}
      <div className="px-5 pt-4 pb-3 border-b border-gray-100 flex items-center gap-3 overflow-x-auto">
        <div className="h-9 bg-slate-200/70 animate-shimmer rounded-lg w-36 shrink-0" />
        <div className="h-9 bg-slate-100 animate-shimmer rounded-lg w-40 shrink-0" />
        <div className="h-9 bg-slate-100 animate-shimmer rounded-lg w-32 shrink-0" />
      </div>

      {/* Toolbar Filters */}
      <div className="p-5 flex flex-wrap items-end justify-between gap-4 border-b border-gray-50">
        <div className="flex flex-wrap gap-3">
          <div className="h-9 bg-slate-100 animate-shimmer rounded-lg w-60" />
          <div className="h-9 bg-slate-100 animate-shimmer rounded-lg w-44" />
          <div className="h-9 bg-slate-100 animate-shimmer rounded-lg w-44" />
        </div>
        <div className="h-9 bg-slate-200/70 animate-shimmer rounded-lg w-40" />
      </div>

      {/* Table Skeleton */}
      <div className="p-5">
        <div className="border border-gray-100 rounded-xl overflow-hidden">
          <div className="grid grid-cols-7 gap-4 px-4 py-3 bg-slate-50 border-b border-gray-100">
            {[...Array(7)].map((_, cIdx) => (
              <div
                key={cIdx}
                className="h-3.5 bg-slate-200/60 animate-shimmer rounded"
                style={{ width: cIdx === 0 ? "80%" : "65%" }}
              />
            ))}
          </div>
          {[...Array(6)].map((_, rIdx) => (
            <div
              key={rIdx}
              className="grid grid-cols-7 gap-4 px-4 py-4 border-b border-gray-50 last:border-b-0 items-center"
            >
              {[...Array(7)].map((__, cIdx) => (
                <div
                  key={cIdx}
                  className="h-4 bg-slate-100 animate-shimmer rounded"
                  style={{
                    width: cIdx === 0 ? "88%" : cIdx === 6 ? "60%" : "74%",
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

export default AssessmentsSkeleton;

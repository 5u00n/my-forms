import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { ClipboardList, CalendarDays, Calendar, UserCheck, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const StatsCards = ({ stats = {}, dedupeStats = { unique: 0, duplicates: 0 }, dedupeMode = "all", setDedupeMode }) => {
  const hasDuplicates = (dedupeStats?.duplicates || 0) > 0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {/* Total Responses */}
      <Card
        onClick={() => setDedupeMode && setDedupeMode("all")}
        className={`!shadow-none border transition-all cursor-pointer overflow-hidden ${
          dedupeMode === "all"
            ? "border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/30 dark:bg-indigo-950/20"
            : "border-gray-200/80 dark:border-gray-700/80 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-gray-50/50"
        }`}
      >
        <CardContent className="p-3 flex items-center gap-3">
          <div className="rounded-lg bg-indigo-100 dark:bg-indigo-900/40 p-2 shrink-0">
            <ClipboardList className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total Responses</p>
            <p className="text-lg font-bold text-gray-900 dark:text-gray-100 leading-none mt-0.5">{stats.total || 0}</p>
          </div>
        </CardContent>
      </Card>

      {/* Unique Submissions (Deduplicated) */}
      <Card
        onClick={() => setDedupeMode && setDedupeMode(dedupeMode === "unique" ? "all" : "unique")}
        className={`!shadow-none border transition-all cursor-pointer overflow-hidden ${
          dedupeMode === "unique"
            ? "border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/30 dark:bg-emerald-950/20"
            : "border-gray-200/80 dark:border-gray-700/80 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-gray-50/50"
        }`}
      >
        <CardContent className="p-3 flex items-center gap-3">
          <div className="rounded-lg bg-emerald-100 dark:bg-emerald-900/40 p-2 shrink-0">
            <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">Unique Entries</p>
              {hasDuplicates && (
                <Badge
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDedupeMode && setDedupeMode("duplicates");
                  }}
                  className={`text-[10px] px-1.5 py-0 rounded font-normal cursor-pointer ${
                    dedupeMode === "duplicates"
                      ? "bg-amber-500 text-white border-amber-600"
                      : "bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300"
                  }`}
                  title="Click to view duplicate submissions"
                >
                  {dedupeStats.duplicates} dupes
                </Badge>
              )}
            </div>
            <p className="text-lg font-bold text-gray-900 dark:text-gray-100 leading-none mt-0.5">{dedupeStats.unique || stats.total || 0}</p>
          </div>
        </CardContent>
      </Card>

      {/* Today */}
      <Card className="!shadow-none border border-gray-200/80 dark:border-gray-700/80 overflow-hidden">
        <CardContent className="p-3 flex items-center gap-3">
          <div className="rounded-lg bg-amber-100 dark:bg-amber-900/40 p-2 shrink-0">
            <CalendarDays className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Today</p>
            <p className="text-lg font-bold text-gray-900 dark:text-gray-100 leading-none mt-0.5">{stats.today || 0}</p>
          </div>
        </CardContent>
      </Card>

      {/* This Month */}
      <Card className="!shadow-none border border-gray-200/80 dark:border-gray-700/80 overflow-hidden">
        <CardContent className="p-3 flex items-center gap-3">
          <div className="rounded-lg bg-slate-100 dark:bg-slate-700/50 p-2 shrink-0">
            <Calendar className="h-4 w-4 text-slate-600 dark:text-slate-400" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">This Month</p>
            <p className="text-lg font-bold text-gray-900 dark:text-gray-100 leading-none mt-0.5">{stats.thisMonth || 0}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default StatsCards;

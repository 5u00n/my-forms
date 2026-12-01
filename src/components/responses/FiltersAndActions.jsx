import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Filter, X, ChevronDown, ChevronUp, RotateCcw, UserCheck, Copy, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import ResponseDynamicColumnsFilters from "./ResponseDynamicColumnsFilters";

const FiltersAndActions = ({
  searchTerm,
  setSearchTerm,
  dateFilter,
  setDateFilter,
  statusFilter,
  setStatusFilter,
  dedupeMode = "all",
  setDedupeMode,
  selectedResponses,
  handleBulkAction,
  fields = [],
  responseData = [],
  dynamicFilters = {},
  setDynamicFilters,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Check if any filter is active
  const hasActiveFilters =
    searchTerm ||
    dateFilter !== "all" ||
    statusFilter !== "all" ||
    dedupeMode !== "all" ||
    Object.values(dynamicFilters).some((v) => v && v !== "all");

  const clearAllFilters = () => {
    setSearchTerm("");
    setDateFilter("all");
    setStatusFilter("all");
    if (setDedupeMode) setDedupeMode("all");
    setDynamicFilters({});
  };

  const handleDynamicFilterChange = (fieldId, value) => {
    setDynamicFilters((prev) => ({
      ...prev,
      [fieldId]: value,
    }));
  };

  const removeDynamicFilter = (fieldId) => {
    setDynamicFilters((prev) => {
      const updated = { ...prev };
      delete updated[fieldId];
      return updated;
    });
  };

  // Determine count of filterable fields
  const filterableFieldsCount = fields.filter(
    (field) => !["file", "separator", "repeatableSection"].includes(field.type)
  ).length;

  const activeDynamicCount = Object.values(dynamicFilters).filter((v) => v && v !== "all").length;

  return (
    <div className="bg-white dark:bg-gray-850 p-2.5 rounded-xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs space-y-2.5">
      {/* Main Row: Search, Deduplication Toggle, Date, Status, Advanced Filter Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 flex-wrap">
        {/* Search Box */}
        <div className="relative flex-1 min-w-[200px] sm:max-w-md">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-gray-400" />
          <Input
            placeholder="Search across all responses..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-8 pl-8 pr-7 text-xs bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-lg w-full"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm("")}
              className="absolute right-2 top-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Filter Dropdowns */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Deduplication Mode Select */}
          {setDedupeMode && (
            <Select value={dedupeMode} onValueChange={setDedupeMode}>
              <SelectTrigger className="h-8 text-xs w-[145px] bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-lg">
                <SelectValue placeholder="Duplicates" />
              </SelectTrigger>
              <SelectContent className="text-xs">
                <SelectItem value="all">All Responses</SelectItem>
                <SelectItem value="unique">Unique Only</SelectItem>
                <SelectItem value="duplicates">Duplicates Only</SelectItem>
              </SelectContent>
            </Select>
          )}

          {/* Date Range Select */}
          <Select value={dateFilter} onValueChange={setDateFilter}>
            <SelectTrigger className="h-8 text-xs w-[110px] bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-lg">
              <SelectValue placeholder="Date range" />
            </SelectTrigger>
            <SelectContent className="text-xs">
              <SelectItem value="all">All time</SelectItem>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="week">This week</SelectItem>
              <SelectItem value="month">This month</SelectItem>
            </SelectContent>
          </Select>

          {/* Status Select */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-8 text-xs w-[115px] bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-lg">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="text-xs">
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="reviewed">Reviewed</SelectItem>
            </SelectContent>
          </Select>

          {/* Advanced Field Filters Toggle */}
          {filterableFieldsCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className={`h-8 px-2.5 text-xs font-medium dark:border-gray-700 rounded-lg ${
                showAdvanced || activeDynamicCount > 0
                  ? "bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800"
                  : "text-gray-600 dark:text-gray-300"
              }`}
            >
              <Filter className="h-3 w-3 mr-1 text-indigo-500" />
              <span>Questions</span>
              {activeDynamicCount > 0 && (
                <Badge className="ml-1 px-1 py-0 text-[10px] h-4 bg-indigo-600 text-white font-bold">
                  {activeDynamicCount}
                </Badge>
              )}
              {showAdvanced ? <ChevronUp className="h-3 w-3 ml-1" /> : <ChevronDown className="h-3 w-3 ml-1" />}
            </Button>
          )}

          {/* Clear Filters Button */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAllFilters}
              className="h-8 px-2 text-xs text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
              title="Reset all active filters"
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Advanced Dynamic Field Filters Panel */}
      {showAdvanced && (
        <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
          <ResponseDynamicColumnsFilters
            fields={fields}
            responseData={responseData}
            dynamicFilters={dynamicFilters}
            onFilterChange={handleDynamicFilterChange}
            onFilterRemove={removeDynamicFilter}
            onClearAll={() => setDynamicFilters({})}
          />
        </div>
      )}
    </div>
  );
};

export default FiltersAndActions;

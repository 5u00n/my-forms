import React, { useMemo } from "react";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2, Eye, Mail, Phone, Copy, Paperclip } from "lucide-react";
import { evaluateAnswer } from "./ResponseAnswerComparisonTab";

const ResponsesTable = ({
  currentResponses = [],
  selectedResponses = [],
  setSelectedResponses = () => {},
  handleViewResponse = () => {},
  handleStatusChange = () => {},
  handleDeleteClick = () => {},
  form = {},
  startIndex,
  endIndex,
  filteredResponses = [],
  totalPages,
  currentPage,
  setCurrentPage,
  duplicateIds = new Set(),
}) => {
  // Ensure form has fields, if not create basic columns from response data
  const formFields = form?.fields || [];

  // Dynamically generate columns based on form fields (up to 4 fields for rich display)
  // Exclude file fields and repeatable sections from main columns
  const dynamicFields = formFields.filter((f) => f.type !== "file" && f.type !== "repeatableSection").slice(0, 4);

  // If no form fields, create basic columns from first response
  const basicColumns = [];
  if (dynamicFields.length === 0 && currentResponses.length > 0) {
    const firstResponse = currentResponses[0];
    if (firstResponse && firstResponse.data) {
      const dataKeys = Object.keys(firstResponse.data)
        .filter((key) => key !== "documents" && !key.includes("file") && !key.endsWith("_ref") && typeof firstResponse.data[key] !== "object")
        .slice(0, 4);

      basicColumns.push(...dataKeys.map((key) => ({ id: key, label: key.charAt(0).toUpperCase() + key.slice(1) })));
    }
  }

  const displayColumns = dynamicFields.length > 0 ? dynamicFields : basicColumns;

  // Check if form has repeatable sections
  const hasRepeatableSections = formFields.some((f) => f.type === "repeatableSection");
  
  // Graded questions calculation for score column
  const gradedFields = useMemo(
    () =>
      formFields.filter(
        (f) =>
          f.type !== "separator" &&
          f.correctAnswer !== undefined &&
          f.correctAnswer !== null &&
          String(f.correctAnswer).trim() !== ""
      ),
    [formFields]
  );
  const totalMaxPoints = useMemo(
    () => gradedFields.reduce((sum, f) => sum + (Number(f.points) || 1), 0),
    [gradedFields]
  );
  const hasGradedFields = gradedFields.length > 0;

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader className="bg-gray-50/80 dark:bg-gray-800/60">
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-10 px-3">
              <input
                type="checkbox"
                checked={selectedResponses.length === currentResponses.length && currentResponses.length > 0}
                onChange={(e) => {
                  if (e.target.checked) {
                    setSelectedResponses(currentResponses.map((r) => r.id));
                  } else {
                    setSelectedResponses([]);
                  }
                }}
                className="rounded border-gray-300 dark:border-gray-600 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
            </TableHead>
            <TableHead className="text-xs font-semibold text-gray-600 dark:text-gray-300 w-36">Submitted</TableHead>
            {/* Dynamic columns for form fields */}
            {displayColumns.map((field) => (
              <TableHead key={field.id} className="text-xs font-semibold text-gray-600 dark:text-gray-300 min-w-[140px]">
                {field.label}
              </TableHead>
            ))}
            {/* Repeatable sections column */}
            {hasRepeatableSections && (
              <TableHead className="text-xs font-semibold text-gray-600 dark:text-gray-300 text-center">Entries</TableHead>
            )}
            {/* Scored column if quiz/assessment */}
            {hasGradedFields && (
              <TableHead className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 text-center">Score</TableHead>
            )}
            <TableHead className="text-xs font-semibold text-gray-600 dark:text-gray-300 text-center">Files</TableHead>
            <TableHead className="text-xs font-semibold text-gray-600 dark:text-gray-300 text-right pr-4 w-20">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {currentResponses
            .filter((response) => response && response.id)
            .map((response) => {
              if (!response || !response.data) return null;
              const isDupe = duplicateIds instanceof Set ? duplicateIds.has(response.id) : (Array.isArray(duplicateIds) && duplicateIds.includes(response.id));

              return (
                <TableRow
                  key={response.id}
                  className={`hover:bg-gray-50/80 dark:hover:bg-gray-750/50 transition-colors ${
                    isDupe ? "bg-amber-50/30 dark:bg-amber-950/10" : ""
                  }`}
                >
                  <TableCell className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={selectedResponses.includes(response.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedResponses([...selectedResponses, response.id]);
                        } else {
                          setSelectedResponses(selectedResponses.filter((id) => id !== response.id));
                        }
                      }}
                      className="rounded border-gray-300 dark:border-gray-600 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </TableCell>
                  <TableCell className="py-2.5">
                    <div className="text-xs font-medium text-gray-900 dark:text-white">
                      {new Date(response.submittedAt).toLocaleDateString()}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[11px] text-gray-400">
                        {new Date(response.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {isDupe && (
                        <Badge
                          variant="outline"
                          className="text-[9px] px-1 py-0 bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 font-normal"
                          title="This response has duplicate submissions with the same key info"
                        >
                          Dupe
                        </Badge>
                      )}
                    </div>
                  </TableCell>

                  {/* Dynamic field values */}
                  {displayColumns.map((field) => (
                    <TableCell key={field.id} className="py-2.5">
                      {(() => {
                        const fieldValue = response.data[field.id];
                        const ref = ["studentSelect", "classSelect", "subjectSelect"].includes(field.type) ? response.data[field.id + "_ref"] : null;
                        const refDisplay = ref && typeof ref === "object" && ref.name != null ? [ref.name, ref.class, ref.section].filter(Boolean).join(" – ") : null;

                        if (fieldValue === null || fieldValue === undefined) {
                          return <span className="text-gray-300 dark:text-gray-600 text-xs">—</span>;
                        }

                        if (Array.isArray(fieldValue)) {
                          if (fieldValue.length > 0 && typeof fieldValue[0] === "object") {
                            return (
                              <Badge variant="outline" className="text-[10px]">
                                {fieldValue.length} items
                              </Badge>
                            );
                          }
                          const safeArray = fieldValue.filter((item) => item !== null && item !== undefined).map((item) => String(item));
                          return safeArray.length > 0 ? (
                            <span className="text-xs text-gray-800 dark:text-gray-200 line-clamp-1">{safeArray.join(", ")}</span>
                          ) : (
                            <span className="text-gray-300 dark:text-gray-600 text-xs">—</span>
                          );
                        }

                        if (typeof fieldValue === "object") {
                          return <span className="text-xs text-gray-500">[Complex data]</span>;
                        }

                        const stringValue = String(refDisplay ?? fieldValue);
                        return stringValue.trim() !== "" ? (
                          <span className="text-xs text-gray-800 dark:text-gray-200 line-clamp-1" title={stringValue}>
                            {stringValue}
                          </span>
                        ) : (
                          <span className="text-gray-300 dark:text-gray-600 text-xs">—</span>
                        );
                      })()}
                    </TableCell>
                  ))}

                  {/* Repeatable sections data */}
                  {hasRepeatableSections && (
                    <TableCell className="py-2.5 text-center">
                      {(() => {
                        const repeatableSections = (form?.fields || []).filter((f) => f.type === "repeatableSection");
                        let totalEntries = 0;
                        repeatableSections.forEach((section) => {
                          const sectionData = response.data?.[section.id];
                          if (Array.isArray(sectionData)) {
                            totalEntries += sectionData.length;
                          }
                        });

                        return totalEntries > 0 ? (
                          <Badge variant="secondary" className="text-[10px] px-1.5">
                            {totalEntries} entr{totalEntries === 1 ? "y" : "ies"}
                          </Badge>
                        ) : (
                          <span className="text-gray-300 dark:text-gray-600 text-xs">—</span>
                        );
                      })()}
                    </TableCell>
                  )}

                  {/* Score Cell if Graded */}
                  {hasGradedFields && (
                    <TableCell className="py-2.5 text-center">
                      {(() => {
                        let earned = 0;
                        gradedFields.forEach((f) => {
                          const evalRes = evaluateAnswer(f, response.data);
                          if (evalRes.isCorrect) earned += evalRes.pointsEarned;
                        });
                        const pct = totalMaxPoints > 0 ? Math.round((earned / totalMaxPoints) * 100) : 0;
                        const badgeColor =
                          pct >= 80
                            ? "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300"
                            : pct >= 50
                            ? "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300"
                            : "bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950 dark:text-rose-300";

                        return (
                          <Badge variant="outline" className={`text-[10px] font-bold ${badgeColor}`} title={`${earned} / ${totalMaxPoints} points`}>
                            {earned}/{totalMaxPoints} ({pct}%)
                          </Badge>
                        );
                      })()}
                    </TableCell>
                  )}

                  {/* Files Column */}
                  <TableCell className="py-2.5 text-center">
                    {(() => {
                      const fileFields = form?.fields?.filter((field) => field.type === "file") || [];
                      let totalFiles = 0;

                      if (response.data.documents && Array.isArray(response.data.documents)) {
                        totalFiles += response.data.documents.length;
                      }

                      fileFields.forEach((field) => {
                        const fieldFilesInData = response.data[field.id];
                        if (Array.isArray(fieldFilesInData)) totalFiles += fieldFilesInData.length;
                        else if (fieldFilesInData) totalFiles += 1;
                      });

                      if (response.files && typeof response.files === "object") {
                        Object.entries(response.files).forEach(([key, fieldFiles]) => {
                          if (Array.isArray(fieldFiles)) totalFiles += fieldFiles.length;
                          else if (fieldFiles) totalFiles += 1;
                        });
                      }

                      return totalFiles > 0 ? (
                        <button
                          type="button"
                          onClick={() => handleViewResponse(response, { tab: "files" })}
                          className="inline-flex items-center gap-1 text-[11px] text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 font-medium cursor-pointer"
                          title="View uploaded files"
                        >
                          <Paperclip className="h-3 w-3" />
                          <span>{totalFiles}</span>
                        </button>
                      ) : (
                        <span className="text-gray-300 dark:text-gray-600 text-xs">—</span>
                      );
                    })()}
                  </TableCell>

                  {/* Action Buttons */}
                  <TableCell className="py-2.5 text-right pr-4">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewResponse(response)}
                        className="h-7 w-7 p-0 text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400"
                        title="View Full Response Details"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteClick(response.id)}
                        className="h-7 w-7 p-0 text-gray-400 hover:text-red-600"
                        title="Delete Response"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
        </TableBody>
      </Table>
    </div>
  );
};

export default ResponsesTable;

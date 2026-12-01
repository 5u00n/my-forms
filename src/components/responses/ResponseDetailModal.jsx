import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Mail, MessageSquare, Download, ImageIcon, FileText, Edit, ChevronLeft, ChevronRight, CheckCircle2, XCircle, HelpCircle, Award } from "lucide-react";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import EditResponseModal from "./EditResponseModal";
import { evaluateAnswer } from "./ResponseAnswerComparisonTab";

const ResponseDetailModal = ({ showResponseModal, setShowResponseModal, selectedResponse, allResponses = [], onSelectResponse, form, handleStatusChange, setSelectedResponse, formService, toast, onUpdateResponse, updateFormResponseAsync }) => {
  const [showEditModal, setShowEditModal] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const currentIndex = selectedResponse && allResponses.length ? allResponses.findIndex((r) => r.id === selectedResponse.id) : -1;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < allResponses.length - 1;

  // Handle edit response
  const handleEditResponse = () => {
    setShowEditModal(true);
  };

  // Graded evaluation summary
  const gradedSummary = React.useMemo(() => {
    if (!form?.fields || !selectedResponse?.data) return null;
    const graded = form.fields.filter(
      (f) =>
        f.type !== "separator" &&
        f.correctAnswer !== undefined &&
        f.correctAnswer !== null &&
        String(f.correctAnswer).trim() !== ""
    );
    if (graded.length === 0) return null;

    let earned = 0;
    let max = 0;
    graded.forEach((f) => {
      const res = evaluateAnswer(f, selectedResponse.data);
      max += Number(f.points) || 1;
      if (res.isCorrect) earned += res.pointsEarned;
    });

    const percentage = max > 0 ? Math.round((earned / max) * 100) : 0;
    return { earned, max, percentage, totalQuestions: graded.length };
  }, [form?.fields, selectedResponse?.data]);

  // Handle save edited response
  const handleSaveEditedResponse = async (editedData) => {
    if (!selectedResponse || !form) return;

    setIsUpdating(true);
    try {
      // Use the store's async method if available, otherwise fallback to direct service call
      if (updateFormResponseAsync) {
        await updateFormResponseAsync(form.id, selectedResponse.id, editedData, formService);
      } else {
        await formService.updateFormResponse(form.id, selectedResponse.id, editedData);
      }

      // Update the selected response with new data
      const updatedResponse = {
        ...selectedResponse,
        data: editedData,
        updatedAt: Date.now(),
        lastModifiedBy: "admin",
      };
      setSelectedResponse(updatedResponse);

      // Call the parent's update handler if provided
      if (onUpdateResponse) {
        onUpdateResponse(selectedResponse.id, updatedResponse);
      }

      toast.success("Response updated successfully");
      setShowEditModal(false);
    } catch (error) {
      console.error("Error updating response:", error);
      toast.error("Failed to update response: " + error.message);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <>
      <Dialog open={showResponseModal} onOpenChange={setShowResponseModal}>
        <DialogContent className="max-w-7xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <div className="flex items-center justify-between w-full gap-4">
              <DialogTitle>Response Details</DialogTitle>
              {onSelectResponse && allResponses.length > 1 && (
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" disabled={!hasPrev} onClick={() => onSelectResponse(allResponses[currentIndex - 1])}>
                    <ChevronLeft className="h-4 w-4" /> Previous
                  </Button>
                  <span className="text-sm text-gray-500">{currentIndex + 1} of {allResponses.length}</span>
                  <Button variant="outline" size="sm" disabled={!hasNext} onClick={() => onSelectResponse(allResponses[currentIndex + 1])}>
                    Next <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </DialogHeader>
          {selectedResponse && (
            <div className="space-y-6">
              {/* Response Meta */}
              <div className={`grid grid-cols-2 ${gradedSummary ? "md:grid-cols-5" : "md:grid-cols-4"} gap-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg`}>
                <div>
                  <p className="text-xs text-gray-500">Submission ID</p>
                  <p className="font-mono text-sm">{selectedResponse.id}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Submitted At</p>
                  <p className="text-sm">{new Date(selectedResponse.submittedAt).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Status</p>
                  <Badge className="mt-1" variant={selectedResponse.status === "reviewed" ? "default" : "secondary"}>
                    {selectedResponse.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-gray-500">IP Address</p>
                  <p className="font-mono text-sm">{selectedResponse.ipAddress}</p>
                </div>
                {gradedSummary && (
                  <div className="bg-muted/40 dark:bg-muted/20 p-2.5 rounded-lg border border-border">
                    <p className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                      <Award className="h-3.5 w-3.5 text-primary" />
                      Assessment Score
                    </p>
                    <p className="text-sm font-semibold text-foreground mt-0.5">
                      {gradedSummary.earned} / {gradedSummary.max}{" "}
                      <span className="text-xs font-normal text-muted-foreground">({gradedSummary.percentage}%)</span>
                    </p>
                  </div>
                )}
              </div>

              {/* Total Score Banner if Graded */}
              {(() => {
                if (!form?.fields || !selectedResponse?.data) return null;
                const graded = form.fields.filter(
                  (f) =>
                    f.type !== "separator" &&
                    f.correctAnswer !== undefined &&
                    f.correctAnswer !== null &&
                    String(f.correctAnswer).trim() !== ""
                );
                if (graded.length === 0) return null;

                let earned = 0;
                let max = 0;
                let correctCount = 0;
                graded.forEach((f) => {
                  const res = evaluateAnswer(f, selectedResponse.data);
                  max += Number(f.points) || 1;
                  if (res.isCorrect) {
                    earned += res.pointsEarned;
                    correctCount++;
                  }
                });

                const pct = max > 0 ? Math.round((earned / max) * 100) : 0;
                return (
                  <div className="flex items-center justify-between p-3.5 rounded-lg border border-border bg-card shadow-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-md bg-muted text-foreground">
                        <Award className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-foreground">
                          Assessment & Evaluation Score
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {correctCount} of {graded.length} questions correctly answered
                        </p>
                      </div>
                    </div>
                    <div className="text-right flex items-center gap-2">
                      <span className="text-base font-semibold text-foreground">
                        {earned}{" "}
                        <span className="text-xs font-normal text-muted-foreground">/ {max} pts</span>
                      </span>
                      <Badge
                        variant="secondary"
                        className="text-xs font-medium"
                      >
                        {pct}%
                      </Badge>
                    </div>
                  </div>
                );
              })()}

              {/* Main Content Layout */}
              <div className="grid grid-cols-1 gap-6 overflow-hidden">
                {/* Form Data */}
                <div className="space-y-4 overflow-y-auto max-h-[60vh]">
                  <div className="flex items-center justify-between sticky top-0 bg-white dark:bg-gray-900 py-2 border-b">
                    <h3 className="text-lg font-semibold">Form Data</h3>
                  </div>

                  {form.fields &&
                    form.fields.map((field) => {
                      let value = selectedResponse.data[field.id];
                      const ref = ["studentSelect", "classSelect", "subjectSelect"].includes(field.type)
                        ? selectedResponse.data[field.id + "_ref"]
                        : null;
                      const displayValue =
                        ref && typeof ref === "object" && ref.name != null
                          ? [ref.name, ref.class, ref.section].filter(Boolean).join(" – ")
                          : value;
                      let files = [];

                      // Handle repeatable sections specially (simplified - no files inline)
                      if (field.type === "repeatableSection") {
                        if (!value || !Array.isArray(value) || value.length === 0) return null;

                        return (
                          <div key={field.id} className="border-b border-gray-200 dark:border-gray-700 pb-4">
                            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{field.label}</p>
                            <div className="mt-2 space-y-3">
                              {value.map((entry, entryIndex) => (
                                <div key={entryIndex} className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                                  <h4 className="text-sm font-medium text-blue-600 mb-2">Entry {entryIndex + 1}</h4>
                                  <div className="space-y-2">
                                    {Object.entries(entry).map(([subKey, subValue]) => {
                                      // Find the actual field definition to get the proper label
                                      const subField = field.fields?.find((f) => f.id === subKey);
                                      const fieldLabel = subField?.label || subKey.replace(/field_\d+_\w+/, "").replace(/_/g, " ") || subKey;

                                      return (
                                        <div key={subKey} className="flex flex-col">
                                          <span className="text-xs text-gray-500 capitalize">{fieldLabel}</span>
                                          <span className="text-sm text-gray-900 dark:text-white">{Array.isArray(subValue) ? subValue.join(", ") : String(subValue || "-")}</span>
                                        </div>
                                      );
                                    })}

                                    {/* Show all files for this repeatable section entry */}
                                    {field.fields
                                      ?.filter((f) => f.type === "file")
                                      .map((fileField) => {
                                        const entryFiles = [];

                                        // Check for files in the flattened structure
                                        if (selectedResponse.files) {
                                          // First check for direct field ID match (most common case)
                                          if (selectedResponse.files[fileField.id]) {
                                            const fileList = selectedResponse.files[fileField.id];
                                            if (Array.isArray(fileList)) {
                                              entryFiles.push(...fileList);
                                            } else if (fileList) {
                                              entryFiles.push(fileList);
                                            }
                                          }

                                          // If no direct match, check for more complex keys
                                          if (entryFiles.length === 0) {
                                            const possibleKeys = [`${field.id}.${entryIndex}.${fileField.id}`, `${field.id}_${entryIndex}_${fileField.id}`, `section_${field.id}.${entryIndex}.${fileField.id}`, `section_${field.id}_${entryIndex}_${fileField.id}`];

                                            possibleKeys.forEach((fileKey) => {
                                              if (selectedResponse.files[fileKey]) {
                                                const fileList = selectedResponse.files[fileKey];
                                                if (Array.isArray(fileList)) {
                                                  entryFiles.push(...fileList);
                                                } else if (fileList) {
                                                  entryFiles.push(fileList);
                                                }
                                              }
                                            });
                                          }

                                          // If still no exact match, check for partial matches
                                          if (entryFiles.length === 0) {
                                            Object.keys(selectedResponse.files).forEach((fileKey) => {
                                              if (fileKey.includes(field.id) && fileKey.includes(entryIndex.toString()) && fileKey.includes(fileField.id)) {
                                                const fileList = selectedResponse.files[fileKey];
                                                if (Array.isArray(fileList)) {
                                                  entryFiles.push(...fileList);
                                                } else if (fileList) {
                                                  entryFiles.push(fileList);
                                                }
                                              }
                                            });
                                          }
                                        }

                                        if (entryFiles.length === 0) return null;

                                        return (
                                          <div key={fileField.id} className="mt-3">
                                            <span className="text-xs text-gray-500 capitalize font-medium">{fileField.label}</span>
                                            <div className="mt-2 space-y-3">
                                              {entryFiles.map((fileObj, fileIndex) => {
                                                let fileName = "Unknown file";
                                                let fileUrl = null;
                                                let storagePath = null;

                                                if (typeof fileObj === "string") {
                                                  fileName = fileObj;
                                                } else if (typeof fileObj === "object" && fileObj !== null) {
                                                  fileName = fileObj.name || fileObj.fileName || "Unknown file";
                                                  fileUrl = fileObj.url;
                                                  storagePath = fileObj.storagePath;
                                                }

                                                // Check if it's an image file
                                                const isImage = fileName && (fileName.toLowerCase().includes(".jpg") || fileName.toLowerCase().includes(".png") || fileName.toLowerCase().includes(".jpeg") || fileName.toLowerCase().includes(".gif") || fileName.toLowerCase().includes(".webp"));

                                                return (
                                                  <div key={fileIndex} className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg space-y-3">
                                                    <div className="flex items-center gap-2">
                                                      {isImage ? <ImageIcon className="h-4 w-4 text-blue-600" /> : <FileText className="h-4 w-4 text-blue-600" />}
                                                      <span className="text-sm font-medium">{fileName}</span>
                                                      {typeof fileObj === "object" && fileObj !== null && (
                                                        <div className="text-xs text-gray-500">
                                                          {fileObj.size && `${Math.round(fileObj.size / 1024)}KB`}
                                                          {fileObj.type && ` • ${fileObj.type}`}
                                                        </div>
                                                      )}
                                                      <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="ml-auto h-6 w-6 p-0"
                                                        onClick={async () => {
                                                          try {
                                                            let downloadUrl = fileUrl;
                                                            if (storagePath && fileUrl?.startsWith("gs://")) {
                                                              downloadUrl = await formService.getFileDownloadURL(storagePath);
                                                            }
                                                            if (downloadUrl && !downloadUrl.startsWith("gs://")) {
                                                              window.open(downloadUrl, "_blank");
                                                            } else {
                                                              toast.error("Unable to download file");
                                                            }
                                                          } catch (error) {
                                                            console.error("Error downloading file:", error);
                                                            toast.error("Failed to download file");
                                                          }
                                                        }}>
                                                        <Download className="h-3 w-3" />
                                                      </Button>
                                                    </div>

                                                    {/* Show image preview if it's an image */}
                                                    {isImage && fileUrl && (
                                                      <div className="w-full">
                                                        <img
                                                          src={fileUrl}
                                                          alt={fileName}
                                                          className="max-w-full h-auto max-h-48 rounded border"
                                                          onError={(e) => {
                                                            e.target.style.display = "none";
                                                            e.target.nextSibling.style.display = "block";
                                                          }}
                                                        />
                                                        <div className="hidden p-2 text-center text-sm text-gray-500 border rounded">Image could not be loaded</div>
                                                      </div>
                                                    )}

                                                    {fileUrl && (
                                                      <div className="text-xs text-gray-600 dark:text-gray-400">
                                                        <span className="font-medium">URL: </span>
                                                        <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 break-all underline">
                                                          {fileUrl}
                                                        </a>
                                                      </div>
                                                    )}
                                                    {storagePath && (
                                                      <div className="text-xs text-gray-600 dark:text-gray-400">
                                                        <span className="font-medium">Storage Path: </span>
                                                        <span className="font-mono break-all">{storagePath}</span>
                                                      </div>
                                                    )}
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          </div>
                                        );
                                      })}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }

                      // Handle regular file fields
                      if (field.type === "file") {
                        // Check for files in multiple locations due to different storage formats
                        if (selectedResponse.files) {
                          // Check direct field mapping
                          if (selectedResponse.files[field.id]) {
                            files = Array.isArray(selectedResponse.files[field.id]) ? selectedResponse.files[field.id] : [selectedResponse.files[field.id]];
                          } else {
                            // Check for flattened repeatable section files (format: section_id.index.field_id)
                            Object.keys(selectedResponse.files).forEach((fileKey) => {
                              if (fileKey.includes(field.id) || fileKey.endsWith(`.${field.id}`)) {
                                const fileList = selectedResponse.files[fileKey];
                                if (Array.isArray(fileList)) {
                                  files = [...files, ...fileList];
                                } else if (fileList) {
                                  files.push(fileList);
                                }
                              }
                            });
                          }
                        }

                        // Fallback to data field
                        if (files.length === 0 && value && Array.isArray(value)) {
                          files = value;
                        }

                        if (files.length === 0) return null;
                      } else {
                        if (!value || (Array.isArray(value) && value.length === 0)) return null;
                      }

                      return (
                        <div key={field.id} className="border-b border-gray-200 dark:border-gray-700 pb-4">
                          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{field.label}</p>
                          <div className="mt-1">
                            {field.type === "file" ? (
                              <div className="space-y-2">
                                {files.map((fileObj, index) => {
                                  // Safe file name extraction
                                  let fileName = "Unknown file";
                                  let fileUrl = null;
                                  let storagePath = null;

                                  if (typeof fileObj === "string") {
                                    fileName = fileObj;
                                  } else if (typeof fileObj === "object" && fileObj !== null) {
                                    fileName = fileObj.name || fileObj.fileName || "Unknown file";
                                    fileUrl = fileObj.url;
                                    storagePath = fileObj.storagePath;
                                  }

                                  return (
                                    <div key={index} className="p-2 bg-gray-50 dark:bg-gray-800 rounded space-y-2">
                                      <div className="flex items-center gap-2">
                                        {fileName && (fileName.toLowerCase().includes(".jpg") || fileName.toLowerCase().includes(".png") || fileName.toLowerCase().includes(".jpeg") || fileName.toLowerCase().includes(".gif")) ? <ImageIcon className="h-4 w-4 text-blue-600" /> : <FileText className="h-4 w-4 text-blue-600" />}
                                        <span className="text-sm font-medium">{fileName}</span>
                                        {typeof fileObj === "object" && (
                                          <div className="text-xs text-gray-500">
                                            {fileObj.size && `${Math.round(fileObj.size / 1024)}KB`}
                                            {fileObj.type && ` • ${fileObj.type}`}
                                          </div>
                                        )}
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="ml-auto"
                                          onClick={async () => {
                                            try {
                                              let downloadUrl = fileUrl;
                                              if (storagePath && fileUrl?.startsWith("gs://")) {
                                                downloadUrl = await formService.getFileDownloadURL(storagePath);
                                              }
                                              if (downloadUrl && !downloadUrl.startsWith("gs://")) {
                                                window.open(downloadUrl, "_blank");
                                              } else {
                                                toast.error("Unable to download file");
                                              }
                                            } catch (error) {
                                              console.error("Error downloading file:", error);
                                              toast.error("Failed to download file");
                                            }
                                          }}>
                                          <Download className="h-4 w-4" />
                                        </Button>
                                      </div>
                                      {fileUrl && (
                                        <div className="text-xs text-gray-600 dark:text-gray-400">
                                          <span className="font-medium">URL: </span>
                                          <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 break-all underline">
                                            {fileUrl}
                                          </a>
                                        </div>
                                      )}
                                      {storagePath && (
                                        <div className="text-xs text-gray-600 dark:text-gray-400">
                                          <span className="font-medium">Storage Path: </span>
                                          <span className="font-mono break-all">{storagePath}</span>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : Array.isArray(value) ? (
                              <div className="flex flex-wrap gap-1">
                                {value.map((item, index) => (
                                  <Badge key={index} variant="outline">
                                    {typeof item === "object" && item !== null ? JSON.stringify(item) : String(item || "")}
                                  </Badge>
                                ))}
                              </div>
                            ) : field.type === "textarea" ? (
                              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                                <p className="whitespace-pre-wrap text-sm">{value}</p>
                              </div>
                            ) : (
                              <p className="text-sm text-gray-900 dark:text-white">{typeof displayValue === "object" && displayValue !== null ? JSON.stringify(displayValue, null, 2) : String(displayValue ?? "")}</p>
                            )}

                            {/* Response vs Answer Key Evaluation */}
                            {(() => {
                              const evalRes = evaluateAnswer(field, selectedResponse.data);
                              if (evalRes.status === "none") return null;

                              return (
                                <div
                                  className={`mt-2.5 p-3 rounded-lg border text-xs space-y-1.5 ${
                                    evalRes.status === "correct"
                                      ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800"
                                      : evalRes.status === "incorrect"
                                      ? "bg-rose-50/70 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800"
                                      : "bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800"
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1.5 font-semibold">
                                      {evalRes.status === "correct" && (
                                        <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                                          <CheckCircle2 className="h-3.5 w-3.5" /> Correct (+{field.points || 1} pt{field.points !== 1 ? "s" : ""})
                                        </span>
                                      )}
                                      {evalRes.status === "incorrect" && (
                                        <span className="flex items-center gap-1 text-rose-700 dark:text-rose-300">
                                          <XCircle className="h-3.5 w-3.5" /> Incorrect (0 pt)
                                        </span>
                                      )}
                                      {evalRes.status === "review" && (
                                        <span className="flex items-center gap-1 text-amber-700 dark:text-amber-300">
                                          <HelpCircle className="h-3.5 w-3.5" /> Subjective / Open-ended Review
                                        </span>
                                      )}
                                    </div>
                                    <Badge variant="outline" className="text-[10px] font-normal">
                                      Weight: {field.points || 1} pt
                                    </Badge>
                                  </div>

                                  <div className="text-gray-700 dark:text-gray-300">
                                    <span className="font-semibold text-gray-500">Expected / Reference Answer:</span>{" "}
                                    <strong className="text-emerald-700 dark:text-emerald-400">
                                      {Array.isArray(field.correctAnswer)
                                        ? field.correctAnswer.join(", ")
                                        : String(field.correctAnswer)}
                                    </strong>
                                  </div>

                                  {field.explanation && (
                                    <p className="text-[11px] text-gray-500 italic">
                                      Explanation: {field.explanation}
                                    </p>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      );
                    })}

                  {(!form.fields || form.fields.length === 0) &&
                    selectedResponse.data &&
                    Object.entries(selectedResponse.data).map(([key, value]) => {
                      if (!value || (Array.isArray(value) && value.length === 0)) return null;
                      return (
                        <div key={key} className="border-b border-gray-200 dark:border-gray-700 pb-4">
                          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 capitalize">{key.replace(/_/g, " ")}</p>
                          <div className="mt-1">
                            {Array.isArray(value) ? (
                              <div className="flex flex-wrap gap-1">
                                {value.map((item, index) => (
                                  <Badge key={index} variant="outline">
                                    {typeof item === "object" && item !== null ? JSON.stringify(item) : String(item || "")}
                                  </Badge>
                                ))}
                              </div>
                            ) : (
                              <p className="text-sm text-gray-900 dark:text-white">{typeof value === "object" && value !== null ? <pre className="whitespace-pre-wrap text-xs bg-gray-100 dark:bg-gray-800 p-2 rounded">{JSON.stringify(value, null, 2)}</pre> : String(value || "")}</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-between pt-4 border-t">
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    <Mail className="h-4 w-4 mr-2" />
                    Send Email
                  </Button>
                  <Button variant="outline" size="sm">
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Send WhatsApp
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleEditResponse} disabled={isUpdating}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Response
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Select
                    value={selectedResponse.status}
                    onValueChange={(value) => {
                      handleStatusChange(selectedResponse.id, value);
                      setSelectedResponse({ ...selectedResponse, status: value });
                    }}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="reviewed">Reviewed</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" onClick={() => setShowResponseModal(false)}>
                    Close
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Response Modal */}
      <EditResponseModal isOpen={showEditModal} onClose={() => setShowEditModal(false)} response={selectedResponse} form={form} onSave={handleSaveEditedResponse} isLoading={isUpdating} />
    </>
  );
};

export default ResponseDetailModal;

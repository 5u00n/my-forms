import React, { useState, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FileUp,
  FileText,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Trash2,
  Plus,
  MoveUp,
  MoveDown,
  Layers,
  Check,
  Loader2,
  FolderOpen,
  SlidersHorizontal,
  Edit2,
  HelpCircle,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { useFormStore } from "@/stores/formStore";
import { useAuthStore } from "@/stores/authStore";
import formService from "@/services/formService";
import { parseDocumentToForm } from "./documentParser";
import CorrectQuestionDialog from "./CorrectQuestionDialog";

const STEPS = [
  { id: 1, label: "Upload" },
  { id: 2, label: "Review & edit" },
  { id: 3, label: "Organize" },
  { id: 4, label: "Create form" },
];

export default function DocumentToFormModal({ open, onOpenChange, onFormCreated }) {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const addForm = useFormStore((state) => state.addForm);

  const [currentStep, setCurrentStep] = useState(1);
  const [uploadTab, setUploadTab] = useState("file"); // "file" | "paste"

  // Step 1: Upload state
  const [selectedFile, setSelectedFile] = useState(null);
  const [pastedText, setPastedText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  // Step 2 & 3: Questions state
  const [questions, setQuestions] = useState([]);
  const [documentMetadata, setDocumentMetadata] = useState(null);

  // Dialog for correction on top of Step 2
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [editingIndex, setEditingIndex] = useState(null);
  const [isCorrectionOpen, setIsCorrectionOpen] = useState(false);

  // Step 4: Finalize state
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formCategory, setFormCategory] = useState("Quiz & Assessment");
  const [enableAnswerKey, setEnableAnswerKey] = useState(true);
  const [allowAnonymous, setAllowAnonymous] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [createdFormResult, setCreatedFormResult] = useState(null);

  const getBasePath = () => `/forms`;

  const handleOpenChange = (val) => {
    if (!val) {
      if (!isSaving) {
        setTimeout(() => {
          setCurrentStep(1);
          setSelectedFile(null);
          setPastedText("");
          setQuestions([]);
          setCreatedFormResult(null);
        }, 200);
      }
    }
    onOpenChange(val);
  };

  const handleFileDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer?.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelected = (file) => {
    const validExtensions = ["pdf", "docx", "doc", "xlsx", "xls", "csv", "txt", "md"];
    const ext = (file.name.split(".").pop() || "").toLowerCase();

    if (!validExtensions.includes(ext)) {
      toast.error(`Unsupported file type (.${ext}). Please upload a PDF, Word DOCX, Excel, or Text file.`);
      return;
    }

    setSelectedFile(file);
    const cleanTitle = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ");
    setFormTitle(cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1));
  };

  const handleExtractQuestions = async () => {
    if (uploadTab === "file" && !selectedFile) {
      toast.error("Please select a document first");
      return;
    }
    if (uploadTab === "paste" && !pastedText.trim()) {
      toast.error("Please paste question text first");
      return;
    }

    setIsProcessing(true);
    try {
      const result = await parseDocumentToForm({
        file: uploadTab === "file" ? selectedFile : undefined,
        text: uploadTab === "paste" ? pastedText : undefined,
      });

      if (!result.questions || result.questions.length === 0) {
        toast.error("No questions could be detected. Please check the document format.");
        setIsProcessing(false);
        return;
      }

      setQuestions(result.questions);
      setDocumentMetadata(result.metadata);

      if (!formTitle) {
        setFormTitle(
          uploadTab === "file" && selectedFile
            ? selectedFile.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ")
            : "Imported Form"
        );
      }

      toast.success(`${result.questions.length} questions extracted`);
      setCurrentStep(2);
    } catch (error) {
      console.error("Document parsing error:", error);
      toast.error(error.message || "Failed to process document");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleOpenCorrection = (q, index) => {
    setEditingQuestion(q);
    setEditingIndex(index);
    setIsCorrectionOpen(true);
  };

  const handleSaveCorrection = (updatedQuestion) => {
    if (editingIndex !== null) {
      setQuestions((prev) => {
        const next = [...prev];
        next[editingIndex] = updatedQuestion;
        return next;
      });
      toast.success(`Question updated`);
    }
  };

  const handleDeleteQuestion = (index) => {
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddQuestionManually = () => {
    const newQ = {
      id: `field_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      label: "Untitled Question",
      type: "radio",
      options: ["Option 1", "Option 2"],
      correctAnswer: "Option 1",
      points: 1,
      explanation: "",
      required: true,
      validation: {},
    };
    const nextList = [...questions, newQ];
    setQuestions(nextList);
    handleOpenCorrection(newQ, nextList.length - 1);
  };

  const moveQuestion = (index, direction) => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= questions.length) return;

    setQuestions((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, item);
      return copy;
    });
  };

  const handleAddSectionSeparator = () => {
    const separator = {
      id: `field_separator_${Date.now()}`,
      label: "New Section",
      type: "separator",
      description: "",
      required: false,
    };
    setQuestions([...questions, separator]);
  };

  const handleBulkPoints = (points) => {
    setQuestions((prev) =>
      prev.map((q) => (q.type === "separator" ? q : { ...q, points: Number(points) || 1 }))
    );
    toast.success(`Set ${points} pt per question`);
  };

  const handleBulkRequired = (req) => {
    setQuestions((prev) =>
      prev.map((q) => (q.type === "separator" ? q : { ...q, required: req }))
    );
    toast.success(req ? "All questions set as required" : "All questions optional");
  };

  const handleCreateForm = async () => {
    if (!formTitle.trim()) {
      toast.error("Please enter a form title");
      return;
    }
    if (questions.length === 0) {
      toast.error("Please add at least one question");
      return;
    }
    // if (!schoolId) {
    //   toast.error("User not associated with a school. Please contact support.");
    //   return;
    // }

    setIsSaving(true);
    try {
      const formPayload = {
        title: formTitle.trim(),
        name: formTitle.trim(),
        description: (formDescription || "").trim(),
        purpose: formCategory,
        fields: questions,
        settings: {
          allowAnonymous,
          submitConfirmation: "Thank you for your submission!",
          enableAnswerKey,
          isQuizMode: enableAnswerKey,
          sourceDocument: documentMetadata?.filename || "Imported Document",
          importedAt: new Date().toISOString(),
        },
        status: "draft",
        createdBy: user?.uid || "anonymous",
      };

      const created = await formService.createForm(formPayload);
      addForm(created);
      setCreatedFormResult(created);
      toast.success("Form created successfully");

      if (onFormCreated) {
        onFormCreated(created);
      }
    } catch (error) {
      console.error("Form creation error:", error);
      toast.error(error.message || "Failed to create form");
    } finally {
      setIsSaving(false);
    }
  };

  const questionsStats = useMemo(() => {
    const nonSeparators = questions.filter((q) => q.type !== "separator");
    const withAnswers = nonSeparators.filter(
      (q) => q.correctAnswer && (Array.isArray(q.correctAnswer) ? q.correctAnswer.length > 0 : String(q.correctAnswer).trim() !== "")
    );
    const totalPoints = nonSeparators.reduce((sum, q) => sum + (Number(q.points) || 0), 0);
    return {
      total: nonSeparators.length,
      withAnswers: withAnswers.length,
      totalPoints,
    };
  }, [questions]);

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
          {/* Header */}
          <DialogHeader className="p-5 border-b pb-4">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-lg font-semibold flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  Import Questions from Document
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Upload a PDF, Word document, Excel spreadsheet, or paste questions with answer keys.
                </DialogDescription>
              </div>
            </div>

            {/* Clean Stepper Rail */}
            <div className="flex items-center gap-2 pt-3 border-t mt-3">
              {STEPS.map((s, idx) => {
                const isActive = s.id === currentStep;
                const isCompleted = s.id < currentStep;
                return (
                  <React.Fragment key={s.id}>
                    <div className="flex items-center gap-1.5 text-xs">
                      <span
                        className={`h-5 w-5 rounded-full flex items-center justify-center font-medium text-[11px] ${
                          isActive
                            ? "bg-primary text-primary-foreground font-semibold"
                            : isCompleted
                            ? "bg-muted text-foreground"
                            : "bg-muted/40 text-muted-foreground"
                        }`}
                      >
                        {isCompleted ? <Check className="h-3 w-3" /> : s.id}
                      </span>
                      <span
                        className={`font-medium ${
                          isActive
                            ? "text-foreground font-semibold"
                            : isCompleted
                            ? "text-muted-foreground"
                            : "text-muted-foreground/60"
                        }`}
                      >
                        {s.label}
                      </span>
                    </div>
                    {idx < STEPS.length - 1 && (
                      <span className="text-muted-foreground/30 text-xs px-1">›</span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </DialogHeader>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {/* ================= STEP 1: UPLOAD ================= */}
            {currentStep === 1 && (
              <div className="space-y-5 max-w-2xl mx-auto">
                <Tabs value={uploadTab} onValueChange={setUploadTab} className="w-full">
                  <TabsList className="grid grid-cols-2 w-full h-9">
                    <TabsTrigger value="file" className="text-xs gap-1.5">
                      <FileUp className="h-3.5 w-3.5" /> Upload file
                    </TabsTrigger>
                    <TabsTrigger value="paste" className="text-xs gap-1.5">
                      <FileText className="h-3.5 w-3.5" /> Paste questions
                    </TabsTrigger>
                  </TabsList>

                  {/* File Upload Tab */}
                  <TabsContent value="file" className="space-y-4 pt-4">
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOver(true);
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={handleFileDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                        dragOver
                          ? "border-primary bg-muted/40"
                          : selectedFile
                          ? "border-border bg-muted/20"
                          : "border-border hover:border-foreground/30 hover:bg-muted/10"
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.docx,.doc,.xlsx,.xls,.csv,.txt,.md"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            handleFileSelected(e.target.files[0]);
                          }
                        }}
                      />

                      {selectedFile ? (
                        <div className="space-y-2">
                          <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center mx-auto text-foreground">
                            <Check className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="font-medium text-sm text-foreground">
                              {selectedFile.name}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {(selectedFile.size / 1024).toFixed(1)} KB • Click to choose a different file
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="h-10 w-10 rounded-full bg-muted/50 flex items-center justify-center mx-auto text-muted-foreground">
                            <FileUp className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="font-medium text-sm text-foreground">
                              Click or drag and drop your document
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Supports readable PDF, Word (.docx), Excel (.xlsx, .csv), and Text files
                            </p>
                          </div>
                          <div className="flex items-center justify-center gap-1.5 pt-2">
                            {["PDF", "DOCX", "XLSX", "CSV", "TXT"].map((ext) => (
                              <Badge key={ext} variant="secondary" className="text-[10px] font-mono px-1.5 py-0">
                                {ext}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground text-center">
                      Tip: Formats with numbered questions (e.g. <code>1.</code>, <code>Q1:</code>) and answer keys (e.g. <code>Answer: B</code>, <code>Ans: Paris</code>) will automatically map to options and answer keys.
                    </p>
                  </TabsContent>

                  {/* Paste Text Tab */}
                  <TabsContent value="paste" className="space-y-3 pt-4">
                    <Label className="text-xs font-medium text-foreground">
                      Paste question text
                    </Label>
                    <Textarea
                      value={pastedText}
                      onChange={(e) => setPastedText(e.target.value)}
                      placeholder={`1. What is the capital of France?
A) London
B) Paris
C) Berlin
D) Madrid
Answer: B

2. Name the planet known as the Red Planet.
Ans: Mars (1 mark)

3. Briefly explain the water cycle.`}
                      rows={12}
                      className="font-mono text-xs focus-visible:ring-1 focus-visible:ring-ring"
                    />
                  </TabsContent>
                </Tabs>
              </div>
            )}

            {/* ================= STEP 2: REVIEW & EDIT ================= */}
            {currentStep === 2 && (
              <div className="space-y-4">
                {/* Stats Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 bg-muted/30 rounded-lg border text-xs">
                  <div className="flex items-center gap-4 text-muted-foreground">
                    <div>
                      Questions: <strong className="text-foreground">{questionsStats.total}</strong>
                    </div>
                    <div>
                      Answer keys: <strong className="text-foreground">{questionsStats.withAnswers}</strong>
                    </div>
                    <div>
                      Total points: <strong className="text-foreground">{questionsStats.totalPoints}</strong>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddQuestionManually}
                    className="h-7 text-xs gap-1"
                  >
                    <Plus className="h-3 w-3" /> Add question
                  </Button>
                </div>

                {/* Questions Review List */}
                <div className="space-y-2.5">
                  {questions.map((q, idx) => {
                    if (q.type === "separator") {
                      return (
                        <div key={q.id || idx} className="py-2 px-3 bg-muted/40 rounded-lg border text-xs font-semibold text-foreground flex items-center justify-between">
                          <span>Section: {q.label}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteQuestion(idx)}
                            className="h-6 w-6 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={q.id || idx}
                        className="p-3.5 bg-card rounded-lg border hover:border-border/80 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            <span className="text-xs font-mono font-medium text-muted-foreground w-5 shrink-0 mt-0.5">
                              {idx + 1}.
                            </span>
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-xs font-semibold text-foreground">
                                  {q.label}
                                </p>
                                {q.required && (
                                  <span className="text-[11px] text-destructive font-bold" title="Required">*</span>
                                )}
                              </div>

                              {/* Options preview for choice fields */}
                              {Array.isArray(q.options) && q.options.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-0.5">
                                  {q.options.map((opt, oIdx) => {
                                    const isCorrect = Array.isArray(q.correctAnswer)
                                      ? q.correctAnswer.includes(opt)
                                      : q.correctAnswer === opt;
                                    return (
                                      <div
                                        key={oIdx}
                                        className={`text-xs px-2 py-0.5 rounded border flex items-center justify-between ${
                                          isCorrect
                                            ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-medium"
                                            : "bg-muted/30 border-border text-muted-foreground"
                                        }`}
                                      >
                                        <span className="truncate">{opt}</span>
                                        {isCorrect && (
                                          <Check className="h-3 w-3 text-emerald-600 shrink-0 ml-1" />
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {/* Answer key for non-choice fields */}
                              {!["radio", "checkbox", "select"].includes(q.type) && q.correctAnswer && (
                                <p className="text-xs text-muted-foreground pt-0.5">
                                  Answer key: <span className="font-medium text-foreground">{String(q.correctAnswer)}</span>
                                </p>
                              )}

                              {q.explanation && (
                                <p className="text-[11px] text-muted-foreground italic">
                                  Note: {q.explanation}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Right Controls */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Badge variant="secondary" className="text-[10px] font-normal capitalize">
                              {q.type}
                            </Badge>
                            <span className="text-[11px] text-muted-foreground px-1">
                              {q.points || 1} pt{q.points !== 1 ? "s" : ""}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenCorrection(q, idx)}
                              className="h-7 text-xs px-2 gap-1"
                            >
                              <SlidersHorizontal className="h-3 w-3" /> Edit
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteQuestion(idx)}
                              className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ================= STEP 3: ARRANGE ================= */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2 bg-muted/30 rounded-lg border text-xs">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddSectionSeparator}
                    className="h-7 text-xs gap-1"
                  >
                    <Layers className="h-3 w-3" /> Add section divider
                  </Button>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleBulkRequired(true)}
                      className="h-6 text-xs text-muted-foreground hover:text-foreground"
                    >
                      Make all required
                    </Button>
                    <span className="text-border">|</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleBulkPoints(1)}
                      className="h-6 text-xs text-muted-foreground hover:text-foreground"
                    >
                      Set 1 point each
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {questions.map((q, idx) => {
                    const isSeparator = q.type === "separator";
                    return (
                      <div
                        key={q.id || idx}
                        className={`p-2.5 rounded-lg border flex items-center justify-between gap-2.5 ${
                          isSeparator ? "bg-muted/50 border-border" : "bg-card border-border"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="text-xs text-muted-foreground font-mono w-5 text-right shrink-0">
                            {idx + 1}.
                          </span>
                          {isSeparator ? (
                            <div className="flex-1">
                              <Input
                                value={q.label}
                                onChange={(e) => {
                                  const text = e.target.value;
                                  setQuestions((prev) =>
                                    prev.map((item, i) => (i === idx ? { ...item, label: text } : item))
                                  );
                                }}
                                placeholder="Section title"
                                className="h-7 text-xs font-semibold bg-transparent border-0 rounded-none px-0"
                              />
                            </div>
                          ) : (
                            <div className="min-w-0 flex-1 truncate">
                              <p className="text-xs font-medium text-foreground truncate">
                                {q.label}
                              </p>
                              <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                                <span className="capitalize">{q.type}</span>
                                {q.correctAnswer && <span>• Key: {String(q.correctAnswer)}</span>}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={idx === 0}
                            onClick={() => moveQuestion(idx, "up")}
                            className="h-6 w-6 text-muted-foreground"
                            title="Move up"
                          >
                            <MoveUp className="h-3 w-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={idx === questions.length - 1}
                            onClick={() => moveQuestion(idx, "down")}
                            className="h-6 w-6 text-muted-foreground"
                            title="Move down"
                          >
                            <MoveDown className="h-3 w-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteQuestion(idx)}
                            className="h-6 w-6 text-muted-foreground hover:text-destructive"
                            title="Remove"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ================= STEP 4: CREATE FORM ================= */}
            {currentStep === 4 && (
              <div className="space-y-5 max-w-xl mx-auto">
                {createdFormResult ? (
                  <div className="text-center py-8 space-y-4">
                    <div className="h-12 w-12 bg-muted text-foreground rounded-full flex items-center justify-center mx-auto">
                      <Check className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-foreground">
                        Form Created
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        "{createdFormResult.title}" has been saved with {questionsStats.total} questions.
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-2 pt-2">
                      <Button
                        type="button"
                        onClick={() => {
                          handleOpenChange(false);
                          navigate(`${getBasePath()}/builder/${createdFormResult.id}`, {
                            state: { formData: createdFormResult },
                          });
                        }}
                        className="text-xs h-8"
                      >
                        Open Form Builder
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleOpenChange(false)}
                        className="text-xs h-8"
                      >
                        Close
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium text-foreground">
                        Form title *
                      </Label>
                      <Input
                        value={formTitle}
                        onChange={(e) => setFormTitle(e.target.value)}
                        placeholder="e.g. Science Chapter 4 Quiz"
                        className="text-xs h-9"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium text-foreground">
                        Description / Instructions (optional)
                      </Label>
                      <Textarea
                        value={formDescription}
                        onChange={(e) => setFormDescription(e.target.value)}
                        placeholder="Instructions for respondents..."
                        rows={3}
                        className="text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-foreground">
                          Category
                        </Label>
                        <Select value={formCategory} onValueChange={setFormCategory}>
                          <SelectTrigger className="text-xs h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Quiz & Assessment" className="text-xs">Quiz & Assessment</SelectItem>
                            <SelectItem value="Exam / Test" className="text-xs">Exam / Test</SelectItem>
                            <SelectItem value="Homework / Assignment" className="text-xs">Homework / Assignment</SelectItem>
                            <SelectItem value="Survey & Feedback" className="text-xs">Survey & Feedback</SelectItem>
                            <SelectItem value="General" className="text-xs">General</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-foreground">
                          Scoring
                        </Label>
                        <div className="h-8 px-2.5 rounded-md border bg-muted/20 text-xs flex items-center text-muted-foreground font-medium">
                          {questionsStats.totalPoints} total points ({questionsStats.total} questions)
                        </div>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-lg border bg-muted/10 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-medium text-foreground">
                            Enable answer key & scoring
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Automatically check submissions and compare against expected answers
                          </p>
                        </div>
                        <Switch checked={enableAnswerKey} onCheckedChange={setEnableAnswerKey} />
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t">
                        <div>
                          <p className="text-xs font-medium text-foreground">
                            Allow anonymous responses
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Respondents can submit without logging in
                          </p>
                        </div>
                        <Switch checked={allowAnonymous} onCheckedChange={setAllowAnonymous} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Controls */}
          {!createdFormResult && (
            <DialogFooter className="p-4 border-t flex items-center justify-between gap-2 bg-muted/10">
              <div className="flex items-center gap-2">
                {currentStep > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentStep((s) => s - 1)}
                    className="text-xs gap-1"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Back
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleOpenChange(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>

                {currentStep === 1 && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleExtractQuestions}
                    disabled={isProcessing || (uploadTab === "file" ? !selectedFile : !pastedText.trim())}
                    className="text-xs gap-1.5"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Extracting...
                      </>
                    ) : (
                      <>
                        Continue <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </Button>
                )}

                {(currentStep === 2 || currentStep === 3) && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setCurrentStep((s) => s + 1)}
                    disabled={questions.length === 0}
                    className="text-xs gap-1.5"
                  >
                    Continue <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}

                {currentStep === 4 && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleCreateForm}
                    disabled={isSaving || !formTitle.trim() || questions.length === 0}
                    className="text-xs gap-1.5"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Create form"
                    )}
                  </Button>
                )}
              </div>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      {/* Question Details / Correction Dialog */}
      <CorrectQuestionDialog
        open={isCorrectionOpen}
        onOpenChange={setIsCorrectionOpen}
        question={editingQuestion}
        questionIndex={editingIndex}
        onSave={handleSaveCorrection}
      />
    </>
  );
}

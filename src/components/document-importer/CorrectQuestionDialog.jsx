import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Trash2,
  CheckCircle2,
  SlidersHorizontal,
  Award,
  Type,
  FileText,
  List,
  CheckSquare,
  Hash,
  Calendar,
} from "lucide-react";

const QUESTION_TYPES = [
  { id: "radio", label: "Multiple Choice (Single)", icon: CheckCircle2 },
  { id: "checkbox", label: "Checkboxes (Multiple Select)", icon: CheckSquare },
  { id: "select", label: "Dropdown Select", icon: List },
  { id: "text", label: "Short Answer", icon: Type },
  { id: "textarea", label: "Paragraph / Essay", icon: FileText },
  { id: "number", label: "Number", icon: Hash },
  { id: "date", label: "Date", icon: Calendar },
];

export default function CorrectQuestionDialog({
  isOpen,
  onClose,
  question,
  onSave,
}) {
  const [formData, setFormData] = useState(null);

  useEffect(() => {
    if (question) {
      setFormData({
        ...question,
        options: Array.isArray(question.options) ? [...question.options] : [],
        correctAnswer: question.correctAnswer || "",
        points: question.points != null ? question.points : 1,
        explanation: question.explanation || "",
        required: question.required ?? true,
      });
    } else {
      setFormData(null);
    }
  }, [question, isOpen]);

  if (!formData) return null;

  const isChoiceType = ["radio", "checkbox", "select"].includes(formData.type);

  const handleTypeChange = (newType) => {
    let updatedOptions = formData.options || [];
    if (["radio", "checkbox", "select"].includes(newType) && updatedOptions.length === 0) {
      updatedOptions = ["Option 1", "Option 2"];
    }
    setFormData((prev) => ({
      ...prev,
      type: newType,
      options: updatedOptions,
      correctAnswer: newType === "checkbox" && !Array.isArray(prev.correctAnswer) ? (prev.correctAnswer ? [prev.correctAnswer] : []) : prev.correctAnswer,
    }));
  };

  const handleOptionChange = (idx, value) => {
    const oldOptionValue = formData.options[idx];
    const newOptions = [...formData.options];
    newOptions[idx] = value;

    // Update correctAnswer if it was pointing to old option string
    let newCorrectAnswer = formData.correctAnswer;
    if (formData.type === "checkbox" && Array.isArray(newCorrectAnswer)) {
      newCorrectAnswer = newCorrectAnswer.map((ans) => (ans === oldOptionValue ? value : ans));
    } else if (newCorrectAnswer === oldOptionValue) {
      newCorrectAnswer = value;
    }

    setFormData((prev) => ({
      ...prev,
      options: newOptions,
      correctAnswer: newCorrectAnswer,
    }));
  };

  const handleAddOption = () => {
    const nextNum = formData.options.length + 1;
    setFormData((prev) => ({
      ...prev,
      options: [...prev.options, `Option ${nextNum}`],
    }));
  };

  const handleRemoveOption = (idx) => {
    const removedValue = formData.options[idx];
    const newOptions = formData.options.filter((_, i) => i !== idx);

    let newCorrect = formData.correctAnswer;
    if (Array.isArray(newCorrect)) {
      newCorrect = newCorrect.filter((ans) => ans !== removedValue);
    } else if (newCorrect === removedValue) {
      newCorrect = "";
    }

    setFormData((prev) => ({
      ...prev,
      options: newOptions,
      correctAnswer: newCorrect,
    }));
  };

  const handleToggleCorrectOption = (optValue) => {
    if (formData.type === "checkbox") {
      const currentList = Array.isArray(formData.correctAnswer)
        ? [...formData.correctAnswer]
        : formData.correctAnswer
        ? [formData.correctAnswer]
        : [];
      
      const exists = currentList.includes(optValue);
      const updated = exists ? currentList.filter((v) => v !== optValue) : [...currentList, optValue];
      setFormData((prev) => ({ ...prev, correctAnswer: updated }));
    } else {
      // Single select
      setFormData((prev) => ({
        ...prev,
        correctAnswer: prev.correctAnswer === optValue ? "" : optValue,
      }));
    }
  };

  const handleSave = () => {
    onSave({
      ...formData,
      options: isChoiceType ? formData.options.filter(Boolean) : undefined,
    });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-6 overflow-hidden">
        <DialogHeader className="border-b pb-3">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <span className="p-1 rounded-md bg-muted text-muted-foreground">
                <SlidersHorizontal className="h-4 w-4" />
              </span>
              Edit Question
            </DialogTitle>
            <Badge variant="outline" className="text-xs font-mono font-normal">
              Confidence {Math.round((formData.confidence || 0.9) * 100)}%
            </Badge>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            Configure question prompt, response type, options, and answer key.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 py-2 pr-1">
          {/* Question Text */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-gray-700 dark:text-gray-300">
              Question Prompt / Title <span className="text-red-500">*</span>
            </Label>
            <Textarea
              value={formData.label || ""}
              onChange={(e) => setFormData({ ...formData, label: e.target.value })}
              placeholder="e.g. What is the capital of France?"
              className="min-h-[70px] text-sm resize-none"
            />
          </div>

          {/* Type Selector & Points */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                Question Type
              </Label>
              <Select value={formData.type || "text"} onValueChange={handleTypeChange}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {QUESTION_TYPES.map((t) => (
                    <SelectItem key={t.id} value={t.id} className="text-xs">
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1">
                <Award className="h-3.5 w-3.5 text-amber-500" /> Points / Marks
              </Label>
              <Input
                type="number"
                min="0"
                step="0.5"
                value={formData.points ?? 1}
                onChange={(e) => setFormData({ ...formData, points: parseFloat(e.target.value) || 0 })}
                className="h-9 text-xs"
              />
            </div>
          </div>

          {/* Options & Answer Key Configuration */}
          {isChoiceType ? (
            <div className="space-y-2.5 p-3.5 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-200/80 dark:border-gray-700/80">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    Choices & Answer Key
                  </h4>
                  <p className="text-[11px] text-gray-500">
                    Click the checkmark icon to designate the correct answer(s).
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleAddOption}
                  className="h-7 text-xs gap-1 border-dashed"
                >
                  <Plus className="h-3 w-3" /> Add Choice
                </Button>
              </div>

              <div className="space-y-2 mt-2">
                {formData.options.map((opt, idx) => {
                  const isCorrect = Array.isArray(formData.correctAnswer)
                    ? formData.correctAnswer.includes(opt)
                    : formData.correctAnswer === opt;

                  return (
                    <div
                      key={idx}
                      className={`flex items-center gap-2 p-1.5 rounded-lg border transition-all ${
                        isCorrect
                          ? "border-emerald-500/80 bg-emerald-50/50 dark:bg-emerald-950/20 shadow-2xs"
                          : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                      }`}
                    >
                      {/* Correct answer toggle button */}
                      <button
                        type="button"
                        onClick={() => handleToggleCorrectOption(opt)}
                        title={isCorrect ? "Marked as correct answer (click to unset)" : "Click to mark as correct answer"}
                        className={`p-1.5 rounded-md transition-colors ${
                          isCorrect
                            ? "bg-emerald-600 text-white"
                            : "bg-gray-100 hover:bg-emerald-100 text-gray-400 hover:text-emerald-700 dark:bg-gray-700"
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>

                      {/* Option text input */}
                      <Input
                        value={opt}
                        onChange={(e) => handleOptionChange(idx, e.target.value)}
                        placeholder={`Option ${idx + 1}`}
                        className="h-8 text-xs border-0 focus-visible:ring-1 flex-1 bg-transparent"
                      />

                      {/* Remove Option */}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveOption(idx)}
                        disabled={formData.options.length <= 1}
                        className="h-7 w-7 text-gray-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  );
                })}
              </div>

              {/* Status summary of answer key */}
              <div className="pt-1 text-[11px] flex items-center justify-between text-gray-500">
                <span>
                  Correct Answer:{" "}
                  {Array.isArray(formData.correctAnswer)
                    ? formData.correctAnswer.join(", ") || "None selected"
                    : formData.correctAnswer || "None selected"}
                </span>
                {(!formData.correctAnswer || (Array.isArray(formData.correctAnswer) && formData.correctAnswer.length === 0)) && (
                  <span className="text-amber-600 dark:text-amber-400 font-medium">
                    (No answer marked yet)
                  </span>
                )}
              </div>
            </div>
          ) : (
            /* Non-choice Expected Answer */
            <div className="space-y-1.5 p-3.5 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-200/80 dark:border-gray-700/80">
              <Label className="text-xs font-semibold text-gray-900 dark:text-gray-100 flex items-center justify-between">
                <span>Expected / Reference Answer (Answer Key)</span>
                <span className="text-[10px] font-normal text-gray-500">
                  Used to evaluate and compare respondent submissions
                </span>
              </Label>
              {formData.type === "textarea" ? (
                <Textarea
                  value={formData.correctAnswer || ""}
                  onChange={(e) => setFormData({ ...formData, correctAnswer: e.target.value })}
                  placeholder="Sample answer, key points, or evaluation rubric for essay/paragraph..."
                  className="min-h-[60px] text-xs resize-none"
                />
              ) : (
                <Input
                  value={formData.correctAnswer || ""}
                  onChange={(e) => setFormData({ ...formData, correctAnswer: e.target.value })}
                  placeholder="e.g. Paris, 42, True"
                  className="h-8 text-xs"
                />
              )}
            </div>
          )}

          {/* Explanation / Feedback */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-gray-700 dark:text-gray-300">
              Explanation / Solution Note (Optional)
            </Label>
            <Input
              value={formData.explanation || ""}
              onChange={(e) => setFormData({ ...formData, explanation: e.target.value })}
              placeholder="e.g. Paris is the capital and largest city of France."
              className="h-8 text-xs"
            />
          </div>

          {/* Required toggle */}
          <div className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-800/40 rounded-lg border">
            <div>
              <p className="text-xs font-medium text-gray-800 dark:text-gray-200">Required Response</p>
              <p className="text-[10px] text-gray-500">Respondents cannot submit without answering</p>
            </div>
            <Switch
              checked={!!formData.required}
              onCheckedChange={(checked) => setFormData({ ...formData, required: checked })}
            />
          </div>
        </div>

        <DialogFooter className="border-t pt-3 flex items-center justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose} className="text-xs">
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={!formData.label?.trim()}
            className="text-xs"
          >
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

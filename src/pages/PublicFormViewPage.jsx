import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/lib/toast";
import {
  CheckCircle,
  FileText,
  Upload,
  Send,
  RefreshCw,
  Sun,
  Moon,
  AlertCircle,
  LogIn,
  LogOut,
  Sparkles,
  Plus,
  Trash2,
} from "lucide-react";
import formService from "@/services/formService";
import { useAuthStore } from "@/stores/authStore";

export default function PublicFormViewPage({ previewForm = null }) {
  const { formId } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const [form, setForm] = useState(previewForm);
  const [formData, setFormData] = useState({});
  const [files, setFiles] = useState({});
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(!previewForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isDraftInitialized, setIsDraftInitialized] = useState(false);
  const [hasSavedDraft, setHasSavedDraft] = useState(false);

  const draftStorageKey = !previewForm && formId ? `my_forms_draft_${formId}` : null;

  // Theme toggle
  const [theme, setTheme] = useState(() => {
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
  });

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  useEffect(() => {
    if (previewForm) {
      setForm(previewForm);
      return;
    }

    const fetchForm = async () => {
      setIsLoading(true);
      try {
        const loaded = await formService.getFormById(formId);
        if (!loaded) {
          toast.error("Form not found or has been closed");
          return;
        }
        setForm(loaded);
      } catch (err) {
        toast.error("Error loading form: " + err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchForm();
  }, [formId, previewForm]);

  const sanitizeDraftData = (data, formFields = []) => {
    const fileFieldIds = new Set(
      formFields
        .filter((f) => f.type === "file" || f.type === "image")
        .map((f) => f.id)
    );
    const cleaned = {};
    Object.entries(data || {}).forEach(([key, val]) => {
      if (fileFieldIds.has(key)) return;
      if (val !== undefined && val !== null && val !== "") {
        cleaned[key] = val;
      }
    });
    return cleaned;
  };

  // Restore saved draft from localStorage once form is loaded
  useEffect(() => {
    if (!draftStorageKey || !form) {
      setIsDraftInitialized(true);
      return;
    }

    try {
      const raw = localStorage.getItem(draftStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const restored = sanitizeDraftData(parsed, form.fields || []);
          if (Object.keys(restored).length > 0) {
            setFormData(restored);
            setHasSavedDraft(true);
            toast.info("Restored your saved draft");
          }
        }
      }
    } catch {
      // Ignore malformed draft in localStorage
    } finally {
      setIsDraftInitialized(true);
    }
  }, [draftStorageKey, form?.id]);

  // Auto-save formData to localStorage
  useEffect(() => {
    if (!isDraftInitialized || !draftStorageKey || !form || submitted) return;

    try {
      const toSave = sanitizeDraftData(formData, form.fields || []);
      if (Object.keys(toSave).length > 0) {
        localStorage.setItem(draftStorageKey, JSON.stringify(toSave));
        setHasSavedDraft(true);
      } else {
        localStorage.removeItem(draftStorageKey);
        setHasSavedDraft(false);
      }
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, [formData, isDraftInitialized, draftStorageKey, form, submitted]);

  const handleClearDraft = () => {
    if (draftStorageKey) {
      try {
        localStorage.removeItem(draftStorageKey);
      } catch {
        // Ignore storage errors
      }
    }
    setFormData({});
    setFiles({});
    setErrors({});
    setHasSavedDraft(false);
    toast.info("Draft cleared");
  };

  const handleInputChange = (fieldId, value) => {
    setFormData((prev) => ({ ...prev, [fieldId]: value }));
    if (errors[fieldId]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[fieldId];
        return copy;
      });
    }
  };

  const handleCheckboxChange = (fieldId, option, isChecked) => {
    const current = Array.isArray(formData[fieldId]) ? [...formData[fieldId]] : [];
    if (isChecked) {
      if (!current.includes(option)) current.push(option);
    } else {
      const idx = current.indexOf(option);
      if (idx > -1) current.splice(idx, 1);
    }
    handleInputChange(fieldId, current);
  };

  const handleFileUpload = (fieldId, file) => {
    if (!file) return;
    setFiles((prev) => ({ ...prev, [fieldId]: file }));
    handleInputChange(fieldId, file.name);
  };

  const hasScalarValue = (val) => {
    if (val === undefined || val === null) return false;
    if (typeof val === "string") return val.trim() !== "";
    if (Array.isArray(val)) return val.length > 0;
    if (typeof val === "object") {
      return Object.values(val).some((v) => hasScalarValue(v));
    }
    return true;
  };

  const hasFieldValue = (field, val) => {
    if (field.type === "repeatableSection") {
      return Array.isArray(val) && val.some((entry) => hasScalarValue(entry));
    }
    return hasScalarValue(val);
  };

  const validate = () => {
    const newErrors = {};
    const fields = form?.fields || [];

    fields.forEach((field) => {
      if (field.type === "separator") return;

      const val = formData[field.id];
      if (field.required && !hasFieldValue(field, val)) {
        newErrors[field.id] = `${field.label || "This field"} is required`;
        return;
      }

      if (field.type === "repeatableSection" && Array.isArray(field.fields)) {
        const entries = Array.isArray(val) ? val : [];
        const requiredSubFields = field.fields.filter((sf) => sf.required);
        if (requiredSubFields.length > 0 && (field.required || entries.some((e) => hasScalarValue(e)))) {
          const hasMissingSub = (entries.length > 0 ? entries : [{}]).some((entry) =>
            requiredSubFields.some((sf) => !hasScalarValue(entry?.[sf.id]))
          );
          if (hasMissingSub) {
            newErrors[field.id] = `Please complete all required fields in ${field.label || "this section"}`;
          }
        }
      }
    });

    setErrors(newErrors);
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    const errorIds = Object.keys(validationErrors);
    if (errorIds.length > 0) {
      const labels = errorIds
        .map((id) => {
          const f = (form?.fields || []).find((item) => item.id === id);
          return f?.label || "Required question";
        })
        .slice(0, 2);
      const extra = errorIds.length > 2 ? ` (+${errorIds.length - 2} more)` : "";
      toast.error(`Please fill in: ${labels.join(", ")}${extra}`);

      const firstEl = document.querySelector(`[data-field-id="${errorIds[0]}"]`);
      if (firstEl) {
        firstEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    if (previewForm) {
      toast.info("This is a preview — responses are not saved.");
      setSubmitted(true);
      return;
    }

    setIsSubmitting(true);
    try {
      // Upload any attached files first
      const submissionData = { ...formData };
      for (const [fieldId, file] of Object.entries(files)) {
        try {
          const uploadRes = await formService.uploadFile(file, form.id, fieldId);
          submissionData[fieldId] = uploadRes.url;
          submissionData[`${fieldId}_meta`] = uploadRes;
        } catch (uploadErr) {
          console.warn("File upload failed, keeping file name:", uploadErr);
        }
      }

      await formService.submitResponse(form.id, submissionData);
      if (draftStorageKey) {
        try {
          localStorage.removeItem(draftStorageKey);
        } catch {
          // Ignore storage errors
        }
      }
      setHasSavedDraft(false);
      setSubmitted(true);
      toast.success("Response submitted successfully!");
      if (form.settings?.redirectUrl) {
        setTimeout(() => {
          window.location.href = form.settings.redirectUrl;
        }, 1500);
      }
    } catch (err) {
      toast.error("Failed to submit response: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading form...</p>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3 max-w-md mx-auto text-center px-4">
        <AlertCircle className="h-10 w-10 text-amber-500" />
        <h2 className="text-lg font-bold text-foreground">Form Not Found</h2>
        <p className="text-xs text-muted-foreground">
          This form is either private, draft, or does not exist. Please check the URL or contact the form owner.
        </p>
      </div>
    );
  }

  // Completion screen
  if (submitted) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <Card className="max-w-md w-full rounded-2xl border border-border/80 p-8 text-center bg-card shadow-xl space-y-4">
          <div className="h-16 w-16 mx-auto rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <CheckCircle className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Response Recorded</h2>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
              {form.settings?.submitConfirmation || "Thank you! Your response has been submitted successfully."}
            </p>
          </div>

          <div className="pt-4 border-t border-border/60">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setFormData({});
                setFiles({});
                setSubmitted(false);
              }}
              className="text-xs"
            >
              Submit Another Response
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const fields = form.fields || [];
  const formSettings = form.settings || {};

  return (
    <div
      className={`${previewForm ? "py-6" : "min-h-screen"} bg-background text-foreground flex flex-col`}
      style={{
        fontFamily:
          formSettings.fontFamily &&
          !formSettings.fontFamily.startsWith("font-") &&
          formSettings.fontFamily !== "default"
            ? formSettings.fontFamily
            : undefined,
      }}
    >
      {/* Top brand header (only on standalone public view, hidden in builder preview) */}
      {!previewForm && (
        <header className="border-b border-border/60 bg-card/60 backdrop-blur px-4 sm:px-8 py-3 flex items-center justify-between">
          <div
            className="flex items-center gap-2 cursor-pointer hover:opacity-90 transition-opacity"
            onClick={() => navigate("/forms")}
          >
            <div className="h-7 w-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold">
              <FileText className="h-4 w-4" />
            </div>
            <span className="text-xs font-semibold tracking-tight text-foreground">Forms Engine</span>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground"
              title="Toggle Theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            {/* Login / Profile button on Top Right */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-8 w-8 rounded-full p-0 ring-1 ring-border hover:ring-primary/40">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user?.photoURL} alt={user?.displayName || "User"} />
                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                        {(user?.displayName || user?.email || "U").charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel className="font-normal text-xs text-muted-foreground">
                    Signed in as
                    <p className="font-medium text-foreground truncate mt-0.5">{user?.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/forms")} className="cursor-pointer">
                    <FileText className="h-4 w-4 mr-2" />
                    <span>My Dashboard</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={async () => {
                      await logout();
                      toast.success("Signed out");
                    }}
                    className="text-destructive focus:text-destructive cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/login")}
                className="h-8 text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/5"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </Button>
            )}
          </div>
        </header>
      )}

      {/* Main form card */}
      <main className="flex-1 max-w-2xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* Form Title & Description Card */}
        <Card
          className="rounded-2xl border border-border/80 bg-card shadow-sm overflow-hidden"
          style={
            formSettings.headerBackground
              ? {
                  background: `linear-gradient(to bottom, rgba(0,0,0,.25), rgba(0,0,0,.45)), url(${formSettings.headerBackground}) center/cover`,
                  color: "#ffffff",
                }
              : formSettings.headerBackgroundColor && formSettings.headerBackgroundColor !== "#ffffff"
              ? {
                  backgroundColor: formSettings.headerBackgroundColor,
                  color: formSettings.headerTextColor || "#202124",
                }
              : undefined
          }
        >
          {!formSettings.headerBackground && (
            <div className="h-2.5 bg-gradient-to-r from-primary via-purple-500 to-indigo-500" />
          )}
          <CardHeader className="p-6">
            <CardTitle className="text-2xl font-bold tracking-tight">
              {form.title || form.name || "Untitled Form"}
            </CardTitle>
            {form.description && (
              <p className="text-xs opacity-85 leading-relaxed mt-2 whitespace-pre-line">
                {form.description}
              </p>
            )}
            <div className="pt-2 text-[11px] text-destructive font-medium">
              * Indicates required question
            </div>
          </CardHeader>
        </Card>

        {/* Progress Indicator */}
        {fields.filter((f) => f.type !== "separator").length > 0 && (() => {
          const answerable = fields.filter((f) => f.type !== "separator");
          const answered = answerable.filter((f) => hasFieldValue(f, formData[f.id])).length;
          const pct = Math.round((answered / answerable.length) * 100);
          return (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Completion Progress</span>
                <span>{answered} / {answerable.length} answered ({pct}%)</span>
              </div>
              <Progress value={pct} className="h-1.5" />
            </div>
          );
        })()}

        {/* Questions list */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {fields.map((field, index) => {
            if (field.type === "separator") {
              return (
                <div key={field.id} className="pt-4 pb-2 border-b border-border/80">
                  {field.label && <h3 className="text-base font-semibold text-foreground">{field.label}</h3>}
                  {field.description && <p className="text-xs text-muted-foreground mt-0.5">{field.description}</p>}
                </div>
              );
            }

            if (field.type === "repeatableSection") {
              const entries = Array.isArray(formData[field.id]) && formData[field.id].length > 0
                ? formData[field.id]
                : [{}];
              const subFields = field.fields || [];
              const sectionError = Boolean(errors[field.id]);
              return (
                <Card
                  key={field.id}
                  data-field-id={field.id}
                  className={`rounded-xl border bg-card p-5 space-y-4 transition-all ${
                    sectionError ? "border-destructive ring-1 ring-destructive/40" : "border-border/70"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-foreground flex items-center gap-1">
                        <span>{field.label || "Repeatable Section"}</span>
                        {field.required && <span className="text-destructive">*</span>}
                      </h3>
                      {field.description && <p className="text-xs text-muted-foreground mt-0.5">{field.description}</p>}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => handleInputChange(field.id, [...entries, {}])}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Entry
                    </Button>
                  </div>
                  <div className="space-y-3">
                    {entries.map((entry, entryIdx) => (
                      <div key={entryIdx} className="p-3 rounded-lg border border-border/60 bg-muted/20 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-muted-foreground">Entry #{entryIdx + 1}</span>
                          {entries.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-6 px-2 text-xs text-destructive hover:text-destructive"
                              onClick={() => {
                                const next = entries.filter((_, i) => i !== entryIdx);
                                handleInputChange(field.id, next);
                              }}
                            >
                              <Trash2 className="h-3 w-3 mr-1" />
                              Remove
                            </Button>
                          )}
                        </div>
                        {subFields.map((sf) => (
                          <div key={sf.id} className="space-y-1">
                            <Label className="text-xs font-medium flex items-center gap-1">
                              <span>{sf.label}</span>
                              {sf.required && <span className="text-destructive">*</span>}
                            </Label>
                            <Input
                              type={sf.type === "number" ? "number" : sf.type === "date" ? "date" : "text"}
                              placeholder={sf.placeholder || `Enter ${sf.label || "value"}...`}
                              value={entry[sf.id] || ""}
                              onChange={(e) => {
                                const next = entries.map((item, i) =>
                                  i === entryIdx ? { ...item, [sf.id]: e.target.value } : item
                                );
                                handleInputChange(field.id, next);
                              }}
                              className="text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                  {sectionError && (
                    <p className="text-[11px] text-destructive pt-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      <span>{errors[field.id]}</span>
                    </p>
                  )}
                </Card>
              );
            }

            const hasError = Boolean(errors[field.id]);

            return (
              <Card
                key={field.id}
                data-field-id={field.id}
                className={`rounded-xl border bg-card p-5 transition-all ${
                  hasError ? "border-destructive ring-1 ring-destructive/40" : "border-border/70"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Label className="text-sm font-semibold text-foreground flex items-center gap-1">
                      <span>{field.label || `Question ${index + 1}`}</span>
                      {field.required && <span className="text-destructive">*</span>}
                    </Label>
                  </div>

                  {field.description && (
                    <p className="text-xs text-muted-foreground">{field.description}</p>
                  )}

                  {/* Field inputs by type */}
                  <div className="pt-2">
                    {field.type === "textarea" ? (
                      <Textarea
                        placeholder={field.placeholder || "Your answer..."}
                        value={formData[field.id] || ""}
                        onChange={(e) => handleInputChange(field.id, e.target.value)}
                        rows={3}
                        className="text-xs"
                      />
                    ) : field.type === "select" ? (
                      <Select
                        value={formData[field.id] || ""}
                        onValueChange={(val) => handleInputChange(field.id, val)}
                      >
                        <SelectTrigger className="text-xs">
                          <SelectValue placeholder={field.placeholder || "Choose an option"} />
                        </SelectTrigger>
                        <SelectContent>
                          {(field.options || []).map((opt, i) => (
                            <SelectItem key={i} value={opt} className="text-xs">
                              {opt}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : field.type === "radio" || field.type === "yesNo" ? (
                      <RadioGroup
                        value={formData[field.id] || ""}
                        onValueChange={(val) => handleInputChange(field.id, val)}
                        className="space-y-2"
                      >
                        {(field.options && field.options.length > 0
                          ? field.options
                          : field.type === "yesNo"
                          ? ["Yes", "No"]
                          : []
                        ).map((opt, i) => (
                          <div key={i} className="flex items-center space-x-2">
                            <RadioGroupItem value={opt} id={`${field.id}_opt_${i}`} />
                            <Label htmlFor={`${field.id}_opt_${i}`} className="text-xs font-normal cursor-pointer">
                              {opt}
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    ) : field.type === "checkbox" || field.type === "multiselect" ? (
                      <div className="space-y-2">
                        {(field.options || []).map((opt, i) => {
                          const isChecked = Array.isArray(formData[field.id]) && formData[field.id].includes(opt);
                          return (
                            <div key={i} className="flex items-center space-x-2">
                              <Checkbox
                                id={`${field.id}_chk_${i}`}
                                checked={isChecked}
                                onCheckedChange={(chk) => handleCheckboxChange(field.id, opt, Boolean(chk))}
                              />
                              <Label htmlFor={`${field.id}_chk_${i}`} className="text-xs font-normal cursor-pointer">
                                {opt}
                              </Label>
                            </div>
                          );
                        })}
                      </div>
                    ) : field.type === "file" || field.type === "image" ? (
                      <div className="flex items-center gap-3">
                        <Input
                          type="file"
                          accept={field.type === "image" ? "image/*" : field.acceptedTypes || undefined}
                          onChange={(e) => handleFileUpload(field.id, e.target.files?.[0])}
                          className="text-xs cursor-pointer file:cursor-pointer"
                        />
                      </div>
                    ) : field.type === "rating" ? (
                      <div className="flex items-center gap-2">
                        {Array.from({ length: Number(field.maxRating) || 5 }, (_, idx) => idx + 1).map((star) => (
                          <button
                            type="button"
                            key={star}
                            onClick={() => handleInputChange(field.id, star)}
                            className="p-1 hover:scale-110 transition-transform"
                          >
                            <Sparkles
                              className={`h-6 w-6 ${
                                Number(formData[field.id]) >= star
                                  ? "text-amber-400 fill-amber-400"
                                  : "text-muted-foreground/40"
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    ) : field.type === "scale" ? (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {Array.from(
                            { length: (Number(field.max) || 10) - (Number(field.min) || 1) + 1 },
                            (_, idx) => (Number(field.min) || 1) + idx
                          ).map((val) => {
                            const selected = Number(formData[field.id]) === val;
                            return (
                              <button
                                type="button"
                                key={val}
                                onClick={() => handleInputChange(field.id, val)}
                                className={`h-8 w-8 rounded-md text-xs font-medium border transition-colors ${
                                  selected
                                    ? "bg-primary text-primary-foreground border-primary"
                                    : "bg-background hover:bg-muted border-border"
                                }`}
                              >
                                {val}
                              </button>
                            );
                          })}
                        </div>
                        {(field.minLabel || field.maxLabel) && (
                          <div className="flex justify-between text-[11px] text-muted-foreground">
                            <span>{field.minLabel}</span>
                            <span>{field.maxLabel}</span>
                          </div>
                        )}
                      </div>
                    ) : field.type === "address" ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(field.lines || ["Street", "City", "State", "Zip Code"]).map((lineLabel, i) => (
                          <Input
                            key={i}
                            placeholder={lineLabel}
                            value={(formData[field.id] && formData[field.id][lineLabel]) || ""}
                            onChange={(e) =>
                              handleInputChange(field.id, {
                                ...(typeof formData[field.id] === "object" ? formData[field.id] : {}),
                                [lineLabel]: e.target.value,
                              })
                            }
                            className={`text-xs ${i === 0 ? "sm:col-span-2" : ""}`}
                          />
                        ))}
                      </div>
                    ) : (
                      <Input
                        type={
                          field.type === "number"
                            ? "number"
                            : field.type === "date"
                            ? "date"
                            : field.type === "time"
                            ? "time"
                            : field.type === "datetime"
                            ? "datetime-local"
                            : field.type === "email"
                            ? "email"
                            : field.type === "url"
                            ? "url"
                            : field.type === "phone"
                            ? "tel"
                            : "text"
                        }
                        placeholder={field.placeholder || "Your answer..."}
                        value={formData[field.id] || ""}
                        onChange={(e) => handleInputChange(field.id, e.target.value)}
                        className="text-xs"
                      />
                    )}
                  </div>

                  {hasError && (
                    <p className="text-[11px] text-destructive pt-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      <span>{errors[field.id]}</span>
                    </p>
                  )}
                </div>
              </Card>
            );
          })}

          {/* Submit button bar */}
          <div className="flex flex-col items-stretch gap-3 pt-4 pb-12 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto shrink-0 gap-2 px-6 h-11 sm:h-10 shadow-md font-medium"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{isSubmitting ? "Submitting..." : "Submit Response"}</span>
              </Button>
              {hasSavedDraft && !previewForm && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClearDraft}
                  className="h-9 text-xs text-muted-foreground hover:text-destructive"
                >
                  Clear Draft
                </Button>
              )}
            </div>

            <div className="flex flex-col items-center sm:items-end gap-0.5 min-w-0">
              {hasSavedDraft && !previewForm && (
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  Draft saved locally
                </span>
              )}
              <span className="text-[11px] text-muted-foreground text-center sm:text-right">
                Never submit passwords through online forms.
              </span>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}

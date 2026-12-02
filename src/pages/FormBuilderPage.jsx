import React, { useState, useRef, useEffect } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/lib/toast";
import formService from "@/services/formService";
import { Spinner } from "@/components/ui/spinner";
import { useFormStore } from "@/stores/formStore";
import { useAuthStore } from "@/stores/authStore";
import {
  Plus,
  GripVertical,
  Trash2,
  Settings,
  Type,
  Mail,
  Hash,
  Calendar,
  FileText,
  Upload,
  CheckSquare,
  CheckCircle2,
  List,
  Phone,
  Eye,
  Save,
  ArrowLeft,
  Link,
  Share2,
  MapPin,
  Clock,
  Minus,
  Users,
  Star,
  Image,
  Globe,
  CalendarRange,
  Sliders,
  Copy,
  PanelLeftOpen,
  PanelLeftClose,
  ClipboardList,
} from "lucide-react";

import FieldConfigDialog from "@/components/builder/FieldConfigDialog";
import FormSettingsDialog from "@/components/builder/FormSettingsDialog";
import FormFieldRenderer from "@/components/builder/FormFieldRenderer";
import PublicFormViewPage from "@/pages/PublicFormViewPage";
import ShareFormDialog from "@/components/forms/ShareFormDialog";
import PublishAndExitFormModal from "@/components/builder/PublishAndExitFormModal";

// ====================================================================================
// Field Type Definitions
// ====================================================================================
const fieldTypes = [
  { id: "text", label: "Text Input", icon: Type, description: "Single line text field", iconColor: "text-blue-600" },
  { id: "textarea", label: "Text Area", icon: FileText, description: "Multi-line text field", iconColor: "text-green-600" },
  { id: "email", label: "Email", icon: Mail, description: "Email address field", iconColor: "text-purple-600" },
  { id: "phone", label: "Phone", icon: Phone, description: "Phone number field", iconColor: "text-orange-600" },
  { id: "number", label: "Number", icon: Hash, description: "Numeric input field", iconColor: "text-yellow-600" },
  { id: "date", label: "Date", icon: Calendar, description: "Date picker field", iconColor: "text-pink-600" },
  { id: "time", label: "Time", icon: Clock, description: "Time picker field", iconColor: "text-pink-600" },
  { id: "datetime", label: "Date & Time", icon: CalendarRange, description: "Date and time picker", iconColor: "text-pink-600" },
  { id: "select", label: "Dropdown", icon: List, description: "Single selection dropdown", iconColor: "text-indigo-600" },
  { id: "multiselect", label: "Multi-Select", icon: List, description: "Multiple selection dropdown", iconColor: "text-indigo-600" },
  { id: "checkbox", label: "Checkbox", icon: CheckSquare, description: "Multiple choice checkboxes", iconColor: "text-teal-600" },
  { id: "radio", label: "Radio Buttons", icon: CheckSquare, description: "Single choice radio buttons", iconColor: "text-cyan-600" },
  { id: "yesNo", label: "Yes / No", icon: CheckCircle2, description: "Single choice Yes or No", iconColor: "text-emerald-600" },
  { id: "rating", label: "Rating", icon: Star, description: "Star rating field", iconColor: "text-yellow-600" },
  { id: "scale", label: "Scale", icon: Sliders, description: "Linear scale (1-10)", iconColor: "text-yellow-600" },
  { id: "file", label: "File Upload", icon: Upload, description: "File upload field", iconColor: "text-red-600" },
  { id: "image", label: "Image Upload", icon: Image, description: "Image upload field", iconColor: "text-red-600" },
  { id: "address", label: "Address", icon: MapPin, description: "Address field with multiple lines", iconColor: "text-gray-600" },
  { id: "url", label: "Website URL", icon: Globe, description: "Website URL field", iconColor: "text-purple-600" },
  { id: "separator", label: "Separator", icon: Minus, description: "Horizontal line to separate sections", iconColor: "text-gray-600" },
];

const repeatableSectionType = {
  id: "repeatableSection",
  label: "Repeatable Block",
  description: "A group of fields that can be repeated by the user",
  icon: Plus,
  iconColor: "text-purple-600",
};

const allFieldTypes = [...fieldTypes, repeatableSectionType];

// Google Forms-style type labels for the per-question dropdown
const typeDropdownOptions = [
  { id: "text", label: "Short answer" },
  { id: "textarea", label: "Paragraph" },
  { id: "email", label: "Email" },
  { id: "number", label: "Number" },
  { id: "radio", label: "Multiple choice" },
  { id: "yesNo", label: "Yes / No" },
  { id: "checkbox", label: "Checkboxes" },
  { id: "select", label: "Dropdown" },
  { id: "scale", label: "Linear scale" },
  { id: "date", label: "Date" },
  { id: "time", label: "Time" },
  { id: "datetime", label: "Date and time" },
  { id: "file", label: "File upload" },
  { id: "rating", label: "Rating" },
  { id: "multiselect", label: "Multi-select" },
  { id: "phone", label: "Phone" },
  { id: "url", label: "Website URL" },
  { id: "address", label: "Address" },
  { id: "image", label: "Image upload" },
  { id: "separator", label: "Separator" },
  { id: "repeatableSection", label: "Repeatable Block" },
];

const getDefaultContactFields = () => [
  {
    id: `field_name_${Date.now()}`,
    type: "text",
    label: "Full Name",
    placeholder: "Enter your full name",
    required: true,
    description: "Please provide your complete name",
    validation: { minLength: "2", maxLength: "100" },
  },
  {
    id: `field_email_${Date.now() + 1}`,
    type: "email",
    label: "Email Address",
    placeholder: "Enter your email address",
    required: true,
    description: "We'll use this to contact you",
    validation: {},
  },
  {
    id: `field_phone_${Date.now() + 2}`,
    type: "phone",
    label: "Phone Number",
    placeholder: "Enter your phone number",
    required: false,
    description: "Include country code if international",
    validation: {},
  },
];

export default function FormBuilderPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id: rawId } = useParams();
  const id = rawId && rawId !== "new" ? rawId : null;

  const user = useAuthStore((state) => state.user);
  const updateForm = useFormStore((state) => state.updateForm);
  const addForm = useFormStore((state) => state.addForm);
  const getFormById = useFormStore((state) => state.getFormById);
  const saveFormToStore = useFormStore((state) => state.saveForm);
  const isFormSaving = useFormStore((state) => state.isFormSaving);

  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formFields, setFormFields] = useState([]);
  const [selectedField, setSelectedField] = useState(null);
  const [showFieldConfig, setShowFieldConfig] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentFormData, setCurrentFormData] = useState(null);
  const [showMobileFieldPicker, setShowMobileFieldPicker] = useState(false);
  const [showFieldTypesSidebar, setShowFieldTypesSidebar] = useState(false);
  const [includeContactFields] = useState(true);
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(
    () => typeof document !== "undefined" && document.documentElement.classList.contains("dark")
  );
  const [isSavingForm, setIsSavingForm] = useState(false);
  const [isPublishingForm, setIsPublishingForm] = useState(false);

  useEffect(() => {
    const el = document.documentElement;
    const observer = new MutationObserver(() => setIsDarkMode(el.classList.contains("dark")));
    observer.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const [formSettings, setFormSettings] = useState({
    allowAnonymous: true,
    requireLogin: false,
    enableNotifications: true,
    autoSave: true,
    submitConfirmation: "Thank you for your submission!",
    redirectUrl: "",
    emailNotifications: false,
    whatsappNotifications: false,
    smsNotifications: false,
    allowMultipleSubmissions: false,
    headerBackground: null,
    headerBackgroundColor: "#ffffff",
    headerTextColor: "#202124",
    cardStyleSections: false,
    fontFamily: "default",
  });

  const [showShareDialog, setShowShareDialog] = useState(false);
  const [showPublishSuccessModal, setShowPublishSuccessModal] = useState(false);
  const [editDescription, setEditDescription] = useState(false);
  const [pendingField, setPendingField] = useState(null);

  const titleInputRef = useRef(null);
  const titleValueRef = useRef("");
  const descriptionValueRef = useRef("");
  const lastLoadedFormIdRef = useRef(null);

  // Initialize form with default contact fields for new forms
  useEffect(() => {
    if (!id && !location.state?.formData && formFields.length === 0 && includeContactFields) {
      const defaultFields = getDefaultContactFields();
      setFormFields(defaultFields);
      setFormTitle("Untitled form");
      toast.success("Default contact fields added to your form");
    }
  }, [includeContactFields, formFields.length, id, location.state]);

  // Keep refs in sync with state for blur callbacks
  useEffect(() => {
    titleValueRef.current = formTitle;
    descriptionValueRef.current = formDescription;
  }, [formTitle, formDescription]);

  // Hydrate form once per form id
  useEffect(() => {
    if (location.state?.formData) {
      const data = location.state.formData;
      lastLoadedFormIdRef.current = data.id || id;
      setCurrentFormData(data);
      setFormTitle(data.title || data.name || "");
      setFormDescription(data.description ?? "");
      setFormFields(data.fields || []);
      if (data.settings) {
        setFormSettings((prev) => ({
          ...prev,
          ...data.settings,
          headerBackground: data.settings.headerBackground || null,
          headerBackgroundColor: data.settings.headerBackgroundColor || "#ffffff",
          headerTextColor: data.settings.headerTextColor || "#202124",
          fontFamily: data.settings.fontFamily || "default",
        }));
      }
      return;
    }

    if (!id) {
      lastLoadedFormIdRef.current = null;
      return;
    }

    if (lastLoadedFormIdRef.current === id) return;

    const existingForm = getFormById(id);
    if (existingForm) {
      lastLoadedFormIdRef.current = id;
      setCurrentFormData(existingForm);
      setFormTitle(existingForm.title || existingForm.name || "");
      setFormDescription(existingForm.description ?? "");
      setFormFields(existingForm.fields || []);
      if (existingForm.settings) {
        setFormSettings((prev) => ({
          ...prev,
          ...existingForm.settings,
          headerBackground: existingForm.settings.headerBackground || null,
          headerBackgroundColor: existingForm.settings.headerBackgroundColor || "#ffffff",
          headerTextColor: existingForm.settings.headerTextColor || "#202124",
          fontFamily: existingForm.settings.fontFamily || "default",
        }));
      }
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    formService
      .getFormById(id)
      .then((form) => {
        if (cancelled || lastLoadedFormIdRef.current === id) return;
        if (!form) {
          toast.error("Form not found");
          navigate("/forms");
          return;
        }
        lastLoadedFormIdRef.current = id;
        setCurrentFormData(form);
        setFormTitle(form.title || form.name || "");
        setFormDescription(form.description ?? "");
        setFormFields(form.fields || []);
        if (form.settings) {
          setFormSettings((prev) => ({
            ...prev,
            ...form.settings,
            headerBackground: form.settings.headerBackground || null,
            headerBackgroundColor: form.settings.headerBackgroundColor || "#ffffff",
            headerTextColor: form.settings.headerTextColor || "#202124",
            fontFamily: form.settings.fontFamily || "default",
          }));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error("FormBuilder: getFormById failed", err);
          toast.error("Failed to load form");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, location.state, getFormById, navigate]);

  const createFieldFromType = (fieldType) => {
    if (fieldType.id === "repeatableSection") {
      return {
        id: `section_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        type: "repeatableSection",
        label: "Repeatable Section",
        description: "",
        required: false,
        fields: [],
      };
    }

    const baseField = {
      id: `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: fieldType.id,
      label: fieldType.label,
      placeholder: "",
      required: false,
      description: "",
      validation: {},
    };

    switch (fieldType.id) {
      case "select":
      case "multiselect":
      case "checkbox":
      case "radio":
        baseField.options = ["Option 1", "Option 2"];
        break;
      case "yesNo":
        baseField.options = ["Yes", "No"];
        break;
      case "file":
        baseField.acceptedTypes = "image/*,.pdf,.doc,.docx";
        baseField.maxSize = 5;
        baseField.multiple = false;
        break;
      case "image":
        baseField.acceptedTypes = "image/*";
        baseField.maxSize = 5;
        baseField.multiple = false;
        break;
      case "number":
        baseField.validation = { min: "", max: "" };
        break;
      case "text":
      case "textarea":
        baseField.validation = { minLength: "", maxLength: "" };
        break;
      case "address":
        baseField.validation = { minLength: "", maxLength: "" };
        baseField.lines = ["Street", "City", "State", "Zip Code"];
        break;
      case "rating":
        baseField.maxRating = 5;
        baseField.allowHalfStars = false;
        break;
      case "scale":
        baseField.min = 1;
        baseField.max = 10;
        baseField.minLabel = "Poor";
        baseField.maxLabel = "Excellent";
        break;
      case "time":
        baseField.format = "HH:mm";
        break;
      case "datetime":
        baseField.format = "YYYY-MM-DD HH:mm";
        break;
      case "separator":
        baseField.label = "Section Divider";
        baseField.placeholder = "";
        baseField.required = false;
        break;
    }

    return baseField;
  };

  const dragEndHandler = (result) => {
    if (!result.destination) return;

    const getSectionByDroppableId = (droppableId) =>
      formFields.find((f) => f.type === "repeatableSection" && f.id === droppableId);
    const isSection = (field) => field.type === "repeatableSection";

    // Drag from sidebar to main form
    if (result.source.droppableId === "field-types" && result.destination.droppableId === "form-builder") {
      const fieldType = allFieldTypes[result.source.index];
      if (fieldType) {
        const newField = createFieldFromType(fieldType);
        const newFields = [...formFields];
        newFields.splice(result.destination.index, 0, newField);
        setFormFields(newFields);
        setSelectedField(newField);
        toast.success(`Added ${fieldType.label} field`);
      }
      return;
    }

    // Drag from sidebar to inside a section
    if (result.source.droppableId === "field-types" && getSectionByDroppableId(result.destination.droppableId)) {
      const fieldType = allFieldTypes[result.source.index];
      if (fieldType.id === "repeatableSection") return;
      const section = getSectionByDroppableId(result.destination.droppableId);
      const newField = createFieldFromType(fieldType);
      const sectionFields = [...(section.fields || [])];
      sectionFields.splice(result.destination.index, 0, newField);
      const updatedFields = formFields.map((f) => (f.id === section.id ? { ...f, fields: sectionFields } : f));
      setFormFields(updatedFields);
      setSelectedField(newField);
      toast.success(`Added ${fieldType.label} to section`);
      return;
    }

    // Reorder fields in main form
    if (result.source.droppableId === "form-builder" && result.destination.droppableId === "form-builder") {
      const newFields = Array.from(formFields);
      const [reorderedField] = newFields.splice(result.source.index, 1);
      newFields.splice(result.destination.index, 0, reorderedField);
      setFormFields(newFields);
      return;
    }

    // Reorder fields inside a section
    if (getSectionByDroppableId(result.source.droppableId) && getSectionByDroppableId(result.destination.droppableId)) {
      const sectionId = result.source.droppableId;
      const section = getSectionByDroppableId(sectionId);
      const fields = Array.from(section.fields || []);
      const [movedField] = fields.splice(result.source.index, 1);
      fields.splice(result.destination.index, 0, movedField);
      const updatedFields = formFields.map((f) => (f.id === sectionId ? { ...f, fields } : f));
      setFormFields(updatedFields);
      return;
    }

    // Move field from main form into a section
    if (result.source.droppableId === "form-builder" && getSectionByDroppableId(result.destination.droppableId)) {
      const section = getSectionByDroppableId(result.destination.droppableId);
      const fieldToMove = formFields[result.source.index];
      if (isSection(fieldToMove)) return;
      const newFields = formFields.filter((_, i) => i !== result.source.index);
      const updatedSection = { ...section, fields: [...(section.fields || []), fieldToMove] };
      const updatedFields = newFields.map((f) => (f.id === section.id ? updatedSection : f));
      setFormFields(updatedFields);
      return;
    }

    // Move field from section to main form
    if (getSectionByDroppableId(result.source.droppableId) && result.destination.droppableId === "form-builder") {
      const section = getSectionByDroppableId(result.source.droppableId);
      const fields = Array.from(section.fields || []);
      const [movedField] = fields.splice(result.source.index, 1);
      if (isSection(movedField)) return;
      const newFields = formFields.map((f) => (f.id === section.id ? { ...f, fields } : f));
      newFields.splice(result.destination.index, 0, movedField);
      setFormFields(newFields);
    }
  };

  const deleteField = (fieldId) => {
    setFormFields(formFields.filter((field) => field.id !== fieldId));
    if (selectedField?.id === fieldId) {
      setSelectedField(null);
      setShowFieldConfig(false);
    }
  };

  const updateField = (fieldId, updates) => {
    if (pendingField && pendingField.field.id === fieldId) {
      const updatedField = { ...pendingField.field, ...updates };
      if (pendingField.action === "add") {
        const newFields = [...formFields];
        newFields.splice(pendingField.index, 0, updatedField);
        setFormFields(newFields);
      } else if (pendingField.action === "addToSection") {
        const section = formFields.find((f) => f.id === pendingField.sectionId);
        if (section) {
          const updatedFields = formFields.map((f) =>
            f.id === section.id ? { ...f, fields: [...(f.fields || []), updatedField] } : f
          );
          setFormFields(updatedFields);
        }
      }
      setPendingField(null);
      setSelectedField(updatedField);
    } else {
      setFormFields(formFields.map((field) => (field.id === fieldId ? { ...field, ...updates } : field)));
      if (selectedField?.id === fieldId) {
        setSelectedField({ ...selectedField, ...updates });
      }
    }
  };

  const handleFieldConfigClose = () => {
    if (pendingField) {
      setPendingField(null);
      setSelectedField(null);
    }
    setShowFieldConfig(false);
  };

  const addFieldFromMobile = (fieldType) => {
    const newField = createFieldFromType(fieldType);
    setPendingField({ field: newField, index: formFields.length, action: "add" });
    setSelectedField(newField);
    setShowFieldConfig(true);
    setShowMobileFieldPicker(false);
  };

  const addFieldFromButton = (fieldType) => {
    const newField = createFieldFromType(fieldType);
    setPendingField({ field: newField, index: formFields.length, action: "add" });
    setSelectedField(newField);
    setShowFieldConfig(true);
  };

  const addQuestionDefault = () => {
    const defaultType = fieldTypes.find((t) => t.id === "text") || fieldTypes[0];
    const newField = createFieldFromType(defaultType);
    newField.label = "Untitled Question";
    setFormFields([...formFields, newField]);
    setSelectedField(newField);
    setShowFieldConfig(false);
  };

  const duplicateField = (fieldId) => {
    const field = formFields.find((f) => f.id === fieldId);
    if (!field) return;
    const copy = { ...field, id: `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}` };
    if (copy.options) copy.options = [...copy.options];
    if (copy.fields)
      copy.fields = copy.fields.map((f) => ({
        ...f,
        id: `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      }));
    const idx = formFields.findIndex((f) => f.id === fieldId);
    const newFields = [...formFields];
    newFields.splice(idx + 1, 0, copy);
    setFormFields(newFields);
    setSelectedField(copy);
  };

  const getFieldTypeById = (typeId) =>
    allFieldTypes.find((t) => t.id === typeId) || fieldTypes.find((t) => t.id === typeId);

  const addDefaultContactFields = () => {
    const defaultFields = getDefaultContactFields();
    const existingFieldTypes = formFields.map((field) => field.type);

    const fieldsToAdd = defaultFields.filter((field) => {
      if (field.type === "text") {
        return !formFields.some((f) => (f.label || "").toLowerCase().includes("name"));
      }
      return !existingFieldTypes.includes(field.type);
    });

    if (fieldsToAdd.length > 0) {
      setFormFields([...fieldsToAdd, ...formFields]);
      toast.success(`Added ${fieldsToAdd.length} contact field(s) to your form`);
    } else {
      toast.info("Contact fields already exist in your form");
    }
  };

  const clearAllFields = () => {
    if (formFields.length > 0) {
      setFormFields([]);
      setSelectedField(null);
      setShowFieldConfig(false);
      toast.success("All fields cleared");
    }
  };

  const autoSaveForm = async (silent = true, overrides = {}) => {
    const titleToSave = overrides.title !== undefined ? overrides.title : formTitle;
    const descriptionToSave = overrides.description !== undefined ? overrides.description : formDescription;
    const isExistingForm = !!(id || currentFormData?.id);
    if (!isExistingForm && !titleToSave.trim()) {
      return;
    }

    try {
      const now = new Date().toISOString();
      const formId = id || currentFormData?.id;

      const formPayload = {
        ...currentFormData,
        ...(formId ? { id: formId } : {}),
        title: titleToSave.trim() || currentFormData?.title || "Untitled form",
        description: descriptionToSave,
        fields: formFields,
        settings: formSettings,
        updatedAt: now,
        status: currentFormData?.status || "draft",
      };

      if (!currentFormData?.createdAt) {
        formPayload.createdAt = now;
        formPayload.createdBy = user?.uid ?? "anonymous";
        formPayload.responseCount = 0;
      }

      const payload = isExistingForm ? formPayload : { ...formPayload, id: undefined };
      const savedForm = await saveFormToStore(formService, payload);
      setCurrentFormData(savedForm);
      if (!isExistingForm && savedForm?.id) {
        navigate(`/forms/builder/${savedForm.id}`, { replace: true });
      }
      if (!silent) {
        toast.success("Form saved successfully!");
      }
    } catch (error) {
      console.error("Error auto-saving form:", error);
      if (!silent) {
        toast.error("Failed to save form");
      }
    }
  };

  const saveForm = async (shouldNavigate = false) => {
    if (!formTitle.trim()) {
      toast.error("Please enter a form title");
      return;
    }

    if (formFields.length === 0) {
      toast.error("Please add at least one field to the form");
      return;
    }

    setIsSavingForm(true);
    try {
      await autoSaveForm(false);
      if (shouldNavigate) {
        navigate("/forms");
      }
    } catch (error) {
      console.error("Error saving form:", error);
      toast.error(`Failed to save form: ${error.message}`);
    } finally {
      setIsSavingForm(false);
    }
  };

  const publishForm = async () => {
    if (!formTitle.trim() || formFields.length === 0) {
      toast.error("Please complete the form before publishing");
      return;
    }

    setIsPublishingForm(true);
    try {
      const now = new Date().toISOString();
      const existingId = id || currentFormData?.id;

      const formPayload = {
        ...currentFormData,
        ...(existingId ? { id: existingId } : {}),
        title: formTitle,
        description: formDescription,
        fields: formFields,
        settings: formSettings,
        status: "active",
        isPublic: true,
        publishedAt: now,
        updatedAt: now,
      };

      if (!currentFormData?.createdAt) {
        formPayload.createdAt = now;
        formPayload.createdBy = user?.uid ?? "anonymous";
        formPayload.responseCount = 0;
      }

      let savedForm;
      if (existingId) {
        savedForm = await formService.updateForm(existingId, formPayload);
        updateForm(existingId, savedForm);
      } else {
        savedForm = await formService.createForm(formPayload);
        addForm(savedForm);
        navigate(`/forms/builder/${savedForm.id}`, { replace: true });
      }

      await formService.publishForm(savedForm.id);
      setCurrentFormData({ ...formPayload, ...savedForm });
      toast.success("Form published successfully!");
      setShowPublishSuccessModal(true);
    } catch (error) {
      console.error("Error publishing form:", error);
      toast.error("Failed to publish form");
    } finally {
      setIsPublishingForm(false);
    }
  };

  const generateFormLink = () => {
    const baseUrl = window.location.origin;
    const formId = id || currentFormData?.id || "new-form";
    return `${baseUrl}/forms/${formId}`;
  };

  const copyFormLink = () => {
    const link = generateFormLink();
    navigator.clipboard.writeText(link);
    toast.success("Form link copied to clipboard!");
  };

  if (isLoading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-3">
        <Spinner className="h-8 w-8 text-primary" />
        <p className="text-sm text-muted-foreground">Loading form builder...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      {/* Modern Google Forms & Docs-style Header */}
      <div className="bg-white/95 dark:bg-gray-900/95 backdrop-blur border-b border-gray-200 dark:border-gray-700/80 sticky top-0 z-30 shadow-xs">
        <div className="px-3 py-2 md:px-6 md:py-2.5 max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Left: Navigation & Document Title */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/forms")}
              className="h-8 px-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white shrink-0"
              title="Return to Forms dashboard"
            >
              <ArrowLeft className="h-4 w-4 sm:mr-1" />
              <span className="font-medium text-xs hidden sm:inline">Forms</span>
            </Button>

            <div className="h-4 w-px bg-gray-300 dark:bg-gray-600 hidden md:block shrink-0" />

            <div className="hidden md:flex items-center gap-2 min-w-0 flex-1 max-w-xs lg:max-w-sm">
              <Input
                value={formTitle}
                onChange={(e) => {
                  const v = e.target.value;
                  titleValueRef.current = v;
                  setFormTitle(v);
                }}
                onBlur={() => autoSaveForm(true, { title: titleValueRef.current })}
                placeholder="Untitled form"
                title="Form Title (Click to edit, auto-saves on blur)"
                className="h-8 text-xs lg:text-sm font-semibold border border-transparent hover:border-gray-300 dark:hover:border-gray-600 focus-visible:ring-1 focus-visible:ring-indigo-500 bg-transparent px-2 py-0.5 rounded-md min-w-0 flex-1 truncate transition-colors text-gray-900 dark:text-gray-100"
              />

              <div className="shrink-0 hidden lg:flex items-center gap-1.5">
                {isFormSaving || isSavingForm ? (
                  <span className="text-[10px] text-gray-400 flex items-center gap-1">
                    <Spinner className="h-3 w-3" /> Saving…
                  </span>
                ) : id || currentFormData?.id ? (
                  <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded">
                    Saved
                  </span>
                ) : (
                  <span className="text-[10px] text-gray-400">Draft</span>
                )}
              </div>
            </div>
          </div>

          {/* Right: Actions Toolbar */}
          <div className="flex items-center gap-1 shrink-0">
            {!previewMode && (
              <Button
                variant={showFieldTypesSidebar ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setShowFieldTypesSidebar((s) => !s)}
                className={`h-8 px-2 sm:px-2.5 text-xs font-medium flex items-center ${
                  showFieldTypesSidebar
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                    : "text-gray-600 hover:text-gray-900 dark:text-gray-300"
                }`}
                title={showFieldTypesSidebar ? "Hide field types palette" : "Show field types palette"}
              >
                {showFieldTypesSidebar ? (
                  <PanelLeftClose className="h-3.5 w-3.5 sm:mr-1.5 text-indigo-600 dark:text-indigo-400" />
                ) : (
                  <PanelLeftOpen className="h-3.5 w-3.5 sm:mr-1.5" />
                )}
                <span className="hidden xl:inline">Palette</span>
              </Button>
            )}

            <Button
              variant={previewMode ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setPreviewMode(!previewMode)}
              className={`h-8 px-2 sm:px-2.5 text-xs font-medium flex items-center ${
                previewMode
                  ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-900"
                  : "text-gray-600 hover:text-gray-900 dark:text-gray-300"
              }`}
              title={previewMode ? "Exit preview & return to builder" : "Preview form as respondents see it"}
            >
              <Eye className="h-3.5 w-3.5 sm:mr-1.5" />
              <span className="hidden lg:inline">{previewMode ? "Edit" : "Preview"}</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={copyFormLink}
              className="h-8 px-2 text-xs font-medium text-gray-600 hover:text-gray-900 dark:text-gray-300 hidden xl:flex items-center"
              title="Copy public form link to clipboard"
            >
              <Link className="h-3.5 w-3.5 mr-1" />
              <span>Link</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => saveForm(false)}
              disabled={isLoading || isSavingForm}
              className="h-8 px-2 sm:px-2.5 text-xs font-medium text-gray-600 hover:text-gray-900 dark:text-gray-300 flex items-center"
              title="Save all changes to form"
            >
              {isSavingForm ? <Spinner className="h-3.5 w-3.5 text-gray-500" /> : <Save className="h-3.5 w-3.5 sm:mr-1" />}
              <span className="hidden lg:inline">Save</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowShareDialog(true)}
              className="h-8 px-2 sm:px-2.5 text-xs font-medium text-gray-600 hover:text-gray-900 dark:text-gray-300 flex items-center"
              title="Manage access permissions"
            >
              <Users className="h-3.5 w-3.5 text-indigo-500 sm:mr-1.5" />
              <span className="hidden md:inline">Share</span>
            </Button>

            <Button
              size="sm"
              onClick={publishForm}
              disabled={isLoading || isPublishingForm}
              className="h-8 px-2.5 sm:px-3 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white shadow-xs flex items-center"
              title="Publish form to make it live for submissions"
            >
              {isPublishingForm ? <Spinner className="h-3.5 w-3.5 sm:mr-1.5" /> : <Share2 className="h-3.5 w-3.5 sm:mr-1.5" />}
              <span className="hidden sm:inline">Publish</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowSettingsDialog(true)}
              className="h-8 w-8 p-0 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
              title="Form settings (notifications, theme, restrictions)"
            >
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row">
        <DragDropContext onDragEnd={dragEndHandler}>
          {/* Field types sidebar - optional, toggle via header "Palette" button */}
          {!previewMode && showFieldTypesSidebar && (
            <div
              className="hidden md:block w-64 shrink-0 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 p-4 overflow-y-auto sticky top-14"
              style={{ minHeight: "calc(100vh - 56px)", maxHeight: "calc(100vh - 56px)" }}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">Field Palette</h3>
                <span className="text-[11px] text-gray-400">Click or Drag</span>
              </div>
              <Droppable droppableId="field-types" isDropDisabled={true} type="form-field">
                {(provided) => (
                  <div ref={provided.innerRef} {...provided.droppableProps} className="grid grid-cols-2 gap-2">
                    {allFieldTypes.map((fieldType, index) => (
                      <Draggable key={fieldType.id} draggableId={`field-type-${fieldType.id}`} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            onClick={() => {
                              if (!snapshot.isDragging) addFieldFromButton(fieldType);
                            }}
                            className={`flex flex-col items-center justify-center p-3 border border-gray-200 dark:border-gray-600 rounded-lg hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-colors cursor-grab active:cursor-grabbing ${
                              snapshot.isDragging ? "opacity-50 shadow-lg" : ""
                            }`}
                            title={`Click or drag to add a ${fieldType.label} field`}
                          >
                            <fieldType.icon className={`h-5 w-5 mb-1 ${fieldType.iconColor}`} />
                            <span className="text-xs text-gray-600 dark:text-gray-400 text-center leading-tight">
                              {fieldType.label}
                            </span>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>

              <div className="pt-4 mt-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={addDefaultContactFields}
                  className="w-full text-xs dark:border-gray-700"
                  title="Quickly add standard Name, Email, and Phone contact fields"
                >
                  <Users className="h-3.5 w-3.5 mr-1.5" />
                  + Contact Block
                </Button>
                {formFields.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearAllFields}
                    className="w-full text-xs text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                    title="Clear all questions from this form"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                    Clear All Fields
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Form Builder Area / Preview */}
          <div className={`flex-1 min-w-0 overflow-auto ${previewMode ? "px-0 py-0" : "px-3 py-6"}`}>
            {previewMode ? (
              <PublicFormViewPage
                previewForm={{
                  id: "preview",
                  title: formTitle || "Untitled form",
                  name: formTitle || "Untitled form",
                  description: formDescription ?? "",
                  fields: formFields,
                  settings: formSettings,
                  status: "draft",
                }}
              />
            ) : (
              <div
                className={`max-w-4xl mx-auto rounded-lg overflow-hidden ${
                  formSettings.cardStyleSections
                    ? "bg-transparent shadow-none"
                    : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm"
                } ${formSettings.fontFamily && formSettings.fontFamily.startsWith("font-") ? formSettings.fontFamily : ""}`}
                style={{
                  fontFamily:
                    formSettings?.fontFamily &&
                    !formSettings.fontFamily.startsWith("font-") &&
                    formSettings.fontFamily !== "default"
                      ? formSettings.fontFamily
                      : undefined,
                }}
              >
                {/* Form Header */}
                <div
                  className={`relative z-10 overflow-hidden px-2 py-3 md:py-8 md:px-6 flex flex-col justify-center ${
                    formSettings.cardStyleSections
                      ? "bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm mb-6"
                      : "rounded-t-lg border-b border-gray-200 dark:border-gray-700"
                  }`}
                  style={
                    isDarkMode && !formSettings.headerBackground
                      ? undefined
                      : formSettings.headerBackground
                      ? {
                          background: `linear-gradient(to bottom, rgba(0,0,0,.2), rgba(0,0,0,.35)), url(${formSettings.headerBackground}) center/cover`,
                        }
                      : formSettings.headerBackgroundColor
                      ? { backgroundColor: formSettings.headerBackgroundColor }
                      : undefined
                  }
                >
                  {((isDarkMode && !formSettings.headerBackground) ||
                    (!formSettings.headerBackground && !formSettings.headerBackgroundColor)) && (
                    <div
                      className="absolute inset-0 bg-gradient-to-r from-indigo-100/80 to-blue-100/80 dark:from-indigo-900/40 dark:to-blue-900/40 rounded-t-lg pointer-events-none"
                      aria-hidden
                    />
                  )}
                  {formSettings.headerBackground && (
                    <div className="absolute inset-0 bg-black/20 dark:bg-black/40 rounded-t-lg pointer-events-none" />
                  )}

                  <div
                    className="text-center relative z-10 text-gray-900 dark:text-gray-100"
                    style={
                      isDarkMode && !formSettings.headerBackground
                        ? undefined
                        : { color: formSettings.headerTextColor || "#202124" }
                    }
                  >
                    <div className="flex justify-center mb-3">
                      <div className="rounded-2xl bg-white/20 dark:bg-black/20 p-3 sm:p-4">
                        <ClipboardList className="h-10 w-10 sm:h-12 sm:w-12 text-indigo-600 dark:text-indigo-400 opacity-90" />
                      </div>
                    </div>

                    <div
                      className="space-y-4 text-center max-w-2xl mx-auto"
                      style={{ pointerEvents: "auto", position: "relative", zIndex: 20 }}
                    >
                      <Input
                        ref={titleInputRef}
                        className="text-2xl font-bold bg-transparent border-0 border-b border-gray-300 dark:border-gray-600 focus-visible:ring-0 focus-visible:border-blue-500 px-0 py-2 w-full text-center text-gray-900 dark:text-gray-100 mb-2 sm:mb-3"
                        style={
                          isDarkMode && !formSettings.headerBackground
                            ? undefined
                            : { color: formSettings.headerTextColor || "#202124" }
                        }
                        value={formTitle}
                        onChange={(e) => {
                          const v = e.target.value;
                          titleValueRef.current = v;
                          setFormTitle(v);
                        }}
                        onBlur={() => autoSaveForm(true, { title: titleValueRef.current })}
                        placeholder="Untitled form"
                      />

                      <div className="mb-2 sm:mb-4">
                        {editDescription ? (
                          <Textarea
                            className="text-sm sm:text-base bg-transparent border-0 border-b-2 border-blue-500 focus:ring-0 focus:border-blue-600 px-0 py-2 resize-none w-full text-center text-gray-700 dark:text-gray-300"
                            style={
                              isDarkMode && !formSettings.headerBackground
                                ? undefined
                                : { color: formSettings.headerTextColor || "#5f6368" }
                            }
                            value={formDescription}
                            autoFocus
                            onChange={(e) => {
                              const v = e.target.value;
                              descriptionValueRef.current = v;
                              setFormDescription(v);
                            }}
                            onBlur={() => {
                              setEditDescription(false);
                              autoSaveForm(true, { description: descriptionValueRef.current });
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Escape") {
                                setEditDescription(false);
                              }
                            }}
                            placeholder="Form description"
                            rows={2}
                          />
                        ) : (
                          <div
                            className="text-sm sm:text-base cursor-text hover:bg-gray-50/50 dark:hover:bg-gray-700/50 px-2 py-1 rounded min-h-[24px] text-center select-none text-gray-700 dark:text-gray-300 opacity-90"
                            style={
                              isDarkMode && !formSettings.headerBackground
                                ? { userSelect: "none" }
                                : { color: formSettings.headerTextColor || "#5f6368", userSelect: "none" }
                            }
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setEditDescription(true);
                            }}
                            onMouseDown={(e) => {
                              if (e.button === 0) {
                                e.preventDefault();
                                setEditDescription(true);
                              }
                            }}
                          >
                            {formDescription || <span className="opacity-60">Form description</span>}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Questions Drop Area */}
                <div
                  className={`p-2 md:p-6 ${
                    formSettings.cardStyleSections ? "bg-transparent" : "bg-white dark:bg-gray-800"
                  }`}
                >
                  <Droppable droppableId="form-builder" type="form-field">
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`min-h-96 space-y-4 ${
                          snapshot.isDraggingOver ? "bg-blue-50/30 dark:bg-blue-900/10" : ""
                        }`}
                      >
                        {formFields.length === 0 && (
                          <div className="text-center py-12 border-2 border-dashed border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50/50 dark:bg-gray-800/50">
                            <Plus className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                            <h3 className="text-base font-medium text-gray-700 dark:text-gray-300 mb-2">
                              Your form has no questions yet
                            </h3>
                            <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 mb-6">
                              Click the button below to add your first question
                            </p>
                            <Button
                              onClick={addQuestionDefault}
                              className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white"
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Add question
                            </Button>
                          </div>
                        )}

                        {formFields.map((field, index) => (
                          <Draggable key={field.id} draggableId={field.id} index={index}>
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                className={`group rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-sm py-4 px-4 ${
                                  snapshot.isDragging ? "shadow-lg opacity-90" : ""
                                } ${selectedField?.id === field.id ? "ring-2 ring-blue-500 ring-inset" : ""} transition-all`}
                                onClick={() => {
                                  if (pendingField) setPendingField(null);
                                  setSelectedField(field);
                                }}
                              >
                                <div className="flex items-start gap-2 flex-wrap">
                                  <div
                                    {...provided.dragHandleProps}
                                    className="mt-1.5 text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing shrink-0"
                                    title="Drag to reorder this question"
                                  >
                                    <GripVertical className="h-5 w-5" />
                                  </div>
                                  <span className="text-sm text-gray-500 dark:text-gray-400 mt-1.5 shrink-0 w-6">
                                    {index + 1}
                                  </span>

                                  {/* Inline Question Label Editor */}
                                  <div className="flex-1 min-w-[144px]">
                                    <Input
                                      value={field.label || ""}
                                      onChange={(e) => updateField(field.id, { label: e.target.value })}
                                      onBlur={() => autoSaveForm(true)}
                                      className="text-sm sm:text-base font-medium border-0 border-b border-transparent hover:border-gray-300 focus:border-blue-500 focus:ring-0 bg-transparent px-0 py-1.5"
                                      placeholder={
                                        field.type === "separator" ? "Section title (optional)" : "Question"
                                      }
                                      title={
                                        field.type === "separator" ? "Section Title (optional)" : "Question text / prompt"
                                      }
                                    />
                                  </div>

                                  {/* Inline Question Type Switcher & Required Toggle */}
                                  <Select
                                    value={
                                      typeDropdownOptions.some((o) => o.id === field.type) ? field.type : "text"
                                    }
                                    onValueChange={(typeId) => {
                                      const ft = getFieldTypeById(typeId);
                                      if (!ft) return;
                                      const defaults = createFieldFromType(ft);
                                      const merged = {
                                        ...defaults,
                                        id: field.id,
                                        label: field.label ?? defaults.label,
                                        required: field.required ?? defaults.required,
                                        description: field.description ?? defaults.description,
                                        placeholder: field.placeholder ?? defaults.placeholder,
                                        validation: field.validation || {},
                                      };
                                      if (typeId === "yesNo") {
                                        merged.options =
                                          field.type === "yesNo" && Array.isArray(field.options)
                                            ? field.options
                                            : ["Yes", "No"];
                                      } else if (
                                        ["select", "multiselect", "checkbox", "radio"].includes(typeId) &&
                                        Array.isArray(field.options)
                                      ) {
                                        merged.options = field.options;
                                      }
                                      updateField(field.id, merged);
                                    }}
                                  >
                                    <SelectTrigger
                                      className="max-w-[130px] h-8 text-xs border-gray-200 dark:border-gray-600 shrink-0"
                                      title="Change question type"
                                    >
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {typeDropdownOptions.map((o) => (
                                        <SelectItem key={o.id} value={o.id}>
                                          {o.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>

                                  <div
                                    className="flex items-center justify-center gap-1 shrink-0 my-1"
                                    title="Toggle required / optional response"
                                  >
                                    <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                      Required
                                    </span>
                                    <Switch
                                      checked={!!field.required}
                                      onCheckedChange={(c) => updateField(field.id, { required: c })}
                                      disabled={field.type === "separator"}
                                    />
                                  </div>

                                  {/* Card Actions */}
                                  <div className="flex items-center justify-center gap-0.5 shrink-0">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        duplicateField(field.id);
                                      }}
                                      className="h-8 w-8 p-0 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                                      title="Duplicate this question"
                                    >
                                      <Copy className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (pendingField) setPendingField(null);
                                        setSelectedField(field);
                                        setShowFieldConfig(true);
                                      }}
                                      className="h-8 w-8 p-0 text-gray-500 hover:text-gray-700 dark:hover:text-gray-200"
                                      title="More question options & validation"
                                    >
                                      <Settings className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        deleteField(field.id);
                                      }}
                                      className="h-8 w-8 p-0 text-gray-400 hover:text-red-600"
                                      title="Delete this question"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>

                                {field.description && (
                                  <p className="text-[11px] sm:text-xs ml-10 mt-1 text-gray-600 dark:text-gray-400 p-2 border rounded">
                                    Help Text: {field.description}
                                  </p>
                                )}

                                {field.type !== "separator" && (
                                  <div className="ml-2 mt-3 pl-0">
                                    <FormFieldRenderer
                                      field={field}
                                      preview={false}
                                      responseOnly
                                      onOptionsChange={
                                        ["select", "multiselect", "checkbox", "radio", "yesNo"].includes(field.type)
                                          ? (opts) => updateField(field.id, { options: opts })
                                          : undefined
                                      }
                                    />
                                  </div>
                                )}
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}

                        {formFields.length > 0 && (
                          <div className="pt-4 pb-2">
                            <Button
                              variant="outline"
                              onClick={addQuestionDefault}
                              className="w-full border-dashed border-2 border-gray-200 dark:border-gray-600 hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-900/10 text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400"
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Add question
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </Droppable>
                </div>
              </div>
            )}
          </div>

          {/* Right toolbar - Google Forms style */}
          {!previewMode && (
            <div className="hidden md:flex flex-col items-center gap-2 w-14 py-6 border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shrink-0 sticky top-14 h-[calc(100vh-3.5rem)]">
              <Button
                variant="ghost"
                size="icon"
                onClick={addQuestionDefault}
                className="h-10 w-10 rounded-full border border-gray-200 dark:border-gray-600 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                title="Add a new question"
              >
                <Plus className="h-5 w-5" />
              </Button>
              {selectedField && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => duplicateField(selectedField.id)}
                    className="h-10 w-10 rounded-full text-gray-500 hover:text-gray-700 dark:hover:text-gray-200"
                    title="Duplicate selected question"
                  >
                    <Copy className="h-5 w-5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteField(selectedField.id)}
                    className="h-10 w-10 rounded-full text-gray-500 hover:text-red-600"
                    title="Delete selected question"
                  >
                    <Trash2 className="h-5 w-5" />
                  </Button>
                </>
              )}
            </div>
          )}
        </DragDropContext>
      </div>

      {/* Floating Action Button for Mobile */}
      {!previewMode && (
        <div className="md:hidden fixed bottom-6 right-6 z-50">
          <Button
            size="lg"
            onClick={() => setShowMobileFieldPicker(true)}
            className="h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 shadow-lg border-0 text-white"
          >
            <Plus className="h-6 w-6" />
          </Button>
        </div>
      )}

      {/* Field Configuration Dialog */}
      {selectedField && (
        <FieldConfigDialog
          field={selectedField}
          isOpen={showFieldConfig}
          onClose={handleFieldConfigClose}
          onUpdate={(updates) => updateField(selectedField.id, updates)}
          formSettings={formSettings}
          onFormSettingsUpdate={setFormSettings}
        />
      )}

      {/* Form Settings Dialog */}
      <FormSettingsDialog
        isOpen={showSettingsDialog}
        onClose={() => setShowSettingsDialog(false)}
        settings={formSettings}
        onUpdate={(newSettings) => setFormSettings(newSettings)}
        hasStudentSelect={false}
      />

      {/* Share Dialog */}
      <ShareFormDialog
        isOpen={showShareDialog}
        onClose={() => setShowShareDialog(false)}
        form={{
          id: id || currentFormData?.id,
          title: formTitle,
          description: formDescription,
          fields: formFields,
          settings: formSettings,
          ...(currentFormData || {}),
        }}
        onFormUpdated={(updated) => {
          setCurrentFormData((prev) => ({ ...prev, ...updated }));
          if (updated?.id) updateForm(updated.id, updated);
        }}
      />

      {/* Mobile Field Picker Dialog */}
      <Dialog open={showMobileFieldPicker} onOpenChange={setShowMobileFieldPicker}>
        <DialogContent className="max-w-md mx-auto max-h-[85vh] overflow-y-auto p-0">
          <DialogHeader className="px-6 pt-6 pb-4 border-b">
            <DialogTitle className="text-lg font-normal">Add question</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 p-6">
            {allFieldTypes.map((fieldType) => (
              <button
                key={fieldType.id}
                onClick={() => {
                  addFieldFromMobile(fieldType);
                  setShowMobileFieldPicker(false);
                }}
                className="flex flex-col items-center justify-center p-4 border border-gray-200 dark:border-gray-600 rounded-lg hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-colors active:scale-95"
              >
                <fieldType.icon className={`h-6 w-6 mb-2 ${fieldType.iconColor}`} />
                <span className="text-xs text-gray-700 dark:text-gray-300 text-center font-normal">
                  {fieldType.label}
                </span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Publishing Success Dialog */}
      <PublishAndExitFormModal
        isOpen={showPublishSuccessModal}
        onClose={() => setShowPublishSuccessModal(false)}
        FormLink={generateFormLink()}
        navigateToForms={() => navigate("/forms")}
      />
    </div>
  );
}

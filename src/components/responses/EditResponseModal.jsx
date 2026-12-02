import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Save, X, AlertCircle } from "lucide-react";
import { toast } from "@/lib/toast";

const EditResponseModal = ({ isOpen, onClose, response, form, onSave, isLoading = false }) => {
  const [editedData, setEditedData] = useState({});
  const [errors, setErrors] = useState({});

  // Initialize edited data when response changes
  useEffect(() => {
    if (response && response.data) {
      setEditedData({ ...response.data });
      setErrors({});
    }
  }, [response]);

  // Handle input changes
  const handleInputChange = (fieldId, value, fieldType) => {
    setEditedData((prev) => ({
      ...prev,
      [fieldId]: value,
    }));

    // Clear error for this field
    if (errors[fieldId]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[fieldId];
        return newErrors;
      });
    }
  };

  // Handle array field changes (checkboxes, multi-select)
  const handleArrayChange = (fieldId, value, isChecked) => {
    setEditedData((prev) => {
      const currentArray = prev[fieldId] || [];
      let newArray;

      if (isChecked) {
        newArray = [...currentArray, value];
      } else {
        newArray = currentArray.filter((item) => item !== value);
      }

      return {
        ...prev,
        [fieldId]: newArray,
      };
    });
  };

  // Validate form data
  const validateData = () => {
    const newErrors = {};

    if (!form?.fields) return newErrors;

    form.fields.forEach((field) => {
      const value = editedData[field.id];

      // Check required fields
      if (field.required && (!value || (Array.isArray(value) && value.length === 0))) {
        newErrors[field.id] = `${field.label} is required`;
      }

      // Validate specific field types
      if (field.type === "email" && value && !/\S+@\S+\.\S+/.test(value)) {
        newErrors[field.id] = "Please enter a valid email address";
      }

      if (field.type === "number" && value && isNaN(Number(value))) {
        newErrors[field.id] = "Please enter a valid number";
      }
    });

    return newErrors;
  };

  // Handle save
  const handleSave = () => {
    const validationErrors = validateData();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please fix the errors before saving");
      return;
    }

    onSave(editedData);
  };

  // Render field based on type
  const renderField = (field) => {
    const value = editedData[field.id] || "";
    const error = errors[field.id];
    const isRequired = field.required;

    switch (field.type) {
      case "text":
      case "email":
      case "number":
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.id} className="text-sm font-medium">
              {field.label} {isRequired && <span className="text-red-500">*</span>}
            </Label>
            <Input id={field.id} type={field.type} value={value} onChange={(e) => handleInputChange(field.id, e.target.value, field.type)} placeholder={field.placeholder} className={error ? "border-red-500" : ""} />
            {error && <p className="text-sm text-red-500">{error}</p>}
          </div>
        );

      case "textarea":
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.id} className="text-sm font-medium">
              {field.label} {isRequired && <span className="text-red-500">*</span>}
            </Label>
            <Textarea id={field.id} value={value} onChange={(e) => handleInputChange(field.id, e.target.value, field.type)} placeholder={field.placeholder} rows={4} className={error ? "border-red-500" : ""} />
            {error && <p className="text-sm text-red-500">{error}</p>}
          </div>
        );

      case "select":
      case "classSelect":
      case "subjectSelect":
        return (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.id} className="text-sm font-medium">
              {field.label} {isRequired && <span className="text-red-500">*</span>}
            </Label>
            <Select value={value} onValueChange={(selectedValue) => handleInputChange(field.id, selectedValue, field.type)}>
              <SelectTrigger className={error ? "border-red-500" : ""}>
                <SelectValue placeholder={field.placeholder || "Select an option"} />
              </SelectTrigger>
              <SelectContent>
                {field.options?.map((option, index) => (
                  <SelectItem key={index} value={option.value || option}>
                    {option.label || option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {error && <p className="text-sm text-red-500">{error}</p>}
          </div>
        );

      case "yesNo":
      case "radio":
        return (
          <div key={field.id} className="space-y-2">
            <Label className="text-sm font-medium">
              {field.label} {isRequired && <span className="text-red-500">*</span>}
            </Label>
            <RadioGroup value={value} onValueChange={(selectedValue) => handleInputChange(field.id, selectedValue, field.type)}>
              {field.options?.map((option, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <RadioGroupItem value={option.value || option} id={`${field.id}-${index}`} />
                  <Label htmlFor={`${field.id}-${index}`} className="text-sm">
                    {option.label || option}
                  </Label>
                </div>
              ))}
            </RadioGroup>
            {error && <p className="text-sm text-red-500">{error}</p>}
          </div>
        );

      case "checkbox":
        return (
          <div key={field.id} className="space-y-2">
            <Label className="text-sm font-medium">
              {field.label} {isRequired && <span className="text-red-500">*</span>}
            </Label>
            <div className="space-y-2">
              {field.options?.map((option, index) => {
                const optionValue = option.value || option;
                const isChecked = Array.isArray(value) && value.includes(optionValue);

                return (
                  <div key={index} className="flex items-center space-x-2">
                    <Checkbox id={`${field.id}-${index}`} checked={isChecked} onCheckedChange={(checked) => handleArrayChange(field.id, optionValue, checked)} />
                    <Label htmlFor={`${field.id}-${index}`} className="text-sm">
                      {option.label || option}
                    </Label>
                  </div>
                );
              })}
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
          </div>
        );

      case "file":
        return (
          <div key={field.id} className="space-y-2">
            <Label className="text-sm font-medium">
              {field.label} {isRequired && <span className="text-red-500">*</span>}
            </Label>
            <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg text-center">
              <p className="text-sm text-gray-500">File uploads cannot be edited. Original files are preserved.</p>
              {value && Array.isArray(value) && value.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-gray-600">Current files:</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {value.map((file, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {typeof file === "string" ? file : file.name || file.fileName || "File"}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      case "repeatableSection":
        return (
          <div key={field.id} className="space-y-2">
            <Label className="text-sm font-medium">
              {field.label} {isRequired && <span className="text-red-500">*</span>}
            </Label>
            <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg text-center">
              <p className="text-sm text-gray-500">Repeatable sections cannot be edited. Original data is preserved.</p>
              {value && Array.isArray(value) && value.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-gray-600">
                    {value.length} section{value.length !== 1 ? "s" : ""} with data
                  </p>
                </div>
              )}
            </div>
          </div>
        );

      default:
        return (
          <div key={field.id} className="space-y-2">
            <Label className="text-sm font-medium">
              {field.label} {isRequired && <span className="text-red-500">*</span>}
            </Label>
            <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <p className="text-sm text-gray-600">
                Field type "{field.type}" cannot be edited. Original value: {JSON.stringify(value)}
              </p>
            </div>
          </div>
        );
    }
  };

  if (!response || !form) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-500" />
            Edit Response
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 overflow-y-auto max-h-[70vh]">
          {/* Response Info */}
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-gray-500">Response ID</p>
                <p className="font-mono">{response.id}</p>
              </div>
              <div>
                <p className="text-gray-500">Submitted</p>
                <p>{new Date(response.submittedAt).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-gray-500">Status</p>
                <Badge variant={response.status === "reviewed" ? "default" : "secondary"}>{response.status}</Badge>
              </div>
              <div>
                <p className="text-gray-500">IP Address</p>
                <p className="font-mono">{response.ipAddress}</p>
              </div>
            </div>
          </div>

          {/* Editable Fields */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Form Fields</h3>
            {form.fields && form.fields.length > 0 ? <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{form.fields.map(renderField)}</div> : <div className="p-4 text-center text-gray-500">No form fields found</div>}
          </div>

          {/* Additional Data Fields (if no form fields) */}
          {(!form.fields || form.fields.length === 0) && response.data && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Response Data</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(response.data).map(([key, value]) => (
                  <div key={key} className="space-y-2">
                    <Label className="text-sm font-medium capitalize">{key.replace(/_/g, " ")}</Label>
                    <Input value={typeof value === "object" ? JSON.stringify(value) : String(value || "")} onChange={(e) => handleInputChange(key, e.target.value)} className="text-sm" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isLoading}>
            <Save className="h-4 w-4 mr-2" />
            {isLoading ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EditResponseModal;

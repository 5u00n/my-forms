// Import React and necessary hooks/components
import React, { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2 } from "lucide-react";

const CLASS_RANGE_OPTIONS = ["Nursery", "LKG", "UKG", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

const FieldConfigDialog = ({ field, isOpen, onClose, onUpdate, formSettings = {}, onFormSettingsUpdate }) => {
  const [config, setConfig] = useState({});

  useEffect(() => {
    if (field) {
      setConfig(field);
    }
  }, [field]);

  const handleSave = () => {
    onUpdate(config);
    onClose();
  };

  const updateConfig = (key, value) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const updateOptions = (options) => {
    setConfig((prev) => ({ ...prev, options }));
  };

  const addOption = () => {
    const newOptions = [...(config.options || []), `Option ${(config.options?.length || 0) + 1}`];
    updateOptions(newOptions);
  };

  const removeOption = (index) => {
    const newOptions = config.options?.filter((_, i) => i !== index) || [];
    updateOptions(newOptions);
  };

  const updateOption = (index, value) => {
    const newOptions = [...(config.options || [])];
    newOptions[index] = value;
    updateOptions(newOptions);
  };

  if (!field) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Question options</DialogTitle>
        </DialogHeader>
        <div className="space-y-6 py-4">
          {/* Basic Configuration */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="fieldLabel">Field Label *</Label>
              <Input id="fieldLabel" value={config.label || ""} onChange={(e) => updateConfig("label", e.target.value)} placeholder="Enter field label" />
            </div>

            {field.type !== "separator" && (
              <div>
                <Label htmlFor="fieldPlaceholder">Placeholder Text</Label>
                <Input id="fieldPlaceholder" value={config.placeholder || ""} onChange={(e) => updateConfig("placeholder", e.target.value)} placeholder="Enter placeholder text" />
              </div>
            )}

            <div>
              <Label htmlFor="fieldDescription">Help Text</Label>
              <Textarea id="fieldDescription" value={config.description || ""} onChange={(e) => updateConfig("description", e.target.value)} placeholder={field.type === "separator" ? "Optional text to display with the separator" : "Enter help text for this field"} rows={2} />
            </div>

            {field.type !== "separator" && (
              <div className="flex items-center space-x-2">
                <Switch id="fieldRequired" checked={config.required || false} onCheckedChange={(checked) => updateConfig("required", checked)} />
                <Label htmlFor="fieldRequired">Required field</Label>
              </div>
            )}
          </div>

          {/* Special note for separator fields */}
          {field.type === "separator" && (
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Separator Field:</strong> This creates a visual divider between sections of your form. You can customize the label to show text with the separator, or leave it as "Section Divider" for a simple line.
              </p>
            </div>
          )}

          {/* Field-specific Configuration */}
          {(field.type === "select" || field.type === "multiselect" || field.type === "checkbox" || field.type === "radio" || field.type === "yesNo") && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Options</Label>
                <Button variant="outline" size="sm" onClick={addOption} title="Add a new option to this list">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Option
                </Button>
              </div>
              <div className="space-y-2">
                {config.options?.map((option, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input
                      value={option}
                      onChange={(e) => updateOption(index, e.target.value)}
                      placeholder={`Option ${index + 1}`}
                      title={`Edit option ${index + 1}`}
                    />
                    <Button variant="ghost" size="sm" onClick={() => removeOption(index)} className="text-red-500 hover:text-red-700" title="Delete this option">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {field.type === "file" && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="acceptedTypes">Accepted File Types</Label>
                <Input id="acceptedTypes" value={config.acceptedTypes || ""} onChange={(e) => updateConfig("acceptedTypes", e.target.value)} placeholder="e.g., .pdf,.doc,.jpg,.png" title="Comma-separated file extensions allowed" />
              </div>
              <div>
                <Label htmlFor="maxSize">Max File Size (MB)</Label>
                <Input id="maxSize" type="number" value={config.maxSize || ""} onChange={(e) => updateConfig("maxSize", e.target.value)} placeholder="5" title="Maximum upload file size in megabytes" />
              </div>
              <div className="flex items-center space-x-2">
                <Switch id="multipleFiles" checked={config.multiple || false} onCheckedChange={(checked) => updateConfig("multiple", checked)} />
                <Label htmlFor="multipleFiles">Allow multiple files</Label>
              </div>
            </div>
          )}

          {(field.type === "text" || field.type === "textarea") && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="minLength">Minimum Length</Label>
                <Input id="minLength" type="number" value={config.validation?.minLength || ""} onChange={(e) => updateConfig("validation", { ...config.validation, minLength: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="maxLength">Maximum Length</Label>
                <Input id="maxLength" type="number" value={config.validation?.maxLength || ""} onChange={(e) => updateConfig("validation", { ...config.validation, maxLength: e.target.value })} />
              </div>
            </div>
          )}

          {field.type === "number" && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="minValue">Minimum Value</Label>
                <Input id="minValue" type="number" value={config.validation?.min || ""} onChange={(e) => updateConfig("validation", { ...config.validation, min: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="maxValue">Maximum Value</Label>
                <Input id="maxValue" type="number" value={config.validation?.max || ""} onChange={(e) => updateConfig("validation", { ...config.validation, max: e.target.value })} />
              </div>
            </div>
          )}

          {(field.type === "studentSelect" || field.type === "classSelect" || field.type === "subjectSelect") && onFormSettingsUpdate && (
            <div className="space-y-4 pt-2 border-t border-gray-200 dark:border-gray-700">
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 pt-2">Limit data for this form</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {field.type === "classSelect" && "Select which classes to show in the dropdown. Leave all unchecked to include all."}
                {field.type === "subjectSelect" && "Select which classes to include (when relevant). Leave all unchecked to include all."}
                {field.type === "studentSelect" && "Select which classes and students to include. Leave all classes unchecked to include all."}
              </p>
              <div className="space-y-2">
                <Label className="text-sm">Limit data by class (optional)</Label>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {field.type === "classSelect" && "Select which classes to include. Leave all unchecked to include all."}
                  {(field.type === "studentSelect" || field.type === "subjectSelect") && "Select which classes to include in the dropdown. Leave all unchecked to include all."}
                </p>
                <div className="flex flex-wrap gap-2">
                  {CLASS_RANGE_OPTIONS.map((cls) => {
                    const filters = formSettings.studentClassFilters || { classRange: [], gender: "all" };
                    const classRange = Array.isArray(filters.classRange) ? filters.classRange : [];
                    const checked = classRange.includes(cls);
                    return (
                      <label key={cls} className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => {
                            const next = checked ? classRange.filter((c) => c !== cls) : [...classRange, cls].sort((a, b) => CLASS_RANGE_OPTIONS.indexOf(a) - CLASS_RANGE_OPTIONS.indexOf(b));
                            onFormSettingsUpdate({
                              ...formSettings,
                              studentClassFilters: { ...filters, classRange: next },
                            });
                          }}
                        />
                        <span className="text-sm">{cls}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              {field.type === "studentSelect" && (
                <div className="space-y-2">
                  <Label htmlFor="filterGender" className="text-sm">Limit students by gender</Label>
                  <Select
                    value={(formSettings.studentClassFilters || {}).gender || "all"}
                    onValueChange={(v) => {
                      const filters = formSettings.studentClassFilters || { classRange: [], gender: "all" };
                      onFormSettingsUpdate({
                        ...formSettings,
                        studentClassFilters: { ...filters, gender: v },
                      });
                    }}
                  >
                    <SelectTrigger id="filterGender" className="w-full max-w-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave}>Save Changes</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

FieldConfigDialog.propTypes = {
  field: PropTypes.object.isRequired,
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onUpdate: PropTypes.func.isRequired,
  formSettings: PropTypes.object,
  onFormSettingsUpdate: PropTypes.func,
};

export default FieldConfigDialog;

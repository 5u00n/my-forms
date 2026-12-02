import React, { useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { Upload, Plus, FileText, Image, Star, Trash2 } from "lucide-react";
import { Droppable, Draggable } from "@hello-pangea/dnd";

/**
 * @param {object} props
 * @param {object} props.field - Field config
 * @param {boolean} props.preview - Preview (respondent) mode vs builder mode
 * @param {boolean} [props.responseOnly] - If true, render only the response area (no label/required/description). Used when FormBuilder owns the question row.
 * @param {function} [props.onOptionsChange] - (options: string[]) => void. When provided in builder + responseOnly, choice types show inline "Add option" and edit/delete.
 */
const FormFieldRenderer = ({ field, preview, responseOnly = false, onOptionsChange, studentIdPrefix }) => {
  const [value, setValue] = useState("");
  const [selectedOptions, setSelectedOptions] = useState([]);

  const isBuilderChoice = !preview && responseOnly && onOptionsChange && ["select", "multiselect", "checkbox", "radio", "yesNo"].includes(field.type);
  const options = field.options || [];
  const handleAddOption = () => {
    const newOptions = [...options, `Option ${options.length + 1}`];
    onOptionsChange(newOptions);
  };
  const handleOptionChange = (index, newVal) => {
    const newOptions = [...options];
    newOptions[index] = newVal;
    onOptionsChange(newOptions);
  };
  const handleRemoveOption = (index) => {
    onOptionsChange(options.filter((_, i) => i !== index));
  };

  const renderField = () => {
    switch (field.type) {
      case "text":
      case "email":
      case "phone":
        return <Input placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`} value={preview ? value : ""} onChange={preview ? (e) => setValue(e.target.value) : undefined} disabled={!preview} />;
      case "number":
        return <Input type="number" placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`} value={preview ? value : ""} onChange={preview ? (e) => setValue(e.target.value) : undefined} disabled={!preview} min={field.validation?.min || undefined} max={field.validation?.max || undefined} />;
      case "textarea":
        return <Textarea placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`} value={preview ? value : ""} onChange={preview ? (e) => setValue(e.target.value) : undefined} disabled={!preview} rows={4} />;
      case "date":
        return <Input type="date" value={preview ? value : ""} onChange={preview ? (e) => setValue(e.target.value) : undefined} disabled={!preview} />;
      case "time":
        return <Input type="time" value={preview ? value : ""} onChange={preview ? (e) => setValue(e.target.value) : undefined} disabled={!preview} />;
      case "datetime":
        return <Input type="datetime-local" value={preview ? value : ""} onChange={preview ? (e) => setValue(e.target.value) : undefined} disabled={!preview} />;
      case "url":
        return <Input type="url" placeholder={field.placeholder || "https://example.com"} value={preview ? value : ""} onChange={preview ? (e) => setValue(e.target.value) : undefined} disabled={!preview} />;
      case "address":
        return (
          <div className="space-y-2">
            {field.lines?.map((line, idx) => (
              <Input
                key={idx}
                placeholder={line}
                value={preview ? (Array.isArray(value) ? value[idx] : "") : ""}
                onChange={
                  preview
                    ? (e) => {
                        const newValue = Array.isArray(value) ? [...value] : [];
                        newValue[idx] = e.target.value;
                        setValue(newValue);
                      }
                    : undefined
                }
                disabled={!preview}
              />
            ))}
          </div>
        );
      case "select":
        if (isBuilderChoice) {
          return (
            <div className="space-y-2">
              {options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input value={option} onChange={(e) => handleOptionChange(index, e.target.value)} className="flex-1 h-8 text-sm bg-transparent border-0 border-b border-gray-200 dark:border-gray-600 rounded-none focus-visible:ring-0 focus-visible:border-blue-500" placeholder="Option" title={`Edit option ${index + 1}`} />
                  <Button type="button" variant="ghost" size="sm" onClick={() => handleRemoveOption(index)} className="shrink-0 h-8 w-8 p-0 text-gray-400 hover:text-red-600" title="Delete this option">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="ghost" size="sm" onClick={handleAddOption} className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 -ml-1" title="Add a new choice option">
                <Plus className="h-4 w-4 mr-1 inline" />
                Add option
              </Button>
            </div>
          );
        }
        return (
          <Select disabled={!preview} value={preview ? value : ""} onValueChange={preview ? setValue : undefined}>
            <SelectTrigger title="Dropdown selection preview">
              <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map((option, index) => (
                <SelectItem key={index} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case "multiselect":
        if (isBuilderChoice) {
          return (
            <div className="space-y-2">
              {options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Input value={option} onChange={(e) => handleOptionChange(index, e.target.value)} className="flex-1 h-8 text-sm bg-transparent border-0 border-b border-gray-200 dark:border-gray-600 rounded-none focus-visible:ring-0 focus-visible:border-blue-500" placeholder="Option" title={`Edit option ${index + 1}`} />
                  <Button type="button" variant="ghost" size="sm" onClick={() => handleRemoveOption(index)} className="shrink-0 h-8 w-8 p-0 text-gray-400 hover:text-red-600" title="Delete this option">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="ghost" size="sm" onClick={handleAddOption} className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 -ml-1" title="Add a new choice option">
                <Plus className="h-4 w-4 mr-1 inline" />
                Add option
              </Button>
            </div>
          );
        }
        return (
          <div className="space-y-2">
            <Select
              disabled={!preview}
              onValueChange={
                preview
                  ? (val) => {
                      const current = Array.isArray(value) ? value : [];
                      if (!current.includes(val)) {
                        setValue([...current, val]);
                      }
                    }
                  : undefined
              }>
              <SelectTrigger>
                <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
              </SelectTrigger>
              <SelectContent>
                {field.options?.map((option, index) => (
                  <SelectItem key={index} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {preview && Array.isArray(value) && value.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {value.map((val, idx) => (
                  <Badge key={idx} variant="secondary" className="flex items-center gap-1">
                    {val}
                    <button type="button" onClick={() => setValue(value.filter((v) => v !== val))} className="ml-1 hover:text-red-600">
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
        );
      case "studentSelect":
      case "classSelect":
        return (
          <Select disabled={!preview} value={preview ? value : ""} onValueChange={preview ? setValue : undefined}>
            <SelectTrigger>
              <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map((option, index) => (
                <SelectItem key={index} value={typeof option === "object" ? option.id || option.value : option}>
                  {typeof option === "object" ? option.name || option.label : option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case "rating":
        return (
          <div className="flex items-center gap-1">
            {Array.from({ length: field.maxRating || 5 }).map((_, index) => (
              <button key={index} type="button" disabled={!preview} onClick={() => preview && setValue(index + 1)} className={`text-2xl ${preview ? "cursor-pointer hover:scale-110" : "cursor-default"} transition-transform`}>
                <Star className={`h-6 w-6 ${(preview ? value : 0) > index ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`} />
              </button>
            ))}
            {preview && value && (
              <span className="ml-2 text-sm text-gray-600">
                {value}/{field.maxRating || 5}
              </span>
            )}
          </div>
        );
      case "scale":
        return (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">{field.minLabel || "Poor"}</span>
              <span className="text-xs text-gray-500">{field.maxLabel || "Excellent"}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">{field.min || 1}</span>
              <input type="range" min={field.min || 1} max={field.max || 10} value={preview ? value || field.min || 1 : field.min || 1} onChange={preview ? (e) => setValue(parseInt(e.target.value)) : undefined} disabled={!preview} className="flex-1" />
              <span className="text-sm text-gray-600">{field.max || 10}</span>
            </div>
            {preview && value && <div className="text-center text-sm font-medium text-gray-700">{value}</div>}
          </div>
        );
      case "image":
        return (
          <div className="space-y-4">
            <div className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${!preview ? "border-gray-200 bg-gray-50" : "border-gray-300 dark:border-gray-600 hover:border-gray-400"}`}>
              <Image className={`h-8 w-8 mx-auto mb-2 ${!preview ? "text-gray-300" : "text-gray-400"}`} />
              <div className="space-y-1 mb-4">
                <p className={`text-sm ${!preview ? "text-gray-400" : "text-gray-600 dark:text-gray-400"}`}>{!preview ? "Image upload disabled - preview mode" : "Click to upload image or drag and drop"}</p>
                {preview && field.maxSize && <p className="text-xs text-gray-500">Max size: {field.maxSize}MB</p>}
              </div>
              {preview && <input type="file" accept="image/*" className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />}
            </div>
          </div>
        );
      case "checkbox":
        if (isBuilderChoice) {
          return (
            <div className="space-y-2">
              {options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Checkbox disabled className="shrink-0" />
                  <Input value={option} onChange={(e) => handleOptionChange(index, e.target.value)} className="flex-1 h-8 text-sm bg-transparent border-0 border-b border-gray-200 dark:border-gray-600 rounded-none focus-visible:ring-0 focus-visible:border-blue-500" placeholder="Option" />
                  <Button type="button" variant="ghost" size="sm" onClick={() => handleRemoveOption(index)} className="shrink-0 h-8 w-8 p-0 text-gray-400 hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="ghost" size="sm" onClick={handleAddOption} className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 -ml-1">
                <Plus className="h-4 w-4 mr-1 inline" />
                Add option
              </Button>
            </div>
          );
        }
        return (
          <div className="space-y-3">
            {field.options?.map((option, index) => (
              <div key={index} className="flex items-center space-x-3">
                <Checkbox
                  id={`${field.id}_${index}`}
                  checked={preview ? selectedOptions.includes(option) : false}
                  onCheckedChange={
                    preview
                      ? (checked) => {
                          if (checked) {
                            setSelectedOptions([...selectedOptions, option]);
                          } else {
                            setSelectedOptions(selectedOptions.filter((o) => o !== option));
                          }
                        }
                      : undefined
                  }
                  disabled={!preview}
                />
                <label htmlFor={`${field.id}_${index}`} className={`text-sm font-medium ${!preview ? "text-gray-400" : "text-gray-700 dark:text-gray-300"}`}>
                  {option}
                </label>
              </div>
            ))}
          </div>
        );
      case "yesNo":
      case "radio":
        if (isBuilderChoice) {
          return (
            <div className="space-y-2">
              {options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full border-2 border-gray-400 dark:border-gray-500 shrink-0" aria-hidden />
                  <Input value={option} onChange={(e) => handleOptionChange(index, e.target.value)} className="flex-1 h-8 text-sm bg-transparent border-0 border-b border-gray-200 dark:border-gray-600 rounded-none focus-visible:ring-0 focus-visible:border-blue-500" placeholder="Option" title={`Edit option ${index + 1}`} />
                  <Button type="button" variant="ghost" size="sm" onClick={() => handleRemoveOption(index)} className="shrink-0 h-8 w-8 p-0 text-gray-400 hover:text-red-600" title="Delete this option">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="ghost" size="sm" onClick={handleAddOption} className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 -ml-1" title="Add a new choice option">
                <Plus className="h-4 w-4 mr-1 inline" />
                Add option
              </Button>
            </div>
          );
        }
        return (
          <RadioGroup value={preview ? value : ""} onValueChange={preview ? setValue : undefined} disabled={!preview} className="space-y-3">
            {field.options?.map((option, index) => (
              <div key={index} className="flex items-center space-x-3 ml-6 mt-2">
                <RadioGroupItem value={option} id={`${field.id}_${index}`} disabled={!preview} />
                <label htmlFor={`${field.id}_${index}`} className={`text-sm font-medium ${!preview ? "text-gray-400" : "text-gray-700 dark:text-gray-300"}`}>
                  {option}
                </label>
              </div>
            ))}
          </RadioGroup>
        );
      case "file":
        return (
          <div className="space-y-4">
            <div className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${!preview ? "border-gray-200 bg-gray-50" : "border-gray-300 dark:border-gray-600 hover:border-gray-400"}`}>
              <Upload className={`h-8 w-8 mx-auto mb-2 ${!preview ? "text-gray-300" : "text-gray-400"}`} />
              <div className="space-y-1 mb-4">
                <p className={`text-sm ${!preview ? "text-gray-400" : "text-gray-600 dark:text-gray-400"}`}>{!preview ? "File upload disabled - preview mode" : field.multiple ? "Click to upload files or drag and drop" : "Click to upload file or drag and drop"}</p>
                {preview && field.acceptedTypes && <p className="text-xs text-gray-500">Accepted: {field.acceptedTypes}</p>}
                {preview && field.maxSize && <p className="text-xs text-gray-500">Max size: {field.maxSize}MB per file</p>}
              </div>
              {preview && <input type="file" multiple={field.multiple} accept={field.acceptedTypes} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />}
            </div>
          </div>
        );
      case "repeatableSection":
        return (
          <div className="border-2 border-dashed border-purple-300 dark:border-purple-700 rounded-lg p-4 mb-4 bg-purple-50/30 dark:bg-purple-900/20">
            <div className="flex items-center gap-2 mb-2">
              <Plus className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              <span className="font-semibold text-purple-700 dark:text-purple-200">{field.label || "Repeatable Section"}</span>
            </div>
            <Droppable droppableId={field.id} type="form-field">
              {(provided, snapshot) => (
                <div ref={provided.innerRef} {...provided.droppableProps} className={`space-y-4 min-h-[40px] ${snapshot.isDraggingOver ? "bg-purple-100/50 dark:bg-purple-900/40" : ""}`}>
                  {field.fields && field.fields.length > 0 ? (
                    field.fields.map((childField, idx) => (
                      <Draggable key={childField.id} draggableId={childField.id} index={idx}>
                        {(provided, snapshot) => (
                          <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} className={`border border-purple-200 dark:border-purple-700 rounded p-2 bg-white dark:bg-gray-900 ${snapshot.isDragging ? "shadow-lg" : ""}`}>
                            <FormFieldRenderer field={childField} preview={preview} />
                          </div>
                        )}
                      </Draggable>
                    ))
                  ) : (
                    <div className="text-xs text-gray-400 dark:text-gray-500 italic">Drop fields here to add to this section.</div>
                  )}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
            {preview && (
              <Button type="button" variant="outline" size="sm" className="mt-4 flex items-center gap-2 text-purple-700 dark:text-purple-200 border-purple-300 dark:border-purple-700">
                <Plus className="h-4 w-4" /> Add one more entry
              </Button>
            )}
          </div>
        );
      case "separator":
        return (
          <div className="flex items-center justify-center py-4">
            <div className="flex-1 border-t border-gray-300 dark:border-gray-600"></div>
            {field.label && field.label !== "Separator" && (
              <>
                <span className="px-4 text-sm text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-900">{field.label}</span>
                <div className="flex-1 border-t border-gray-300 dark:border-gray-600"></div>
              </>
            )}
          </div>
        );
      case "studentId":
        return (
          <div className="flex">
            <span className="flex-shrink-0 text-gray-500 dark:text-gray-400 my-2 text-sm font-bold">{studentIdPrefix}</span>
            <Input placeholder={field.placeholder || "Enter Student ID"} value={preview ? value : ""} onChange={preview ? (e) => setValue(e.target.value) : undefined} disabled={!preview} />
          </div>
        );

      default:
        return <div className="text-gray-500">Unsupported field type</div>;
    }
  };

  if (responseOnly) {
    return <div className="relative">{renderField()}</div>;
  }

  //console.log("Rendering field:", field);

  return (
    <div className="space-y-1 sm:space-y-2 isolate">
      {field.type === "separator" ? (
        renderField()
      ) : (
        <>
          <div className="flex items-center gap-1 sm:gap-2">
            <Label className={`text-xs sm:text-sm font-medium ${!preview ? "text-gray-400" : "text-gray-700 dark:text-gray-300"}`}>{field.label}</Label>
            {field.required && (
              <Badge variant="destructive" className="text-[10px] sm:text-xs px-1.5 sm:px-2 py-0">
                Required
              </Badge>
            )}
          </div>
          {field.description && <p className={`text-[11px] sm:text-xs ${!preview ? "text-gray-400" : "text-gray-500 dark:text-gray-400"}`}>{field.description}</p>}
          <div className="relative">{renderField()}</div>
        </>
      )}
    </div>
  );
};

export default FormFieldRenderer;

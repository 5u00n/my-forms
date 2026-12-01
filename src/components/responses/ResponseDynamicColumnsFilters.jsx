import React, { useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

const ResponseDynamicColumnsFilters = ({ fields = [], responseData = [], selectedFilters = {}, onFilterChange }) => {
  const [responseOptions, setResponseOptions] = React.useState({});

  // Filter out fields that are not suitable for filters
  const filterableFields = fields.filter(
    (field) => !["file", "separator", "repeatableSection"].includes(field.type)
  );

  useEffect(() => {
    const options = {};
    filterableFields.forEach((field) => {
      const valueCounts = {};

      responseData.forEach((response) => {
        if (!response || !response.data) return;
        const val = response.data[field.id];

        // Extract display value(s) for options
        let vals = [];
        if (["studentSelect", "classSelect", "subjectSelect"].includes(field.type)) {
          const ref = response.data[`${field.id}_ref`];
          if (ref && typeof ref === "object") {
            vals = [[ref.name, ref.class, ref.section].filter(Boolean).join(" – ")];
          } else if (val) {
            vals = [String(val)];
          }
        } else if (Array.isArray(val)) {
          vals = val.map(v => String(v ?? ""));
        } else if (val !== null && val !== undefined) {
          vals = [String(val)];
        }

        vals.forEach((v) => {
          const trimmed = v.trim();
          if (trimmed) {
            valueCounts[trimmed] = (valueCounts[trimmed] || 0) + 1;
          }
        });
      });

      options[field.id] = Object.entries(valueCounts)
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => a.value.localeCompare(b.value));
    });

    setResponseOptions(options);
  }, [fields, responseData]);

  if (filterableFields.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-4 items-center">
      {filterableFields.map((field) => {
        const options = responseOptions[field.id] || [];
        const currentValue = selectedFilters[field.id] || "all";

        return (
          <div key={field.id} className="flex flex-col gap-1.5 min-w-[160px]">
            <Label htmlFor={`filter-${field.id}`} className="text-xs font-semibold text-gray-500 dark:text-gray-400">
              {field.label}
            </Label>
            <Select
              id={`filter-${field.id}`}
              value={currentValue}
              onValueChange={(val) => onFilterChange(field.id, val)}
            >
              <SelectTrigger className="h-9 text-xs dark:bg-gray-800 dark:border-gray-700">
                <SelectValue placeholder={`All ${field.label}`} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">
                  All {field.label}
                </SelectItem>
                {options.map((option) => (
                  <SelectItem key={option.value} value={option.value} className="text-xs">
                    {option.value} ({option.count})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );
      })}
    </div>
  );
};

export default ResponseDynamicColumnsFilters;

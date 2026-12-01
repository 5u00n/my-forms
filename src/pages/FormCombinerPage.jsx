import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Layers, FileSpreadsheet, RefreshCw, CheckCircle2, ArrowRight } from "lucide-react";
import ExcelJS from "exceljs";
import { toast } from "@/lib/toast";
import formService from "@/services/formService";
import { useFormStore } from "@/stores/formStore";

export default function FormCombinerPage() {
  const { forms, loadForms } = useFormStore();
  const [selectedFormIds, setSelectedFormIds] = useState([]);
  const [combinedData, setCombinedData] = useState([]);
  const [combinedHeaders, setCombinedHeaders] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    loadForms();
  }, []);

  const handleToggleForm = (formId) => {
    if (selectedFormIds.includes(formId)) {
      setSelectedFormIds(selectedFormIds.filter((id) => id !== formId));
    } else {
      setSelectedFormIds([...selectedFormIds, formId]);
    }
  };

  const handleCombine = async () => {
    if (selectedFormIds.length < 2) {
      toast.error("Please select at least 2 forms to combine");
      return;
    }

    setIsProcessing(true);
    try {
      const selectedForms = forms.filter((f) => selectedFormIds.includes(f.id));
      const headersSet = new Set(["Form Source", "Submission ID", "Submitted At"]);
      const allRows = [];

      for (const form of selectedForms) {
        const responses = await formService.getResponses(form.id);
        const fields = form.fields || [];

        fields.forEach((field) => {
          headersSet.add(field.label || field.id);
        });

        responses.forEach((res) => {
          const row = {
            "Form Source": form.title || form.name || form.id,
            "Submission ID": res.id,
            "Submitted At": res.submittedAt ? new Date(res.submittedAt).toLocaleString() : "",
          };

          fields.forEach((field) => {
            let val = res.data?.[field.id];
            if (Array.isArray(val)) val = val.join(", ");
            else if (typeof val === "object" && val !== null) val = JSON.stringify(val);
            row[field.label || field.id] = val !== undefined ? val : "";
          });

          allRows.push(row);
        });
      }

      setCombinedHeaders(Array.from(headersSet));
      setCombinedData(allRows);
      toast.success(`Successfully combined ${allRows.length} total responses!`);
    } catch (err) {
      toast.error("Error combining forms: " + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExport = async () => {
    if (!combinedData.length) return;
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Combined Data");

      if (combinedHeaders.length > 0) {
        worksheet.columns = combinedHeaders.map((h) => ({ header: h, key: h, width: Math.max(15, h.length + 4) }));
        combinedData.forEach((row) => worksheet.addRow(row));
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Combined_Forms_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);

      toast.success("Excel exported successfully!");
    } catch (err) {
      toast.error("Failed to export Excel: " + err.message);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Form Combiner</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Select multiple forms to merge responses into a unified dataset for aggregate reporting.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left: Form selector */}
        <Card className="rounded-xl border border-border/80 bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Select Forms to Combine</span>
            <Badge variant="outline">{selectedFormIds.length} selected</Badge>
          </div>

          <div className="space-y-2 max-h-[350px] overflow-auto pr-1">
            {forms.map((form) => {
              const isChecked = selectedFormIds.includes(form.id);
              return (
                <div
                  key={form.id}
                  onClick={() => handleToggleForm(form.id)}
                  className={`flex items-center space-x-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    isChecked ? "border-primary bg-primary/5" : "border-border/60 hover:bg-muted/40"
                  }`}
                >
                  <Checkbox checked={isChecked} onCheckedChange={() => handleToggleForm(form.id)} />
                  <div className="flex-1 overflow-hidden leading-tight">
                    <p className="text-xs font-medium truncate text-foreground">{form.title}</p>
                    <p className="text-[11px] text-muted-foreground">{form.responseCount || 0} responses</p>
                  </div>
                </div>
              );
            })}
          </div>

          <Button
            className="w-full h-9 text-xs gap-1.5"
            onClick={handleCombine}
            disabled={selectedFormIds.length < 2 || isProcessing}
          >
            {isProcessing ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Layers className="h-3.5 w-3.5" />}
            <span>{isProcessing ? "Combining Datasets..." : "Combine Selected Forms"}</span>
          </Button>
        </Card>

        {/* Right: Results Preview */}
        <div className="md:col-span-2 space-y-4">
          <Card className="rounded-xl border border-border/80 bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold">Combined Dataset Preview</h3>
                <p className="text-xs text-muted-foreground">
                  {combinedData.length} records merged across {selectedFormIds.length} forms
                </p>
              </div>

              {combinedData.length > 0 && (
                <Button
                  size="sm"
                  onClick={handleExport}
                  className="h-8 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Export Consolidated Excel</span>
                </Button>
              )}
            </div>

            {combinedData.length === 0 ? (
              <div className="py-16 text-center border-dashed border rounded-xl text-muted-foreground">
                <Layers className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-xs">Select at least 2 forms and click "Combine Selected Forms" to view merged data.</p>
              </div>
            ) : (
              <div className="rounded-lg border overflow-x-auto max-h-[450px]">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      {combinedHeaders.map((header) => (
                        <TableHead key={header} className="text-xs whitespace-nowrap">
                          {header}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {combinedData.slice(0, 15).map((row, idx) => (
                      <TableRow key={idx}>
                        {combinedHeaders.map((header) => (
                          <TableCell key={header} className="text-xs whitespace-nowrap max-w-[200px] truncate">
                            {row[header] !== undefined ? String(row[header]) : "-"}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

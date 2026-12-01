import React, { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "@/lib/toast";
import ExcelJS from "exceljs";
import {
  ArrowLeft,
  FileSpreadsheet,
  RefreshCw,
  MessageSquare,
  BarChart3,
  Table as TableIcon,
  CheckCircle2,
  ExternalLink,
  Edit3,
} from "lucide-react";
import formService from "@/services/formService";
import { useFormStore } from "@/stores/formStore";

import StatsCards from "@/components/responses/StatsCards";
import FiltersAndActions from "@/components/responses/FiltersAndActions";
import ResponsesTable from "@/components/responses/ResponsesTable";
import ResponseDetailModal from "@/components/responses/ResponseDetailModal";
import SummaryCharts from "@/components/responses/SummaryCharts";
import ResponseAnswerComparisonTab from "@/components/responses/ResponseAnswerComparisonTab";
import EditResponseModal from "@/components/responses/EditResponseModal";

export default function ResponseViewerPage() {
  const { formId } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState(null);
  const [responses, setResponses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("summary");
  const [selectedResponse, setSelectedResponse] = useState(null);
  const [editingResponse, setEditingResponse] = useState(null);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState("");
  const [dateRange, setDateRange] = useState("all");

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [formData, responseList] = await Promise.all([
        formService.getFormById(formId),
        formService.getResponses(formId),
      ]);

      if (!formData) {
        toast.error("Form not found");
        navigate("/forms");
        return;
      }

      setForm(formData);
      setResponses(responseList || []);
    } catch (err) {
      toast.error("Error loading responses: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [formId]);

  // Export to Excel
  const handleExportExcel = async () => {
    if (!responses.length) {
      toast.info("No responses to export");
      return;
    }

    try {
      const fields = form?.fields || [];
      const exportData = responses.map((res, index) => {
        const row = {
          "Response #": index + 1,
          "Submission ID": res.id,
          "Submitted At": res.submittedAt ? new Date(res.submittedAt).toLocaleString() : "",
          "Submitted By": typeof res.submittedBy === "object" ? res.submittedBy?.email || res.submittedBy?.name : res.submittedBy || "Anonymous",
        };

        fields.forEach((field) => {
          let val = res.data?.[field.id];
          if (Array.isArray(val)) val = val.join(", ");
          else if (typeof val === "object" && val !== null) val = JSON.stringify(val);
          row[field.label || field.id] = val !== undefined ? val : "";
        });

        return row;
      });

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Responses");

      if (exportData.length > 0) {
        const headers = Object.keys(exportData[0]);
        worksheet.columns = headers.map((h) => ({ header: h, key: h, width: Math.max(15, h.length + 4) }));
        exportData.forEach((row) => worksheet.addRow(row));
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const titleSlug = (form?.title || "form").toLowerCase().replace(/[^a-z0-9]/g, "_");
      const a = document.createElement("a");
      a.href = url;
      a.download = `${titleSlug}_responses_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);

      toast.success("Excel report exported successfully!");
    } catch (err) {
      toast.error("Failed to export Excel: " + err.message);
    }
  };

  const handleDeleteResponse = async (responseId) => {
    try {
      await formService.deleteResponse(formId, responseId);
      setResponses(responses.filter((r) => r.id !== responseId));
      if (selectedResponse?.id === responseId) setSelectedResponse(null);
      toast.success("Response deleted");
    } catch (err) {
      toast.error("Failed to delete response: " + err.message);
    }
  };

  // Filtered responses
  const filteredResponses = useMemo(() => {
    let list = [...responses];

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter((res) => {
        return Object.values(res.data || {}).some((v) =>
          String(v).toLowerCase().includes(q)
        );
      });
    }

    return list;
  }, [responses, searchTerm]);

  if (isLoading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-3">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading responses...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/forms")}
            className="h-8 w-8"
            title="Back to Forms"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground truncate max-w-md">
                {form?.title || "Form"} Responses
              </h1>
              <Badge variant="outline" className="text-xs h-5">
                {responses.length} total
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {form?.description || "Submissions & Data Overview"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            className="h-9 gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Refresh</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/forms/builder/${formId}`)}
            className="h-9 gap-1.5"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit Form</span>
          </Button>

          <Button
            size="sm"
            onClick={handleExportExcel}
            className="h-9 gap-1.5 shadow-sm bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Export to Excel</span>
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <StatsCards
        responses={responses}
        formFields={form?.fields || []}
        formTitle={form?.title}
      />

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <div className="flex items-center justify-between border-b pb-2">
          <TabsList className="bg-muted/60">
            <TabsTrigger value="summary" className="gap-1.5 text-xs">
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Summary & Charts</span>
            </TabsTrigger>
            <TabsTrigger value="table" className="gap-1.5 text-xs">
              <TableIcon className="h-3.5 w-3.5" />
              <span>Individual Submissions ({responses.length})</span>
            </TabsTrigger>
            <TabsTrigger value="comparison" className="gap-1.5 text-xs">
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Answer Comparison</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Tab 1: Summary Charts */}
        <TabsContent value="summary" className="space-y-6 pt-2">
          <SummaryCharts formFields={form?.fields || []} responses={responses} />
        </TabsContent>

        {/* Tab 2: Table */}
        <TabsContent value="table" className="space-y-4 pt-2">
          <FiltersAndActions
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            totalCount={responses.length}
            filteredCount={filteredResponses.length}
            onExportExcel={handleExportExcel}
          />

          <ResponsesTable
            formFields={form?.fields || []}
            responses={filteredResponses}
            onViewDetails={(res) => setSelectedResponse(res)}
            onEdit={(res) => setEditingResponse(res)}
            onDelete={(res) => handleDeleteResponse(res.id)}
          />
        </TabsContent>

        {/* Tab 3: Comparison */}
        <TabsContent value="comparison" className="pt-2">
          <ResponseAnswerComparisonTab
            formFields={form?.fields || []}
            responses={responses}
          />
        </TabsContent>
      </Tabs>

      {/* Response Detail Modal */}
      {selectedResponse && (
        <ResponseDetailModal
          isOpen={Boolean(selectedResponse)}
          onClose={() => setSelectedResponse(null)}
          response={selectedResponse}
          formFields={form?.fields || []}
        />
      )}

      {/* Edit Response Modal */}
      {editingResponse && (
        <EditResponseModal
          isOpen={Boolean(editingResponse)}
          onClose={() => setEditingResponse(null)}
          response={editingResponse}
          formFields={form?.fields || []}
          onSave={async (updatedData) => {
            await formService.submitResponse(formId, updatedData);
            await loadData();
            setEditingResponse(null);
            toast.success("Response updated");
          }}
        />
      )}
    </div>
  );
}

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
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
  Edit3,
} from "lucide-react";
import formService from "@/services/formService";

import StatsCards from "@/components/responses/StatsCards";
import FiltersAndActions from "@/components/responses/FiltersAndActions";
import ResponsesTable from "@/components/responses/ResponsesTable";
import ResponseDetailModal from "@/components/responses/ResponseDetailModal";
import SummaryCharts from "@/components/responses/SummaryCharts";
import ResponseAnswerComparisonTab from "@/components/responses/ResponseAnswerComparisonTab";

export default function ResponseViewerPage() {
  const { formId } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState(null);
  const [responses, setResponses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("summary");
  const [selectedResponse, setSelectedResponse] = useState(null);
  const [showResponseModal, setShowResponseModal] = useState(false);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dedupeMode, setDedupeMode] = useState("all");
  const [dynamicFilters, setDynamicFilters] = useState({});
  const [selectedResponses, setSelectedResponses] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 25;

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
      setResponses((prev) => prev.filter((r) => r.id !== responseId));
      setSelectedResponses((prev) => prev.filter((id) => id !== responseId));
      if (selectedResponse?.id === responseId) {
        setSelectedResponse(null);
        setShowResponseModal(false);
      }
      toast.success("Response deleted");
    } catch (err) {
      toast.error("Failed to delete response: " + err.message);
    }
  };

  const handleViewResponse = (response) => {
    setSelectedResponse(response);
    setShowResponseModal(true);
  };

  const handleStatusChange = async (responseId, status) => {
    try {
      await formService.updateResponseStatus(formId, responseId, status);
      setResponses((prev) =>
        prev.map((r) => (r.id === responseId ? { ...r, status } : r))
      );
      toast.success(`Status updated to ${status}`);
    } catch (err) {
      toast.error("Failed to update status: " + err.message);
    }
  };

  const handleUpdateResponse = (responseId, updatedResponse) => {
    setResponses((prev) =>
      prev.map((r) => (r.id === responseId ? updatedResponse : r))
    );
  };

  // Summary stats
  const stats = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    let today = 0;
    let thisMonth = 0;
    responses.forEach((r) => {
      const ts = r.submittedAt ? new Date(r.submittedAt).getTime() : 0;
      if (ts >= startOfToday) today += 1;
      if (ts >= startOfMonth) thisMonth += 1;
    });

    return {
      total: responses.length,
      today,
      thisMonth,
    };
  }, [responses]);

  // Duplicate detection based on normalized response payload
  const dedupeInfo = useMemo(() => {
    const seen = new Set();
    const duplicateIds = new Set();

    responses.forEach((r) => {
      const dataEntries = Object.entries(r.data || {})
        .filter(([, val]) => val !== undefined && val !== null && val !== "")
        .sort(([a], [b]) => a.localeCompare(b));
      const fingerprint = JSON.stringify(dataEntries);
      if (seen.has(fingerprint)) {
        duplicateIds.add(r.id);
      } else {
        seen.add(fingerprint);
      }
    });

    return {
      duplicateIds,
      dedupeStats: {
        unique: seen.size,
        duplicates: duplicateIds.size,
      },
    };
  }, [responses]);

  // Filtered responses
  const filteredResponses = useMemo(() => {
    let list = [...responses];

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter((res) =>
        Object.values(res.data || {}).some((v) =>
          String(v).toLowerCase().includes(q)
        )
      );
    }

    if (dateFilter !== "all") {
      const now = new Date();
      let cutoff = 0;
      if (dateFilter === "today") {
        cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      } else if (dateFilter === "week") {
        cutoff = now.getTime() - 7 * 24 * 60 * 60 * 1000;
      } else if (dateFilter === "month") {
        cutoff = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      }
      list = list.filter((res) => {
        const ts = res.submittedAt ? new Date(res.submittedAt).getTime() : 0;
        return ts >= cutoff;
      });
    }

    if (statusFilter !== "all") {
      list = list.filter((res) => (res.status || "pending") === statusFilter);
    }

    if (dedupeMode === "unique") {
      list = list.filter((res) => !dedupeInfo.duplicateIds.has(res.id));
    } else if (dedupeMode === "duplicates") {
      list = list.filter((res) => dedupeInfo.duplicateIds.has(res.id));
    }

    const activeDynamicEntries = Object.entries(dynamicFilters).filter(
      ([, v]) => v && v !== "all"
    );
    if (activeDynamicEntries.length > 0) {
      list = list.filter((res) =>
        activeDynamicEntries.every(([fieldId, filterVal]) => {
          const val = res.data?.[fieldId];
          if (Array.isArray(val)) return val.map(String).includes(String(filterVal));
          return String(val ?? "") === String(filterVal);
        })
      );
    }

    return list;
  }, [responses, searchTerm, dateFilter, statusFilter, dedupeMode, dedupeInfo, dynamicFilters]);

  const totalPages = Math.max(1, Math.ceil(filteredResponses.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const currentResponses = filteredResponses.slice(startIndex, endIndex);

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
        stats={stats}
        dedupeStats={dedupeInfo.dedupeStats}
        dedupeMode={dedupeMode}
        setDedupeMode={setDedupeMode}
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
          <SummaryCharts form={form} filteredResponses={filteredResponses} />
        </TabsContent>

        {/* Tab 2: Table */}
        <TabsContent value="table" className="space-y-4 pt-2">
          <FiltersAndActions
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            dateFilter={dateFilter}
            setDateFilter={setDateFilter}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            dedupeMode={dedupeMode}
            setDedupeMode={setDedupeMode}
            selectedResponses={selectedResponses}
            fields={form?.fields || []}
            responseData={responses}
            dynamicFilters={dynamicFilters}
            setDynamicFilters={setDynamicFilters}
          />

          <ResponsesTable
            currentResponses={currentResponses}
            selectedResponses={selectedResponses}
            setSelectedResponses={setSelectedResponses}
            handleViewResponse={handleViewResponse}
            handleStatusChange={handleStatusChange}
            handleDeleteClick={handleDeleteResponse}
            form={form}
            startIndex={startIndex}
            endIndex={endIndex}
            filteredResponses={filteredResponses}
            totalPages={totalPages}
            currentPage={safePage}
            setCurrentPage={setCurrentPage}
            duplicateIds={dedupeInfo.duplicateIds}
          />
        </TabsContent>

        {/* Tab 3: Comparison */}
        <TabsContent value="comparison" className="pt-2">
          <ResponseAnswerComparisonTab
            form={form}
            responses={responses}
            onSelectResponse={handleViewResponse}
          />
        </TabsContent>
      </Tabs>

      {/* Response Detail Modal */}
      {selectedResponse && (
        <ResponseDetailModal
          showResponseModal={showResponseModal}
          setShowResponseModal={setShowResponseModal}
          selectedResponse={selectedResponse}
          allResponses={filteredResponses}
          onSelectResponse={setSelectedResponse}
          form={form}
          handleStatusChange={handleStatusChange}
          setSelectedResponse={setSelectedResponse}
          formService={formService}
          toast={toast}
          onUpdateResponse={handleUpdateResponse}
        />
      )}
    </div>
  );
}

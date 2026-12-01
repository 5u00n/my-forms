import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  Award,
  TrendingUp,
  Percent,
  Search,
  Eye,
  FileSpreadsheet,
  BarChart3,
  Layers,
} from "lucide-react";
import ExcelJS from "exceljs";
import { toast } from "@/lib/toast";
import { evaluateAnswer } from "@/lib/answerEvaluator";

export { evaluateAnswer };

export default function ResponseAnswerComparisonTab({
  form,
  responses = [],
  onSelectResponse,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeSubTab, setActiveSubTab] = useState("respondents"); // "respondents" | "questions"

  const fields = useMemo(() => form?.fields || [], [form]);
  const gradedFields = useMemo(
    () =>
      fields.filter(
        (f) =>
          f.type !== "separator" &&
          f.correctAnswer !== undefined &&
          f.correctAnswer !== null &&
          String(f.correctAnswer).trim() !== ""
      ),
    [fields]
  );

  const totalMaxPoints = useMemo(
    () => gradedFields.reduce((sum, f) => sum + (Number(f.points) || 1), 0),
    [gradedFields]
  );

  // Calculate score for each respondent
  const scoredResponses = useMemo(() => {
    return responses.map((resp, idx) => {
      let earnedPoints = 0;
      let correctCount = 0;
      const questionBreakdown = {};

      gradedFields.forEach((field) => {
        const evalResult = evaluateAnswer(field, resp.data);
        questionBreakdown[field.id] = evalResult;
        if (evalResult.isCorrect) {
          earnedPoints += evalResult.pointsEarned;
          correctCount++;
        }
      });

      const percentage = totalMaxPoints > 0 ? Math.round((earnedPoints / totalMaxPoints) * 100) : 0;

      // Extract respondent display identifier
      let respondentName = `Submission #${idx + 1}`;
      if (resp.data) {
        const nameField = fields.find(
          (f) =>
            f.type === "studentSelect" ||
            f.label.toLowerCase().includes("name") ||
            f.id.toLowerCase().includes("name")
        );
        if (nameField) {
          const ref = resp.data[`${nameField.id}_ref`];
          respondentName = ref?.name || resp.data[nameField.id] || respondentName;
        }
      }

      return {
        ...resp,
        index: idx + 1,
        respondentName,
        earnedPoints,
        correctCount,
        percentage,
        questionBreakdown,
      };
    });
  }, [responses, gradedFields, totalMaxPoints, fields]);

  // Filtered respondents
  const filteredScored = useMemo(() => {
    if (!searchTerm.trim()) return scoredResponses;
    const term = searchTerm.toLowerCase();
    return scoredResponses.filter(
      (r) =>
        r.respondentName.toLowerCase().includes(term) ||
        String(r.id).toLowerCase().includes(term)
    );
  }, [scoredResponses, searchTerm]);

  // Aggregate question analysis
  const questionAnalytics = useMemo(() => {
    return gradedFields.map((field, qIdx) => {
      let correctAnswers = 0;
      let totalAnswers = 0;

      responses.forEach((resp) => {
        const evalRes = evaluateAnswer(field, resp.data);
        if (evalRes.status !== "none") {
          totalAnswers++;
          if (evalRes.isCorrect) correctAnswers++;
        }
      });

      const accuracy = totalAnswers > 0 ? Math.round((correctAnswers / totalAnswers) * 100) : 0;

      return {
        field,
        qNumber: qIdx + 1,
        correctAnswers,
        totalAnswers,
        accuracy,
      };
    });
  }, [gradedFields, responses]);

  // Overall metrics
  const overallMetrics = useMemo(() => {
    if (scoredResponses.length === 0 || totalMaxPoints === 0) {
      return { avgScore: 0, avgPercentage: 0, highestScore: 0, lowestScore: 0 };
    }
    const totalEarned = scoredResponses.reduce((sum, r) => sum + r.earnedPoints, 0);
    const avgScore = (totalEarned / scoredResponses.length).toFixed(1);
    const avgPercentage = Math.round((totalEarned / (scoredResponses.length * totalMaxPoints)) * 100);
    const scores = scoredResponses.map((r) => r.earnedPoints);
    const highestScore = Math.max(...scores);
    const lowestScore = Math.min(...scores);

    return { avgScore, avgPercentage, highestScore, lowestScore };
  }, [scoredResponses, totalMaxPoints]);

  const handleExportComparison = async () => {
    if (scoredResponses.length === 0) {
      toast.error("No responses available to export");
      return;
    }

    const exportRows = scoredResponses.map((r) => {
      const row = {
        "#": r.index,
        "Submission ID": r.id,
        "Respondent": r.respondentName,
        "Submitted At": r.submittedAt ? new Date(r.submittedAt).toLocaleString() : "",
        "Score": `${r.earnedPoints} / ${totalMaxPoints}`,
        "Accuracy (%)": `${r.percentage}%`,
      };

      gradedFields.forEach((field, fIdx) => {
        const breakdown = r.questionBreakdown[field.id];
        const submitted = r.data?.[field.id] || "";
        row[`Q${fIdx + 1}: ${field.label}`] = Array.isArray(submitted) ? submitted.join(", ") : String(submitted);
        row[`Q${fIdx + 1} Status`] = breakdown?.isCorrect ? "Correct" : "Incorrect";
      });

      return row;
    });

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Score_Comparison");
    if (exportRows.length > 0) {
      const headers = Object.keys(exportRows[0]);
      ws.columns = headers.map((h) => ({ header: h, key: h, width: Math.max(15, h.length + 4) }));
      exportRows.forEach((row) => ws.addRow(row));
    }
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(form?.title || "form").replace(/[^a-zA-Z0-9_-]/g, "_")}_answer_comparison.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Answer comparison spreadsheet exported!");
  };

  if (gradedFields.length === 0) {
    return (
      <Card className="border-dashed p-8 text-center space-y-3">
        <div className="h-12 w-12 rounded-full bg-amber-50 dark:bg-amber-950 text-amber-600 mx-auto flex items-center justify-center">
          <HelpCircle className="h-6 w-6" />
        </div>
        <div>
          <h3 className="font-semibold text-base text-gray-800 dark:text-gray-200">
            No Answer Keys Configured
          </h3>
          <p className="text-xs text-gray-500 max-w-md mx-auto mt-1">
            This form does not have correct answer keys set up on its questions. To enable auto-grading and response comparison, add correct answers in the Form Builder or import via document with answer keys.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4 border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Average Score
            </span>
            <Award className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-semibold text-foreground mt-1 tracking-tight">
            {overallMetrics.avgScore}{" "}
            <span className="text-xs font-normal text-muted-foreground">/ {totalMaxPoints}</span>
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">Across {scoredResponses.length} submissions</p>
        </Card>

        <Card className="p-4 border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Average Accuracy
            </span>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-semibold text-foreground mt-1 tracking-tight">
            {overallMetrics.avgPercentage}%
          </p>
          <Progress value={overallMetrics.avgPercentage} className="h-1.5 mt-2.5" />
        </Card>

        <Card className="p-4 border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Highest Score
            </span>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-semibold text-foreground mt-1 tracking-tight">
            {overallMetrics.highestScore}{" "}
            <span className="text-xs font-normal text-muted-foreground">/ {totalMaxPoints}</span>
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">Lowest score: {overallMetrics.lowestScore}</p>
        </Card>

        <Card className="p-4 border border-border bg-card shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Graded Questions
            </span>
            <Layers className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-semibold text-foreground mt-1 tracking-tight">
            {gradedFields.length}{" "}
            <span className="text-xs font-normal text-muted-foreground">of {fields.length}</span>
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">{totalMaxPoints} total marks possible</p>
        </Card>
      </div>

      {/* Sub-Tabs & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={activeSubTab === "respondents" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveSubTab("respondents")}
            className="text-xs h-8"
          >
            Respondent Scoring Matrix ({scoredResponses.length})
          </Button>
          <Button
            type="button"
            variant={activeSubTab === "questions" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveSubTab("questions")}
            className="text-xs h-8 gap-1.5"
          >
            <BarChart3 className="h-3.5 w-3.5" /> Question Analysis ({gradedFields.length})
          </Button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {activeSubTab === "respondents" && (
            <div className="relative flex-1 sm:w-64">
              <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-gray-400" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search respondent..."
                className="pl-8 text-xs h-8"
              />
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportComparison}
            className="h-8 text-xs gap-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> Export Scored Report
          </Button>
        </div>
      </div>

      {/* VIEW 1: Respondent Scoring Matrix */}
      {activeSubTab === "respondents" && (
        <Card className="border border-gray-200/90 dark:border-gray-700/80 rounded-xl overflow-hidden shadow-2xs">
          <Table>
            <TableHeader className="bg-gray-50/80 dark:bg-gray-800/80">
              <TableRow>
                <TableHead className="w-12 text-center text-xs">#</TableHead>
                <TableHead className="text-xs font-semibold">Respondent</TableHead>
                <TableHead className="text-xs font-semibold">Submitted At</TableHead>
                <TableHead className="text-xs font-semibold text-center">Score</TableHead>
                <TableHead className="text-xs font-semibold text-center">Accuracy</TableHead>
                <TableHead className="text-xs font-semibold">Question Breakdown</TableHead>
                <TableHead className="text-right text-xs font-semibold">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredScored.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-xs text-gray-500">
                    No submissions found matching criteria.
                  </TableCell>
                </TableRow>
              ) : (
                filteredScored.map((r) => {
                  const badgeColor =
                    r.percentage >= 80
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300"
                      : r.percentage >= 50
                      ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-300"
                      : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-300";

                  return (
                    <TableRow key={r.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40">
                      <TableCell className="text-center text-xs font-mono text-gray-400">
                        {r.index}
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                        {r.respondentName}
                      </TableCell>
                      <TableCell className="text-xs text-gray-500">
                        {r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : "-"}
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="text-xs font-bold text-gray-900 dark:text-gray-100">
                          {r.earnedPoints}{" "}
                          <span className="text-[10px] text-gray-400 font-normal">/ {totalMaxPoints}</span>
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={`text-xs ${badgeColor}`}>
                          {r.percentage}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 flex-wrap">
                          {gradedFields.map((field, fIdx) => {
                            const bd = r.questionBreakdown[field.id];
                            const isCorrect = bd?.isCorrect;
                            return (
                              <span
                                key={field.id}
                                title={`Q${fIdx + 1}: ${isCorrect ? "Correct" : "Incorrect"} (${field.label})`}
                                className={`h-5 w-5 rounded-md flex items-center justify-center text-[10px] font-bold ${
                                  isCorrect
                                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                                    : "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                                }`}
                              >
                                {fIdx + 1}
                              </span>
                            );
                          })}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => onSelectResponse && onSelectResponse(r)}
                          className="h-7 text-xs gap-1 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50"
                        >
                          <Eye className="h-3 w-3" /> Compare
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* VIEW 2: Question-by-Question Analysis */}
      {activeSubTab === "questions" && (
        <div className="space-y-3">
          {questionAnalytics.map((qa) => (
            <Card key={qa.field.id} className="p-4 border border-gray-200 dark:border-gray-800">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="h-5 w-5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 text-xs font-bold flex items-center justify-center">
                      {qa.qNumber}
                    </span>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {qa.field.label}
                    </p>
                    <Badge variant="secondary" className="text-[10px] capitalize">
                      {qa.field.type}
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      {qa.field.points || 1} pt{qa.field.points !== 1 ? "s" : ""}
                    </Badge>
                  </div>

                  <div className="p-2 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 text-xs flex items-center gap-2 mt-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>
                      <strong className="text-emerald-800 dark:text-emerald-300">Expected Answer:</strong>{" "}
                      {Array.isArray(qa.field.correctAnswer)
                        ? qa.field.correctAnswer.join(", ")
                        : String(qa.field.correctAnswer)}
                    </span>
                  </div>

                  {qa.field.explanation && (
                    <p className="text-[11px] text-gray-500 italic mt-1">
                      Note: {qa.field.explanation}
                    </p>
                  )}
                </div>

                <div className="sm:w-48 shrink-0 text-right space-y-1">
                  <div className="flex items-center justify-between sm:justify-end gap-2 text-xs">
                    <span className="text-gray-500">Correct Rate:</span>
                    <strong className="text-sm text-gray-900 dark:text-gray-100">{qa.accuracy}%</strong>
                  </div>
                  <Progress value={qa.accuracy} className="h-1.5" />
                  <p className="text-[10px] text-gray-400">
                    {qa.correctAnswers} of {qa.totalAnswers} respondents
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

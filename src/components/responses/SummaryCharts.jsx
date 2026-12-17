import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart2, PieChart as PieChartIcon } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from "recharts";

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#14b8a6'];

const SummaryCharts = ({ form = {}, filteredResponses = [] }) => {
  const summaryFields = form?.fields?.filter((f) => !["separator", "repeatableSection"].includes(f.type)) || [];

  if (summaryFields.length === 0) {
    return (
      <Card className="border border-gray-200/80 dark:border-gray-700/80">
        <CardContent className="py-10 text-center">
          <PieChartIcon className="h-12 w-12 mx-auto mb-3 text-gray-400 dark:text-gray-500" />
          <p className="text-sm text-gray-500 dark:text-gray-400">No questions available to summarize in this form.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {summaryFields.map((field) => {
          const isChoice = ["select", "radio", "yesNo", "checkbox"].includes(field.type);
          const isMulti = field.type === "checkbox";
          const options = field.options || [];
          const counts = {};
          
          if (isChoice) {
            options.forEach((opt) => { counts[opt] = 0; });
          }
          
          filteredResponses.forEach((r) => {
            let val = r.data?.[field.id];
            if (val == null || val === "") return;
            
            if (isMulti && Array.isArray(val)) {
              val.forEach((v) => { counts[v] = (counts[v] || 0) + 1; });
            } else {
              // For text fields, trim whitespace for better grouping
              if (typeof val === 'string' && !isChoice) {
                val = val.trim();
                // Optionally make it case insensitive grouping if preferred, but original case is safer
                if (!val) return;
              }
              counts[val] = (counts[val] || 0) + 1;
            }
          });

          const totalResponsesForField = filteredResponses.filter((r) => {
            const val = r.data?.[field.id];
            return val != null && val !== "" && (!isMulti || (Array.isArray(val) && val.length > 0));
          }).length;

          // Prepare data for recharts / list
          const chartData = Object.entries(counts).map(([name, value]) => ({
            name,
            value
          })).sort((a, b) => b.value - a.value); // Sort descending by value

          const totalVotes = chartData.reduce((acc, curr) => acc + curr.value, 0);

          return (
            <Card key={field.id} className="border border-gray-200/80 dark:border-gray-700/80 overflow-hidden flex flex-col">
              <CardHeader className="bg-gray-50/50 dark:bg-gray-800/20 pb-4 border-b border-gray-100 dark:border-gray-800">
                <CardTitle className="text-base leading-tight">
                  {field.label}
                </CardTitle>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {totalResponsesForField} response{totalResponsesForField !== 1 ? "s" : ""}
                </p>
              </CardHeader>
              <CardContent className="p-4 flex-1 flex flex-col">
                {totalResponsesForField === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-sm text-gray-400 py-10">
                    No responses yet
                  </div>
                ) : isChoice ? (
                  <>
                    <div className="h-[250px] w-full mb-4 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        {chartData.length === 0 ? (
                          <div className="flex h-full items-center justify-center text-sm text-gray-400">No data to display</div>
                        ) : isMulti ? (
                          <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
                            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} stroke="#9ca3af" />
                            <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} stroke="#9ca3af" tickFormatter={(val) => { const s = String(val || ''); return s.length > 15 ? s.substring(0, 15) + '...' : s; }} />
                            <Tooltip 
                              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)' }}
                              cursor={{fill: 'rgba(0,0,0,0.05)'}}
                            />
                            <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                              {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Bar>
                          </BarChart>
                        ) : (
                          <PieChart>
                            <Pie
                              data={chartData}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={2}
                              dataKey="value"
                              nameKey="name"
                            >
                              {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }} />
                            <Legend layout="horizontal" verticalAlign="bottom" align="center" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                          </PieChart>
                        )}
                      </ResponsiveContainer>
                    </div>
                    
                    {/* Data Table summary below chart */}
                    <div className="mt-auto pt-4 border-t border-gray-100 dark:border-gray-800 space-y-2 overflow-y-auto max-h-[150px] pr-2 custom-scrollbar">
                      {chartData.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center text-sm">
                          <div className="flex items-center gap-2 overflow-hidden">
                            <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></div>
                            <span className="truncate text-gray-700 dark:text-gray-300" title={item.name}>{item.name}</span>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-medium text-gray-900 dark:text-gray-100 tabular-nums">{item.value}</span>
                            <span className="text-gray-400 text-xs tabular-nums w-10 text-right">
                              {totalVotes > 0 ? Math.round((item.value / totalVotes) * 100) : 0}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col space-y-3 overflow-y-auto max-h-[350px] pr-2 custom-scrollbar">
                    {chartData.map((item, idx) => (
                      <div key={idx} className="bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg border border-gray-100 dark:border-gray-700/50">
                        <div className="flex justify-between items-start gap-4">
                          <p className="text-sm text-gray-700 dark:text-gray-300 break-words whitespace-pre-wrap">{item.name}</p>
                          <span className="shrink-0 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded text-xs font-medium">
                            {item.value} {item.value === 1 ? 'response' : 'responses'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default SummaryCharts;

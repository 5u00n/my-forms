import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Share2, Copy, ExternalLink, Globe, Lock, MessageSquare } from "lucide-react";
import { toast } from "@/lib/toast";
import formService from "@/services/formService";
import { useFormStore } from "@/stores/formStore";
import ShareFormDialog from "@/components/forms/ShareFormDialog";

export default function SharedFormsPage() {
  const navigate = useNavigate();
  const { forms, loadForms, updateFormLocally } = useFormStore();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedForm, setSelectedForm] = useState(null);

  useEffect(() => {
    loadForms();
  }, []);

  const sharedForms = useMemo(() => {
    let list = forms.filter((f) => f.status === "active" || f.isPublic);
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter((f) => (f.title || "").toLowerCase().includes(q) || (f.description || "").toLowerCase().includes(q));
    }
    return list;
  }, [forms, searchTerm]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Shared & Public Forms</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Forms that are actively published for public data collection.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search published forms..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9 h-9 text-xs"
        />
      </div>

      {sharedForms.length === 0 ? (
        <Card className="py-16 text-center border-dashed rounded-2xl bg-card">
          <CardContent className="space-y-3">
            <Globe className="h-8 w-8 mx-auto text-muted-foreground" />
            <h3 className="text-base font-semibold">No published forms</h3>
            <p className="text-xs text-muted-foreground">
              When you publish a form, it will appear here with a public submission link.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sharedForms.map((form) => (
            <Card key={form.id} className="p-5 rounded-xl border border-border/70 bg-card flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs font-medium">
                    <Globe className="h-3 w-3 mr-1" />
                    Public
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {form.responseCount || 0} responses
                  </span>
                </div>

                <h3 className="text-base font-semibold text-foreground truncate">{form.title}</h3>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{form.description || "No description"}</p>
              </div>

              <div className="pt-4 mt-4 border-t border-border/50 flex items-center justify-between">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedForm(form)}
                  className="h-8 text-xs gap-1.5"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share</span>
                </Button>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate(`/forms/responses/${form.id}`)}
                    className="h-8 text-xs gap-1"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Responses</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => window.open(`/forms/${form.id}`, "_blank")}
                    className="h-8 w-8"
                    title="Open Live"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {selectedForm && (
        <ShareFormDialog
          isOpen={Boolean(selectedForm)}
          onClose={() => setSelectedForm(null)}
          form={selectedForm}
          onFormUpdated={(updated) => updateFormLocally(selectedForm.id, updated)}
        />
      )}
    </div>
  );
}

import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import {
  Plus,
  FileText,
  Search,
  LayoutGrid,
  List,
  RefreshCw,
  Edit3,
  Trash2,
  Share2,
  ExternalLink,
  MessageSquare,
  Layers,
  Sparkles,
  CheckCircle2,
  Clock,
  Archive,
  FileUp,
} from "lucide-react";
import { useFormStore } from "@/stores/formStore";
import { useAuthStore } from "@/stores/authStore";
import formService from "@/services/formService";
import { toast } from "@/lib/toast";
import FormCard from "@/components/forms/FormCard";
import ShareFormDialog from "@/components/forms/ShareFormDialog";
import DocumentToFormModal from "@/components/document-importer/DocumentToFormModal";

export default function FormsListPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { forms, isLoadingForms, loadForms, addForm, updateFormLocally, deleteFormLocally } = useFormStore();

  const [viewMode, setViewMode] = useState(() => localStorage.getItem("forms_view_mode") || "cards");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("updated_desc");

  // Create form modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [purpose, setPurpose] = useState("General");
  const [creating, setCreating] = useState(false);

  // Document Importer modal state
  const [importDocOpen, setImportDocOpen] = useState(false);

  // Table row share / delete
  const [selectedShareForm, setSelectedShareForm] = useState(null);
  const [selectedDeleteForm, setSelectedDeleteForm] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    loadForms().catch((err) => toast.error("Failed to load forms: " + err.message));
  }, [loadForms]);

  const handleCreate = async () => {
    const formTitle = title.trim();
    if (!formTitle) {
      toast.error("Please enter a form title");
      return;
    }

    setCreating(true);
    try {
      const created = await formService.createForm({
        title: formTitle,
        description: description.trim(),
        purpose,
        fields: [],
        settings: {
          allowAnonymous: true,
          submitConfirmation: "Thank you for your submission!",
        },
        status: "draft",
        createdBy: user?.uid || "anonymous",
      });

      addForm(created);
      setCreateOpen(false);
      setTitle("");
      setDescription("");
      toast.success("Form created!");
      navigate(`/forms/builder/${created.id}`);
    } catch (err) {
      toast.error("Failed to create form: " + err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (form, newStatus) => {
    try {
      const now = new Date().toISOString();
      if (newStatus === "active") {
        await formService.publishForm(form.id);
        updateFormLocally(form.id, { status: "active", isPublic: true, publishedAt: now, updatedAt: now });
        toast.success(`"${form.title}" is now Active & Public`);
      } else {
        await formService.unpublishForm(form.id);
        await formService.updateForm(form.id, { status: newStatus, isPublic: false, updatedAt: now });
        updateFormLocally(form.id, { status: newStatus, isPublic: false, updatedAt: now });
        toast.success(`"${form.title}" moved to ${newStatus}`);
      }
    } catch (err) {
      toast.error("Failed to change status: " + err.message);
    }
  };

  const handleDeleteForm = async () => {
    if (!selectedDeleteForm) return;
    setIsDeleting(true);
    try {
      await formService.deleteForm(selectedDeleteForm.id);
      deleteFormLocally(selectedDeleteForm.id);
      toast.success("Form deleted");
      setSelectedDeleteForm(null);
    } catch (err) {
      toast.error("Failed to delete form: " + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  // Metrics
  const activeCount = useMemo(() => forms.filter((f) => f.status === "active" || f.status === "published").length, [forms]);
  const draftCount = useMemo(() => forms.filter((f) => f.status === "draft" || !f.status).length, [forms]);
  const closedCount = useMemo(() => forms.filter((f) => f.status === "inactive" || f.status === "closed").length, [forms]);
  const totalResponses = useMemo(() => forms.reduce((s, f) => s + (f.responseCount || 0), 0), [forms]);

  // Filtered & sorted
  const filteredForms = useMemo(() => {
    let list = [...forms];

    if (statusFilter === "active") list = list.filter((f) => f.status === "active" || f.status === "published");
    else if (statusFilter === "draft") list = list.filter((f) => f.status === "draft" || !f.status);
    else if (statusFilter === "closed") list = list.filter((f) => f.status === "inactive" || f.status === "closed");

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter((f) => (f.title || f.name || "").toLowerCase().includes(q) || (f.description || "").toLowerCase().includes(q));
    }

    list.sort((a, b) => {
      if (sortBy === "updated_desc") {
        return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
      }
      if (sortBy === "created_desc") {
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      }
      if (sortBy === "responses_desc") {
        return (b.responseCount || 0) - (a.responseCount || 0);
      }
      if (sortBy === "title_asc") {
        return (a.title || a.name || "").localeCompare(b.title || b.name || "");
      }
      return 0;
    });

    return list;
  }, [forms, statusFilter, searchTerm, sortBy]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Forms Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Build, import, distribute, and analyze responses across your forms.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadForms()}
            disabled={isLoadingForms}
            className="h-9 gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoadingForms ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>

          {/* Import Document Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setImportDocOpen(true)}
            className="h-9 gap-1.5 border-primary/40 hover:bg-primary/5 text-primary"
          >
            <FileUp className="h-4 w-4" />
            <span>Import Questions</span>
          </Button>

          <Button
            size="sm"
            onClick={() => setCreateOpen(true)}
            className="h-9 gap-1.5 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Create Form</span>
          </Button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 rounded-xl border border-border/70 bg-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Forms</span>
            <FileText className="h-4 w-4 text-primary" />
          </div>
          <div className="text-2xl font-bold mt-2 text-foreground">{forms.length}</div>
        </Card>

        <Card className="p-4 rounded-xl border border-border/70 bg-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Active & Public</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold mt-2 text-emerald-600">{activeCount}</div>
        </Card>

        <Card className="p-4 rounded-xl border border-border/70 bg-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Drafts</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold mt-2 text-amber-600">{draftCount}</div>
        </Card>

        <Card className="p-4 rounded-xl border border-border/70 bg-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Responses</span>
            <MessageSquare className="h-4 w-4 text-primary" />
          </div>
          <div className="text-2xl font-bold mt-2 text-primary">{totalResponses}</div>
        </Card>
      </div>

      {/* Search, Filter & View Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-2 bg-muted/30 rounded-xl border border-border/60">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search forms by title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-9 text-xs bg-background"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[120px] h-9 text-xs bg-background">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="draft">Drafts</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[140px] h-9 text-xs bg-background hidden md:flex">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="updated_desc">Recently Updated</SelectItem>
              <SelectItem value="created_desc">Newest First</SelectItem>
              <SelectItem value="responses_desc">Most Responses</SelectItem>
              <SelectItem value="title_asc">Title (A-Z)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* View mode toggle */}
        <div className="flex items-center gap-1 self-end sm:self-auto">
          <Button
            variant={viewMode === "cards" ? "default" : "ghost"}
            size="icon"
            className="h-8 w-8"
            onClick={() => {
              setViewMode("cards");
              localStorage.setItem("forms_view_mode", "cards");
            }}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === "table" ? "default" : "ghost"}
            size="icon"
            className="h-8 w-8"
            onClick={() => {
              setViewMode("table");
              localStorage.setItem("forms_view_mode", "table");
            }}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Main Forms Display */}
      {isLoadingForms && forms.length === 0 ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading forms...</p>
        </div>
      ) : filteredForms.length === 0 ? (
        <Card className="py-16 text-center border-dashed rounded-2xl bg-card">
          <CardContent className="space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">No forms found</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
                {searchTerm || statusFilter !== "all"
                  ? "Try adjusting your search query or filter."
                  : "Get started by creating a form or importing questions from a document."}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2">
              <Button size="sm" variant="outline" onClick={() => setImportDocOpen(true)} className="gap-1.5">
                <FileUp className="h-4 w-4 text-primary" />
                <span>Import Questions</span>
              </Button>
              <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5 shadow-sm">
                <Plus className="h-4 w-4" />
                <span>Create Form</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredForms.map((form) => (
            <FormCard key={form.id} form={form} />
          ))}
        </div>
      ) : (
        /* Table View */
        <Card className="rounded-xl border border-border/70 overflow-hidden bg-card">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead className="w-[300px]">Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Fields</TableHead>
                <TableHead>Responses</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredForms.map((form) => (
                <TableRow key={form.id}>
                  <TableCell>
                    <div
                      className="font-medium hover:text-primary cursor-pointer truncate max-w-xs"
                      onClick={() => navigate(`/forms/builder/${form.id}`)}
                    >
                      {form.title || form.name || "Untitled Form"}
                    </div>
                    <div className="text-xs text-muted-foreground truncate max-w-xs">
                      {form.description || "No description"}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Select
                      value={form.status || "draft"}
                      onValueChange={(val) => handleStatusChange(form, val)}
                    >
                      <SelectTrigger className="w-[95px] h-7 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-xs">{(form.fields || []).length}</TableCell>
                  <TableCell>
                    <span
                      onClick={() => navigate(`/forms/responses/${form.id}`)}
                      className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      {form.responseCount || 0}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {form.updatedAt ? new Date(form.updatedAt).toLocaleDateString() : "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Edit Form"
                        onClick={() => navigate(`/forms/builder/${form.id}`)}
                      >
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Share Form"
                        onClick={() => setSelectedShareForm(form)}
                      >
                        <Share2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Responses"
                        onClick={() => navigate(`/forms/responses/${form.id}`)}
                      >
                        <MessageSquare className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        title="Delete"
                        onClick={() => setSelectedDeleteForm(form)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Create Form Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Form</DialogTitle>
            <DialogDescription className="text-xs">
              Give your form a title and purpose to start building.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Form Title</Label>
              <Input
                placeholder="e.g. Student Feedback Survey"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Description (Optional)</Label>
              <Textarea
                placeholder="Describe the purpose of this form..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Purpose / Category</Label>
              <Select value={purpose} onValueChange={setPurpose}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="General">General</SelectItem>
                  <SelectItem value="Survey">Survey / Feedback</SelectItem>
                  <SelectItem value="Registration">Registration / Event</SelectItem>
                  <SelectItem value="Application">Application</SelectItem>
                  <SelectItem value="Assessment">Quiz / Assessment</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)} disabled={creating}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleCreate} disabled={creating || !title.trim()}>
              {creating ? "Creating..." : "Start Building"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Share Dialog */}
      {selectedShareForm && (
        <ShareFormDialog
          isOpen={Boolean(selectedShareForm)}
          onClose={() => setSelectedShareForm(null)}
          form={selectedShareForm}
          onFormUpdated={(updated) => updateFormLocally(selectedShareForm.id, updated)}
        />
      )}

      {/* Delete Form Confirmation */}
      <Dialog open={Boolean(selectedDeleteForm)} onOpenChange={() => setSelectedDeleteForm(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Form</DialogTitle>
            <DialogDescription className="text-xs">
              Are you sure you want to delete <strong className="text-foreground">"{selectedDeleteForm?.title}"</strong>? This will permanently delete the form and its responses.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setSelectedDeleteForm(null)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDeleteForm} disabled={isDeleting}>
              {isDeleting ? "Deleting..." : "Delete Form"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Document Importer Wizard Modal */}
      <DocumentToFormModal
        open={importDocOpen}
        onOpenChange={setImportDocOpen}
        onFormCreated={() => loadForms()}
      />
    </div>
  );
}

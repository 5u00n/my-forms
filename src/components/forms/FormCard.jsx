import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Eye,
  Edit3,
  Copy,
  Trash2,
  Share2,
  MoreVertical,
  Calendar,
  Layers,
  MessageSquare,
  CheckCircle2,
  ExternalLink,
  Clock,
  Sparkles,
} from "lucide-react";
import { toast } from "@/lib/toast";
import formService from "@/services/formService";
import { useFormStore } from "@/stores/formStore";
import ShareFormDialog from "./ShareFormDialog";

export default function FormCard({ form }) {
  const navigate = useNavigate();
  const { updateFormLocally, deleteFormLocally, addForm } = useFormStore();
  const [showShareModal, setShowShareModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const status = form.status || "draft";
  const isActive = status === "active" || status === "published";
  const isDraft = status === "draft";
  const isClosed = status === "inactive" || status === "closed";
  const responseCount = form.responseCount || 0;
  const questionCount = (form.fields || []).length;

  const handleCopyLink = () => {
    const publicUrl = `${window.location.origin}/forms/${form.id}`;
    navigator.clipboard.writeText(publicUrl);
    toast.success("Form link copied to clipboard!");
  };

  const handleDuplicate = async () => {
    try {
      const cloned = await formService.duplicateForm(form);
      addForm(cloned);
      toast.success("Form duplicated successfully");
    } catch (err) {
      toast.error("Failed to duplicate form: " + err.message);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await formService.deleteForm(form.id);
      deleteFormLocally(form.id);
      toast.success("Form deleted");
      setShowDeleteModal(false);
    } catch (err) {
      toast.error("Failed to delete form: " + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Card className="group relative overflow-hidden rounded-xl border border-border/70 bg-card hover:border-primary/40 hover:shadow-md transition-all duration-200 flex flex-col justify-between">
        <div className="p-5 flex-1 flex flex-col justify-between">
          <div>
            {/* Header badges and actions */}
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {isActive && (
                  <Badge className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-[11px] font-medium h-5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse" />
                    Active
                  </Badge>
                )}
                {isDraft && (
                  <Badge variant="secondary" className="text-[11px] font-medium h-5 text-muted-foreground">
                    Draft
                  </Badge>
                )}
                {isClosed && (
                  <Badge variant="outline" className="text-[11px] font-medium h-5 text-muted-foreground">
                    Closed
                  </Badge>
                )}
                {form.purpose && (
                  <Badge variant="outline" className="text-[10px] h-5 bg-muted/40">
                    {form.purpose}
                  </Badge>
                )}
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground -mr-1"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={() => navigate(`/forms/builder/${form.id}`)}>
                    <Edit3 className="h-4 w-4 mr-2" />
                    <span>Edit Form</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate(`/forms/responses/${form.id}`)}>
                    <MessageSquare className="h-4 w-4 mr-2" />
                    <span>View Responses</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setShowShareModal(true)}>
                    <Share2 className="h-4 w-4 mr-2" />
                    <span>Share Link</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleCopyLink}>
                    <Copy className="h-4 w-4 mr-2" />
                    <span>Copy Link</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => window.open(`/forms/${form.id}`, "_blank")}>
                    <ExternalLink className="h-4 w-4 mr-2" />
                    <span>Open Live Form</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleDuplicate}>
                    <Layers className="h-4 w-4 mr-2" />
                    <span>Duplicate</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setShowDeleteModal(true)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    <span>Delete</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Title & Description */}
            <h3
              onClick={() => navigate(`/forms/builder/${form.id}`)}
              className="text-base font-semibold text-foreground group-hover:text-primary transition-colors cursor-pointer line-clamp-1"
            >
              {form.title || form.name || "Untitled Form"}
            </h3>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2 min-h-[2rem]">
              {form.description || "No description provided."}
            </p>
          </div>

          {/* Stats & Meta */}
          <div className="pt-4 mt-4 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <Layers className="h-3.5 w-3.5 text-primary/70" />
                <span>{questionCount} {questionCount === 1 ? "field" : "fields"}</span>
              </span>
              <span
                onClick={() => navigate(`/forms/responses/${form.id}`)}
                className="flex items-center gap-1 font-medium text-foreground hover:text-primary transition-colors cursor-pointer"
              >
                <MessageSquare className="h-3.5 w-3.5 text-emerald-500" />
                <span>{responseCount} {responseCount === 1 ? "response" : "responses"}</span>
              </span>
            </div>

            <span className="text-[11px] text-muted-foreground/80">
              {form.updatedAt ? new Date(form.updatedAt).toLocaleDateString() : ""}
            </span>
          </div>
        </div>

        {/* Quick action bar */}
        <div className="px-5 py-2.5 bg-muted/20 border-t border-border/40 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs font-medium px-2 gap-1 text-primary hover:text-primary"
            onClick={() => navigate(`/forms/builder/${form.id}`)}
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit</span>
          </Button>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              title="Share Link"
              onClick={() => setShowShareModal(true)}
            >
              <Share2 className="h-3.5 w-3.5" />
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs px-2 gap-1"
              onClick={() => navigate(`/forms/responses/${form.id}`)}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Responses</span>
            </Button>
          </div>
        </div>
      </Card>

      {/* Share Modal */}
      {showShareModal && (
        <ShareFormDialog
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          form={form}
          onFormUpdated={(updated) => updateFormLocally(form.id, updated)}
        />
      )}

      {/* Delete Confirmation Modal */}
      <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Form</DialogTitle>
            <DialogDescription className="text-xs">
              Are you sure you want to delete <strong className="text-foreground">"{form.title || form.name}"</strong>? This will permanently delete the form and all its responses.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setShowDeleteModal(false)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? "Deleting..." : "Delete Form"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Share2,
  Copy,
  Check,
  Globe,
  Lock,
  ExternalLink,
  QrCode,
} from "lucide-react";
import { toast } from "@/lib/toast";
import formService from "@/services/formService";

export default function ShareFormDialog({ isOpen, onClose, form, onFormUpdated }) {
  const [copied, setCopied] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  if (!form) return null;

  const publicUrl = `${window.location.origin}/forms/${form.id}`;
  const isPublic = form.status === "active" || form.status === "published" || form.isPublic;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    toast.success("Public link copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggleAccess = async (accessValue) => {
    setIsUpdating(true);
    try {
      if (accessValue === "public") {
        await formService.publishForm(form.id);
        if (onFormUpdated) onFormUpdated({ ...form, status: "active", isPublic: true });
        toast.success("Form published! Link is now publicly accessible.");
      } else {
        await formService.unpublishForm(form.id);
        if (onFormUpdated) onFormUpdated({ ...form, status: "draft", isPublic: false });
        toast.success("Form moved to draft. Public access restricted.");
      }
    } catch (err) {
      toast.error("Failed to update access: " + err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg">Share Form</DialogTitle>
              <DialogDescription className="text-xs">
                Anyone with this link can view and submit this form
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* General Access Status */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              General Access
            </Label>
            <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted/30">
              <div className="flex items-center gap-3">
                {isPublic ? (
                  <div className="h-8 w-8 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                    <Globe className="h-4 w-4" />
                  </div>
                ) : (
                  <div className="h-8 w-8 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center">
                    <Lock className="h-4 w-4" />
                  </div>
                )}
                <div>
                  <div className="text-sm font-medium flex items-center gap-2">
                    {isPublic ? "Public Access" : "Restricted (Draft)"}
                    <Badge variant={isPublic ? "default" : "secondary"} className="text-[10px] h-5">
                      {isPublic ? "Active" : "Draft"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {isPublic
                      ? "Anyone on the internet with the link can respond"
                      : "Only you can see this form until published"}
                  </p>
                </div>
              </div>

              <Select
                value={isPublic ? "public" : "restricted"}
                onValueChange={handleToggleAccess}
                disabled={isUpdating}
              >
                <SelectTrigger className="w-[110px] h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="public">Public</SelectItem>
                  <SelectItem value="restricted">Restricted</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Copy Public Link */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Direct Link
            </Label>
            <div className="flex gap-2">
              <Input
                readOnly
                value={publicUrl}
                className="text-xs bg-muted/40 font-mono select-all h-9"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyLink}
                className="shrink-0 gap-1.5 h-9"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter className="flex sm:justify-between items-center gap-2 pt-2 border-t">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.open(publicUrl, "_blank")}
            className="text-xs gap-1.5"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open Link</span>
          </Button>
          <Button size="sm" onClick={onClose}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { Check, Copy, ArrowRight } from "lucide-react";

const PublishAndExitFormModal = ({ isOpen, onClose, FormLink, navigateToForms }) => {
  const handlePublishAndExit = () => {
    if (FormLink) {
      navigator.clipboard.writeText(FormLink).then(() => {
        toast.success("Form link copied to clipboard!");
        onClose();
        if (navigateToForms) navigateToForms();
      }).catch((err) => {
        console.error("Failed to copy form link: ", err);
        onClose();
        if (navigateToForms) navigateToForms();
      });
    } else {
      onClose();
      if (navigateToForms) navigateToForms();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 mb-1">
            <Check className="h-5 w-5" />
            <span className="font-semibold text-sm uppercase tracking-wide">Form Published</span>
          </div>
          <DialogTitle className="text-xl">What would you like to do next?</DialogTitle>
          <DialogDescription className="text-sm text-gray-500 dark:text-gray-400 pt-1">
            Your form is now active and ready to receive submissions. You can continue making edits or copy the live link and return to the forms dashboard.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-6 flex flex-col sm:flex-row justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={onClose}
            title="Stay on this page and continue editing"
            className="w-full sm:w-auto dark:border-gray-700"
          >
            Continue Editing
          </Button>

          <Button
            onClick={handlePublishAndExit}
            title="Copy the public form link to clipboard and return to forms list"
            className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5"
          >
            <Copy className="h-4 w-4" />
            Copy Link & Exit
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PublishAndExitFormModal;

import React, { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, X, Image as ImageIcon, ShieldAlert } from "lucide-react";

const FormSettingsDialog = ({ isOpen, onClose, settings, onUpdate, hasStudentSelect = false }) => {
  const [previewImage, setPreviewImage] = useState(settings.headerBackground || null);
  const fileInputRef = useRef(null);

  // Sync preview image when settings change
  useEffect(() => {
    setPreviewImage(settings.headerBackground || null);
  }, [settings.headerBackground]);

  // If hasStudentSelect is true, ensure anonymous is false and requireLogin is true
  useEffect(() => {
    if (hasStudentSelect && (settings.allowAnonymous || !settings.requireLogin)) {
      onUpdate({ ...settings, allowAnonymous: false, requireLogin: true });
    }
  }, [hasStudentSelect, settings.allowAnonymous, settings.requireLogin]);

  const handleChange = (key, value) => {
    if (hasStudentSelect && key === "allowAnonymous" && value === true) {
      return;
    }
    onUpdate({ ...settings, [key]: value });
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        alert("Please upload an image file");
        return;
      }
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert("Image size should be less than 5MB");
        return;
      }
      // Convert to base64 for preview and storage
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result;
        setPreviewImage(base64String);
        handleChange("headerBackground", base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setPreviewImage(null);
    handleChange("headerBackground", null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md sm:max-w-xl lg:max-w-2xl mx-auto w-[90vw]">
        <div className="flex flex-col max-h-[85vh] min-h-0">
          <DialogHeader className="shrink-0">
            <DialogTitle className="text-xl font-semibold">Form Settings</DialogTitle>
            <DialogDescription>Configure submission, confirmation, and form header appearance.</DialogDescription>
          </DialogHeader>

          <div className="flex-1 min-h-0 overflow-y-auto pr-2 space-y-6 py-4">
            <div className="space-y-4 pt-2">
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Submission Settings</h3>

              {hasStudentSelect && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                  <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0 text-amber-600" />
                  <div>
                    <span className="font-semibold">Student Record Protection Active:</span>
                    <p className="mt-0.5">Because this form contains a Student Selection field, anonymous access is locked to disabled, and authenticated school login is required.</p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="allowMultipleSubmissions" className="text-sm">
                    Allow Multiple Submissions
                  </Label>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Enable users to submit the same form multiple times</p>
                </div>
                <Switch id="allowMultipleSubmissions" checked={settings.allowMultipleSubmissions || false} onCheckedChange={(checked) => handleChange("allowMultipleSubmissions", checked)} />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="allowAnonymous" className={`text-sm ${hasStudentSelect ? "text-gray-400" : ""}`}>
                    Allow Anonymous Submissions
                  </Label>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {hasStudentSelect ? "Disabled (Student records require authentication)" : "Allow users to submit without logging in"}
                  </p>
                </div>
                <Switch
                  id="allowAnonymous"
                  checked={hasStudentSelect ? false : (settings.allowAnonymous || false)}
                  disabled={hasStudentSelect}
                  onCheckedChange={(checked) => handleChange("allowAnonymous", checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="requireLogin" className="text-sm">
                    Require Login to Submit
                  </Label>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {hasStudentSelect ? "Enforced for student data security" : "Force users to log in before submitting"}
                  </p>
                </div>
                <Switch
                  id="requireLogin"
                  checked={hasStudentSelect ? true : (settings.requireLogin || false)}
                  disabled={hasStudentSelect}
                  onCheckedChange={(checked) => handleChange("requireLogin", checked)}
                />
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">After Submission</h3>

              <div className="space-y-2">
                <Label htmlFor="submitConfirmation" className="text-sm">
                  Confirmation Message
                </Label>
                <Textarea id="submitConfirmation" value={settings.submitConfirmation || ""} onChange={(e) => handleChange("submitConfirmation", e.target.value)} placeholder="Thank you for your submission!" className="min-h-[80px]" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="redirectUrl" className="text-sm">
                  Redirect URL (Optional)
                </Label>
                <Input id="redirectUrl" value={settings.redirectUrl || ""} onChange={(e) => handleChange("redirectUrl", e.target.value)} placeholder="https://example.com/thank-you" />
                <p className="text-xs text-gray-500 dark:text-gray-400">Leave empty for no redirect</p>
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Header Design</h3>

              <div className="space-y-2">
                <Label htmlFor="headerBackground" className="text-sm">
                  Header Background Image
                </Label>
                {previewImage ? (
                  <div className="relative">
                    <img src={previewImage} alt="Header preview" className="w-full h-32 object-cover rounded-lg border border-gray-200 dark:border-gray-700" />
                    <Button type="button" variant="destructive" size="sm" onClick={handleRemoveImage} className="absolute top-2 right-2">
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
                    <ImageIcon className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Upload header background image</p>
                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" id="headerBackground" />
                    <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="mt-2">
                      <Upload className="h-4 w-4 mr-2" />
                      Choose Image
                    </Button>
                  </div>
                )}
                <p className="text-xs text-gray-500 dark:text-gray-400">Recommended: 1200x300px or similar wide format. Max 5MB.</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="headerBackgroundColor" className="text-sm">
                  Header Background Color
                </Label>
                <div className="flex items-center gap-2">
                  <Input id="headerBackgroundColor" type="color" value={settings.headerBackgroundColor || "#ffffff"} onChange={(e) => handleChange("headerBackgroundColor", e.target.value)} className="w-16 h-10 p-1 border border-gray-300 rounded" />
                  <Input type="text" value={settings.headerBackgroundColor || "#ffffff"} onChange={(e) => handleChange("headerBackgroundColor", e.target.value)} placeholder="#ffffff" className="flex-1" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="headerTextColor" className="text-sm">
                  Header Text Color
                </Label>
                <div className="flex items-center gap-2">
                  <Input id="headerTextColor" type="color" value={settings.headerTextColor || "#202124"} onChange={(e) => handleChange("headerTextColor", e.target.value)} className="w-16 h-10 p-1 border border-gray-300 rounded" />
                  <Input type="text" value={settings.headerTextColor || "#202124"} onChange={(e) => handleChange("headerTextColor", e.target.value)} placeholder="#202124" className="flex-1" />
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Layout</h3>
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="cardStyleSections" className="text-sm">
                    Card-style sections
                  </Label>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Show each question in a separate card for clearer separation when viewing the form</p>
                </div>
                <Switch id="cardStyleSections" checked={settings.cardStyleSections || false} onCheckedChange={(checked) => handleChange("cardStyleSections", checked)} />
              </div>

              <div className="flex items-center justify-between pt-2">
                <div>
                  <Label htmlFor="fontFamily" className="text-sm">
                    Font Family
                  </Label>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Choose a custom font for the form text</p>
                </div>
                <Select value={settings.fontFamily || "'Inter', sans-serif"} onValueChange={(val) => handleChange("fontFamily", val)}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Inter" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="'Inter', sans-serif">Inter</SelectItem>
                    <SelectItem value="'Roboto', sans-serif">Roboto</SelectItem>
                    <SelectItem value="'Arial', sans-serif">Arial</SelectItem>
                    <SelectItem value="font-serif">Serif</SelectItem>
                    <SelectItem value="font-mono">Monospace</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="formWidth" className="text-sm">
                    Show Progress Bar
                  </Label>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Display a progress bar at the top of the form to indicate completion</p>
                </div>
                <Switch id="formWidth" checked={settings.showProgressBar || false} onCheckedChange={(checked) => handleChange("showProgressBar", checked)} />
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Class & student fields</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">Public forms never use live school data; a snapshot is saved with the form. Limit by class or gender is configured per field in each question’s “More options” (gear icon).</p>
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="useLiveSchoolDataForPublic" className="text-sm">
                    Use live school data (for builders)
                  </Label>
                  <p className="text-xs text-gray-500 dark:text-gray-400">When on, builders see live class/student lists; public still uses saved snapshot.</p>
                </div>
                <Switch id="useLiveSchoolDataForPublic" checked={settings.useLiveSchoolDataForPublic || false} onCheckedChange={(checked) => handleChange("useLiveSchoolDataForPublic", checked)} />
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">Notifications</h3>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="enableNotifications" className="text-sm">
                    Enable Notifications
                  </Label>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Get notified about new form submissions</p>
                </div>
                <Switch id="enableNotifications" checked={settings.enableNotifications || false} onCheckedChange={(checked) => handleChange("enableNotifications", checked)} />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="flex items-center gap-2">
                  <Switch id="emailNotifications" disabled={!settings.enableNotifications} checked={settings.enableNotifications && (settings.emailNotifications || false)} onCheckedChange={(checked) => handleChange("emailNotifications", checked)} />
                  <Label htmlFor="emailNotifications" className="text-sm cursor-pointer">
                    Email
                  </Label>
                </div>

                <div className="flex items-center gap-2">
                  <Switch id="whatsappNotifications" disabled={!settings.enableNotifications} checked={settings.enableNotifications && (settings.whatsappNotifications || false)} onCheckedChange={(checked) => handleChange("whatsappNotifications", checked)} />
                  <Label htmlFor="whatsappNotifications" className="text-sm cursor-pointer">
                    WhatsApp
                  </Label>
                </div>

                <div className="flex items-center gap-2">
                  <Switch id="smsNotifications" disabled={!settings.enableNotifications} checked={settings.enableNotifications && (settings.smsNotifications || false)} onCheckedChange={(checked) => handleChange("smsNotifications", checked)} />
                  <Label htmlFor="smsNotifications" className="text-sm cursor-pointer">
                    SMS
                  </Label>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="shrink-0 border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button onClick={onClose}>Apply Settings</Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default FormSettingsDialog;

import {
  ref as dbRef,
  push,
  set,
  get,
  update,
  remove,
  query,
  orderByKey,
  limitToLast,
} from "firebase/database";
import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { db, storage, auth } from "@/lib/firebase";

/**
 * Recursively removes `undefined` properties from objects before writing to
 * Firebase Realtime Database, which rejects `undefined` values in `set`/`update`.
 */
function stripUndefined(value) {
  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined ? null : stripUndefined(item)));
  }
  if (value !== null && typeof value === "object") {
    const cleaned = {};
    for (const [key, val] of Object.entries(value)) {
      if (val !== undefined) {
        cleaned[key] = stripUndefined(val);
      }
    }
    return cleaned;
  }
  return value;
}

export async function buildReferenceData(filters = {}, formFields = []) {
  // Provides reference choices for studentSelect, classSelect, subjectSelect if present
  return {
    students: [
      { id: "std-1", name: "Alex Johnson", classId: "grade-10", className: "Grade 10", sectionName: "A" },
      { id: "std-2", name: "Emma Watson", classId: "grade-10", className: "Grade 10", sectionName: "B" },
      { id: "std-3", name: "Liam Smith", classId: "grade-11", className: "Grade 11", sectionName: "A" },
    ],
    classes: [
      { id: "grade-9", name: "Grade 9", sections: [{ id: "A", name: "A" }, { id: "B", name: "B" }] },
      { id: "grade-10", name: "Grade 10", sections: [{ id: "A", name: "A" }, { id: "B", name: "B" }] },
      { id: "grade-11", name: "Grade 11", sections: [{ id: "A", name: "A" }, { id: "B", name: "B" }] },
      { id: "grade-12", name: "Grade 12", sections: [{ id: "A", name: "A" }, { id: "B", name: "B" }] },
    ],
    subjects: [
      { id: "math", name: "Mathematics" },
      { id: "science", name: "Science" },
      { id: "english", name: "English" },
      { id: "history", name: "History" },
    ],
  };
}

export const formService = {
  // Generate unique form ID
  _generateFormId(title) {
    const timestamp = Date.now();
    const titleSlug = title
      ? title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .substring(0, 30)
      : "form";
    return `${titleSlug}-${timestamp}`;
  },

  // Create form
  async createForm(formData) {
    try {
      const user = auth.currentUser;
      const formId = this._generateFormId(formData.title || formData.name);
      const formRecord = stripUndefined({
        ...formData,
        id: formId,
        title: formData.title || formData.name || "Untitled Form",
        createdBy: user?.uid || formData.createdBy || "anonymous",
        creatorEmail: user?.email || "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: formData.status || "draft",
        fields: formData.fields || [],
        settings: formData.settings || {
          allowAnonymous: true,
          submitConfirmation: "Thank you for your submission!",
        },
      });

      // Save under forms collection
      const targetRef = dbRef(db, `forms/${formId}`);
      await set(targetRef, formRecord);

      // If user is authenticated, also link in user's index
      if (user?.uid) {
        await set(dbRef(db, `userForms/${user.uid}/${formId}`), true);
      }

      return formRecord;
    } catch (error) {
      console.error("Error creating form:", error);
      throw error;
    }
  },

  // Helper to prevent hanging Firebase promises
  _withTimeout(promise, ms = 10000, errorMsg = "Database request timed out") {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error(errorMsg)), ms)),
    ]);
  },

  // Get all forms
  async getForms(options = {}) {
    try {
      const user = auth.currentUser;
      const formsQuery = query(dbRef(db, "forms"), orderByKey(), limitToLast(options.limit || 100));
      const snapshot = await this._withTimeout(get(formsQuery), 10000, "Forms load timed out. Please check your database connection.");

      if (!snapshot.exists()) {
        return [];
      }

      const formsData = snapshot.val();
      let formsList = Object.values(formsData);

      // Filter by current user if requested
      if (options.userOnly && user?.uid) {
        formsList = formsList.filter((f) => f.createdBy === user.uid);
      }

      // Filter by status if requested
      if (options.status && options.status !== "all") {
        formsList = formsList.filter((f) => f.status === options.status);
      }

      // Fetch response counts with safe per-item fallback and timeout
      const countsPromises = formsList.map(async (form) => {
        try {
          const [publicSnap, formRespSnap] = await this._withTimeout(
            Promise.all([
              get(dbRef(db, `publicFormResponses/${form.id}`)),
              get(dbRef(db, `formResponses/${form.id}`)),
            ]),
            3500
          );
          const responseKeys = new Set();
          if (publicSnap?.exists()) {
            Object.keys(publicSnap.val()).forEach((k) => responseKeys.add(k));
          }
          if (formRespSnap?.exists()) {
            Object.keys(formRespSnap.val()).forEach((k) => responseKeys.add(k));
          }
          return { ...form, responseCount: responseKeys.size };
        } catch {
          return { ...form, responseCount: form.responseCount || 0 };
        }
      });

      formsList = await Promise.all(countsPromises);

      // Sort by newest first
      return formsList.sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
    } catch (error) {
      console.error("Error fetching forms:", error);
      throw error;
    }
  },

  // Get single form by ID
  async getFormById(formId) {
    try {
      // 1. Try publicForms
      const publicSnap = await this._withTimeout(get(dbRef(db, `publicForms/${formId}`)), 5000).catch(() => null);
      if (publicSnap?.exists()) {
        return publicSnap.val();
      }

      // 2. Try forms collection
      const formSnap = await this._withTimeout(get(dbRef(db, `forms/${formId}`)), 5000).catch(() => null);
      if (formSnap?.exists()) {
        return formSnap.val();
      }

      // 3. Fallback search across schools (ems-modern compatibility)
      try {
        const sf = await get(dbRef(db, `/forms/${formId}`)).catch(() => null);
        if (sf?.exists()) {
          return sf.val();
        }

      } catch {
        // Fallback search optional
      }

      return null;
    } catch (error) {
      console.error("Error getting form by ID:", error);
      throw error;
    }
  },

  // Update form
  async updateForm(formId, updates) {
    try {
      const now = new Date().toISOString();
      const payload = stripUndefined({
        ...updates,
        updatedAt: now,
      });

      await update(dbRef(db, `forms/${formId}`), payload);

      // Sync publicForms if active/published
      const isPublic = updates.status === "active" || updates.status === "published" || updates.isPublic;
      if (isPublic) {
        const fullSnap = await get(dbRef(db, `forms/${formId}`));
        if (fullSnap.exists()) {
          await set(dbRef(db, `publicForms/${formId}`), fullSnap.val());
        }
      }

      return { id: formId, ...payload };
    } catch (error) {
      console.error("Error updating form:", error);
      throw error;
    }
  },

  // Delete form
  async deleteForm(formId) {
    try {
      const user = auth.currentUser;
      await Promise.all([
        remove(dbRef(db, `forms/${formId}`)),
        remove(dbRef(db, `publicForms/${formId}`)),
        remove(dbRef(db, `formResponses/${formId}`)),
        remove(dbRef(db, `publicFormResponses/${formId}`)),
        user?.uid ? remove(dbRef(db, `userForms/${user.uid}/${formId}`)) : Promise.resolve(),
      ]);
      return true;
    } catch (error) {
      console.error("Error deleting form:", error);
      throw error;
    }
  },

  // Duplicate form
  async duplicateForm(originalForm) {
    try {
      const title = `${originalForm.title || originalForm.name} (Copy)`;
      const newForm = {
        ...originalForm,
        id: undefined,
        title,
        status: "draft",
        isPublic: false,
        createdAt: undefined,
        updatedAt: undefined,
      };
      return await this.createForm(newForm);
    } catch (error) {
      console.error("Error duplicating form:", error);
      throw error;
    }
  },

  // Publish form
  async publishForm(formId) {
    try {
      const now = new Date().toISOString();
      const form = await this.getFormById(formId);
      if (!form) throw new Error("Form not found");

      const publishedForm = {
        ...form,
        status: "active",
        isPublic: true,
        publishedAt: now,
        updatedAt: now,
      };

      await Promise.all([
        update(dbRef(db, `forms/${formId}`), { status: "active", isPublic: true, publishedAt: now, updatedAt: now }),
        set(dbRef(db, `publicForms/${formId}`), publishedForm),
      ]);

      return publishedForm;
    } catch (error) {
      console.error("Error publishing form:", error);
      throw error;
    }
  },

  // Unpublish form
  async unpublishForm(formId) {
    try {
      const now = new Date().toISOString();
      await Promise.all([
        update(dbRef(db, `forms/${formId}`), { status: "draft", isPublic: false, updatedAt: now }),
        remove(dbRef(db, `publicForms/${formId}`)),
      ]);
      return true;
    } catch (error) {
      console.error("Error unpublishing form:", error);
      throw error;
    }
  },

  // Submit response
  async submitResponse(formId, responseData) {
    try {
      const user = auth.currentUser;
      const responsePayload = stripUndefined({
        id: `resp_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        formId,
        data: responseData,
        submittedAt: new Date().toISOString(),
        submittedBy: user ? { uid: user.uid, email: user.email, name: user.displayName } : "anonymous",
      });

      const newRef = push(dbRef(db, `publicFormResponses/${formId}`));
      responsePayload.id = newRef.key;
      await set(newRef, responsePayload);

      // Also mirror in standard formResponses
      await set(dbRef(db, `formResponses/${formId}/${newRef.key}`), responsePayload);

      return responsePayload;
    } catch (error) {
      console.error("Error submitting response:", error);
      throw error;
    }
  },

  // Get responses for form
  async getResponses(formId) {
    try {
      const [publicSnap, formSnap] = await Promise.all([
        get(dbRef(db, `publicFormResponses/${formId}`)),
        get(dbRef(db, `formResponses/${formId}`)),
      ]);

      const responsesMap = {};
      if (publicSnap.exists()) {
        const val = publicSnap.val();
        Object.entries(val).forEach(([key, res]) => {
          responsesMap[key] = { id: key, ...res };
        });
      }
      if (formSnap.exists()) {
        const val = formSnap.val();
        Object.entries(val).forEach(([key, res]) => {
          responsesMap[key] = { id: key, ...res };
        });
      }

      return Object.values(responsesMap).sort(
        (a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0)
      );
    } catch (error) {
      console.error("Error fetching form responses:", error);
      throw error;
    }
  },

  // Update response data
  async updateFormResponse(formId, responseId, updatedData) {
    try {
      const payload = stripUndefined({
        data: updatedData,
        updatedAt: Date.now(),
      });
      await Promise.all([
        update(dbRef(db, `publicFormResponses/${formId}/${responseId}`), payload),
        update(dbRef(db, `formResponses/${formId}/${responseId}`), payload),
      ]);
      return true;
    } catch (error) {
      console.error("Error updating form response:", error);
      throw error;
    }
  },

  // Update response status
  async updateResponseStatus(formId, responseId, status) {
    try {
      const payload = { status, updatedAt: Date.now() };
      await Promise.all([
        update(dbRef(db, `publicFormResponses/${formId}/${responseId}`), payload),
        update(dbRef(db, `formResponses/${formId}/${responseId}`), payload),
      ]);
      return true;
    } catch (error) {
      console.error("Error updating response status:", error);
      throw error;
    }
  },

  // Delete response
  async deleteResponse(formId, responseId) {
    try {
      await Promise.all([
        remove(dbRef(db, `publicFormResponses/${formId}/${responseId}`)),
        remove(dbRef(db, `formResponses/${formId}/${responseId}`)),
      ]);
      return true;
    } catch (error) {
      console.error("Error deleting response:", error);
      throw error;
    }
  },

  // Upload file to Firebase Storage
  async uploadFile(file, formId, fieldId) {
    try {
      const extension = file.name.split(".").pop();
      const fileName = `${fieldId}_${Date.now()}.${extension}`;
      const fileRef = storageRef(storage, `forms/${formId}/${fileName}`);
      await uploadBytes(fileRef, file);
      const downloadURL = await getDownloadURL(fileRef);
      return {
        name: file.name,
        size: file.size,
        type: file.type,
        url: downloadURL,
        storagePath: `forms/${formId}/${fileName}`,
      };
    } catch (error) {
      console.error("Error uploading file:", error);
      throw error;
    }
  },
};

export default formService;

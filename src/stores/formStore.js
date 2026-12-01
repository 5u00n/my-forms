import { create } from "zustand";
import formService from "@/services/formService";

export const useFormStore = create((set, get) => ({
  forms: [],
  currentForm: null,
  formResponses: {},
  isLoadingForms: false,
  isLoadingResponses: false,
  isSaving: false,
  isFormSaving: false,
  error: null,

  loadForms: async (options = {}) => {
    set({ isLoadingForms: true, error: null });
    try {
      const forms = await formService.getForms(options);
      set({ forms, isLoadingForms: false });
      return forms;
    } catch (error) {
      set({ error: error.message, isLoadingForms: false });
      throw error;
    }
  },

  loadFormById: async (formId) => {
    set({ isSaving: true, error: null });
    try {
      const form = await formService.getFormById(formId);
      set({ currentForm: form, isSaving: false });
      return form;
    } catch (error) {
      set({ error: error.message, isSaving: false });
      throw error;
    }
  },

  getFormById: (formId) => {
    const state = get();
    return state.forms.find((f) => f.id === formId) || (state.currentForm?.id === formId ? state.currentForm : null);
  },

  addForm: (form) =>
    set((state) => ({
      forms: [form, ...state.forms.filter((f) => f.id !== form.id)],
    })),

  updateForm: (formId, updates) =>
    set((state) => ({
      forms: state.forms.map((f) => (f.id === formId ? { ...f, ...updates } : f)),
      currentForm:
        state.currentForm && state.currentForm.id === formId
          ? { ...state.currentForm, ...updates }
          : state.currentForm,
    })),

  updateFormLocally: (formId, updates) =>
    set((state) => ({
      forms: state.forms.map((f) => (f.id === formId ? { ...f, ...updates } : f)),
      currentForm:
        state.currentForm && state.currentForm.id === formId
          ? { ...state.currentForm, ...updates }
          : state.currentForm,
    })),

  saveForm: async (service, payload) => {
    const { id, ...rest } = payload;
    set({ isFormSaving: true, isSaving: true });
    try {
      let saved;
      if (id) {
        saved = await service.updateForm(id, { ...rest, updatedAt: new Date().toISOString() });
        const merged = { id, ...rest, ...saved };
        get().updateForm(id, merged);
        set({ currentForm: merged, isFormSaving: false, isSaving: false });
        return merged;
      } else {
        saved = await service.createForm(rest);
        get().addForm(saved);
        set({ currentForm: saved, isFormSaving: false, isSaving: false });
        return saved;
      }
    } catch (error) {
      set({ isFormSaving: false, isSaving: false });
      throw error;
    }
  },

  deleteFormLocally: (formId) =>
    set((state) => ({
      forms: state.forms.filter((f) => f.id !== formId),
      currentForm: state.currentForm && state.currentForm.id === formId ? null : state.currentForm,
    })),

  setCurrentForm: (form) => set({ currentForm: form }),

  loadResponses: async (formId) => {
    set({ isLoadingResponses: true, error: null });
    try {
      const responses = await formService.getResponses(formId);
      set((state) => ({
        formResponses: {
          ...state.formResponses,
          [formId]: responses,
        },
        isLoadingResponses: false,
      }));
      return responses;
    } catch (error) {
      set({ error: error.message, isLoadingResponses: false });
      throw error;
    }
  },
}));

export default useFormStore;

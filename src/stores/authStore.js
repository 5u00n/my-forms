import { create } from "zustand";
import { auth, loginWithGoogle, logoutUser } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

export const useAuthStore = create((set) => ({
  user: null,
  loading: true,
  error: null,

  initAuth: () => {
    set({ loading: true });
    return onAuthStateChanged(auth, (user) => {
      set({ user, loading: false, error: null });
    });
  },

  signInWithGoogle: async () => {
    set({ loading: true, error: null });
    try {
      const user = await loginWithGoogle();
      set({ user, loading: false });
      return user;
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  logout: async () => {
    set({ loading: true });
    try {
      await logoutUser();
      set({ user: null, loading: false });
    } catch (error) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },
}));

export default useAuthStore;

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createIdbStorage } from "../../shared/utils/idbStorage";
import { applySectionRemoval, applySectionUpdate, clearCvEdits, createBlankCv, exportCvPdf, processCvUpload } from "./cvService";

export const useCvStore = create(
  persist(
    (set, get) => ({
      cv: null,
      busy: false,
      error: "",

      uploadCv: async (file, existingSkills = {}) => {
        if (!file) return [];
        set({ busy: true, error: "" });
        try {
          const { cv, newSkills } = await processCvUpload(file, existingSkills);
          set({ cv, busy: false, error: "" });
          return newSkills;
        } catch (e) {
          set({ busy: false, error: e.message || "Could not read CV file." });
          return [];
        }
      },

      createBlankCv: () => set({ cv: createBlankCv(), busy: false, error: "" }),
      setCv: (cv) => set({ cv }),
      removeCv: () => set({ cv: null, busy: false, error: "" }),

      updateSection: (key, value) => {
        const cv = get().cv;
        if (cv) set({ cv: applySectionUpdate(cv, key, value) });
      },

      removeSection: (key) => {
        const cv = get().cv;
        if (cv) set({ cv: applySectionRemoval(cv, key) });
      },

      resetEdits: () => {
        const cv = get().cv;
        if (cv) set({ cv: clearCvEdits(cv) });
      },

      downloadPdf: () => exportCvPdf(get().cv),
    }),
    {
      name: "huntly-cv",
      version: 1,
      storage: createJSONStorage(() => createIdbStorage("cv")),
      partialize: (s) => ({ cv: s.cv }),
    }
  )
);

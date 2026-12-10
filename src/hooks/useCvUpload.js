import { useState } from "react";
import { useAppStore } from "../store/useAppStore";
import { VOCABULARY } from "../config/skillVocabulary";
import { readCv, findTerms } from "../lib/cv";

const NEW_SKILL_WEIGHT = 2;

/** Reads a CV, saves it, and adds any skills it mentions to the ranking profile automatically. */
export function useCvUpload() {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const upload = async (file) => {
    if (!file) return;
    setBusy(true); setError("");
    try {
      const { text, lines, html, dataUrl } = await readCv(file);
      if (!text.trim()) throw new Error("No text found in this file. If it is a scan, export it as a text PDF first.");
      const { profile, updateProfile, setCv } = useAppStore.getState();
      const fresh = findTerms(text, VOCABULARY).filter((k) => !(k in profile.skills));
      updateProfile({ skills: { ...profile.skills, ...Object.fromEntries(fresh.map((k) => [k, NEW_SKILL_WEIGHT])) } });
      setCv({ name: file.name, text, lines, html, dataUrl, added: fresh.length });
    } catch (e) { setError(e.message); }
    setBusy(false);
  };
  return { upload, busy, error };
}

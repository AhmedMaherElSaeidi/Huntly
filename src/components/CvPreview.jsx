import { useEffect, useRef, useState } from "react";
import { useAppStore } from "../store/useAppStore";
import { loadPdfJs } from "../lib/cv";
import CvBlocks from "./cv/CvBlocks";

function PdfPages({ dataUrl }) {
  const box = useRef(null);
  const [status, setStatus] = useState("Loading pages...");
  useEffect(() => {
    let stop = false;
    (async () => {
      try {
        const data = Uint8Array.from(atob(dataUrl.split(",")[1]), (c) => c.charCodeAt(0));
        const pdf = await (await loadPdfJs()).getDocument({ data }).promise;
        box.current.replaceChildren();
        for (let i = 1; i <= pdf.numPages && !stop; i++) {
          const page = await pdf.getPage(i), viewport = page.getViewport({ scale: 1.6 });
          const canvas = Object.assign(document.createElement("canvas"), { width: viewport.width, height: viewport.height, className: "pdf-page" });
          await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
          if (!stop) box.current.appendChild(canvas);
        }
        setStatus("");
      } catch { setStatus("Could not show the original file. The Blocks view still works."); }
    })();
    return () => { stop = true; };
  }, [dataUrl]);
  return <div className="pdf-pages">{status && <p className="note">{status}</p>}<div ref={box} className="pdf-stack" /></div>;
}

export default function CvPreview() {
  const cv = useAppStore((s) => s.cv), skills = useAppStore((s) => s.profile.skills);
  const [tab, setTab] = useState("blocks");
  if (!cv) return null;
  const hasOriginal = Boolean(cv.dataUrl || cv.html), view = hasOriginal ? tab : "blocks";
  return (
    <section className="cv-view">
      <div className="view-head">
        <div><h3>Your CV, block by block</h3><p className="note">Highlighted words are skills the app matched.</p></div>
        {hasOriginal && (
          <div className="seg fill" role="radiogroup" aria-label="Preview type">
            {[["blocks", "Blocks"], ["original", "Original"]].map(([v, l]) => (
              <button key={v} role="radio" aria-checked={view === v} className={view === v ? "on" : ""} onClick={() => setTab(v)}>{l}</button>
            ))}
          </div>
        )}
      </div>
      {view === "blocks" && <CvBlocks cv={cv} skills={skills} />}
      {view === "original" && cv.dataUrl && <div className="panel"><PdfPages dataUrl={cv.dataUrl} /></div>}
      {/* mammoth output only contains a small set of safe tags, and the file is the person's own */}
      {view === "original" && cv.html && <div className="doc-html" dangerouslySetInnerHTML={{ __html: cv.html.replace(/<script[\s\S]*?<\/script>/gi, "") }} />}
    </section>
  );
}

import { useEffect, useRef, useState } from "react";
import { useAppStore } from "../store/useAppStore";
import { loadPdfJs } from "../lib/cv";
import { downloadBlob } from "../lib/download";
import { buildCvPdf, cvPdfFilename } from "../lib/cvPdf";
import { buildCvSections } from "./cv/cvSections";
import CvBlocks from "./cv/CvBlocks";
import Icon from "./ui/Icon";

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
  const cv = useAppStore((s) => s.cv), setCv = useAppStore((s) => s.setCv), skills = useAppStore((s) => s.profile.skills);
  const [tab, setTab] = useState("blocks");
  if (!cv) return null;
  const hasOriginal = Boolean(cv.dataUrl || cv.html), view = hasOriginal ? tab : "blocks";
  const hasEdits = Boolean(cv.edits && Object.keys(cv.edits).length > 0);
  const resetEdits = () => {
    const { edits: _gone, ...rest } = cv;
    setCv(cv.scratch ? { ...rest, text: "" } : rest);
  };
  const downloadPdf = async () => {
    const sections = buildCvSections(cv);
    const blob = await buildCvPdf(sections);
    downloadBlob(blob, cvPdfFilename(sections, cv.name));
  };

  return (
    <section className="cv-view">
      <div className="view-head">
        <div>
          <h3>CV Preview</h3>
          <p className="note">Structured view of your uploaded CV. Highlighted words are skills matched by your ranking profile.</p>
        </div>
        <div className="view-actions">
          {hasEdits && view === "blocks" && (
            <button type="button" className="link" onClick={resetEdits}>Reset edits</button>
          )}
          <button type="button" className="btn primary pill cv-dl-btn" onClick={downloadPdf}>
            <Icon name="download" /><span>Download PDF</span>
          </button>
          {hasOriginal && (
            <div className="seg fill" role="radiogroup" aria-label="Preview type">
              {[["blocks", "Blocks"], ["original", "Original"]].map(([v, l]) => (
                <button key={v} role="radio" aria-checked={view === v} className={view === v ? "on" : ""} onClick={() => setTab(v)}>{l}</button>
              ))}
            </div>
          )}
        </div>
      </div>
      {view === "blocks" && <CvBlocks key={`${cv.name}-${cv.scratch ? "scratch" : cv.text?.length || 0}`} cv={cv} skills={skills} />}
      {view === "original" && cv.dataUrl && <div className="panel"><PdfPages dataUrl={cv.dataUrl} /></div>}
      {/* mammoth output only contains a small set of safe tags, and the file is the person's own */}
      {view === "original" && cv.html && <div className="doc-html" dangerouslySetInnerHTML={{ __html: cv.html.replace(/<script[\s\S]*?<\/script>/gi, "") }} />}
    </section>
  );
}

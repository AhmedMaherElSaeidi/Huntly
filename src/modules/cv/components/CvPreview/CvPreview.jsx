import { useEffect, useRef, useState } from "react";
import Icon from "../../../../shared/components/Icon/Icon";
import { useCvStore } from "../../cvStore";
import { loadPdfJs } from "../../cvService";
import { useSearchStore } from "../../../search/searchStore";
import CvBlocks from "../CvBlocks/CvBlocks";
import "./CvPreview.scss";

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
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 1.6 });
          const canvas = Object.assign(document.createElement("canvas"), {
            width: viewport.width,
            height: viewport.height,
            className: "pdf-page",
          });
          await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
          if (!stop) box.current.appendChild(canvas);
        }
        setStatus("");
      } catch {
        setStatus("Could not show the original file. The Blocks view still works.");
      }
    })();
    return () => { stop = true; };
  }, [dataUrl]);

  return (
    <div className="pdf-pages">
      {status && <p className="note">{status}</p>}
      <div ref={box} className="pdf-stack" />
    </div>
  );
}

export default function CvPreview() {
  const cv = useCvStore((s) => s.cv);
  const resetEdits = useCvStore((s) => s.resetEdits);
  const downloadPdf = useCvStore((s) => s.downloadPdf);
  const skills = useSearchStore((s) => s.profile.skills);
  const [tab, setTab] = useState("blocks");

  if (!cv) return null;

  const hasOriginal = Boolean(cv.dataUrl || cv.html);
  const view = hasOriginal ? tab : "blocks";
  const hasEdits = Boolean(cv.edits && Object.keys(cv.edits).length > 0);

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
            <Icon name="download" />
            <span>Download PDF</span>
          </button>
          {hasOriginal && (
            <div className="seg fill" role="radiogroup" aria-label="Preview type">
              {[["blocks", "Blocks"], ["original", "Original"]].map(([v, l]) => (
                <button key={v} type="button" role="radio" aria-checked={view === v} className={view === v ? "on" : ""} onClick={() => setTab(v)}>
                  {l}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {view === "blocks" && <CvBlocks key={`${cv.name}-${cv.scratch ? "scratch" : cv.text?.length || 0}`} cv={cv} skills={skills} />}
      {view === "original" && cv.dataUrl && <div className="panel"><PdfPages dataUrl={cv.dataUrl} /></div>}
      {view === "original" && cv.html && (
        <div className="doc-html" dangerouslySetInnerHTML={{ __html: cv.html.replace(/<script[\s\S]*?<\/script>/gi, "") }} />
      )}
    </section>
  );
}

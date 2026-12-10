import { useRef } from "react";
import "./FilePick.scss";

export default function FilePick({ label, children, accept, onFiles, multiple = true, className = "btn" }) {
  const ref = useRef(null);
  return (
    <>
      <button type="button" className={className} onClick={() => ref.current.click()}>
        {children ?? label}
      </button>
      <input
        ref={ref}
        type="file"
        multiple={multiple}
        accept={accept}
        hidden
        onChange={(e) => {
          onFiles([...e.target.files]);
          e.target.value = "";
        }}
      />
    </>
  );
}

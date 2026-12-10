import CvPanel from "../../components/CvPanel/CvPanel";
import CvPreview from "../../components/CvPreview/CvPreview";
import "./CvPage.scss";

export default function CvPage() {
  return (
    <div className="cv-page">
      <div className="col cv-side">
        <CvPanel />
      </div>
      <div className="col cv-main">
        <CvPreview />
      </div>
    </div>
  );
}

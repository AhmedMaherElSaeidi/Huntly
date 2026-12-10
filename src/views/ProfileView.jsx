import CvPanel from "../components/CvPanel";
import CvPreview from "../components/CvPreview";

export default function ProfileView() {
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

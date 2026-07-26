import { CCTVEvidenceDetail } from "../components/evidence/EvidenceTypeDetail";

export function CCTVViewerPage() {
  return (
    <CCTVEvidenceDetail
      title="CCTV Viewer — Prestige Mall Entrance"
      description="Second CCTV angle, Prestige Mall entrance camera Day 15, 22:14 — vehicle KA-01-AB-1234 detected, confidence 97%"
      dayLogged={15}
      plate="KA-01-AB-1234"
      detectionConfidence={0.97}
      timestamp="22:14"
      vehicleType="Maruti Swift"
      claimNote="This CCTV frame corroborates Claim 1 (Ravi Kumar presence at scene). Vehicle KA-01-AB-1234 was independently confirmed by tower data and phone Bluetooth forensics. Day 15 angle provided the final high-confidence verification that moved Claim 1 from High (82%) to Verified (94%)."
    />
  );
}

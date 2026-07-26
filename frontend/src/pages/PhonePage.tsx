import { PhoneEvidenceDetail } from "../components/evidence/EvidenceTypeDetail";

export function PhonePage() {
  return (
    <PhoneEvidenceDetail
      title="Phone Forensics — Ravi Kumar"
      description="Ravi Kumar's phone seized — dump analysis pending"
      dayLogged={5}
      imei="35xxxxxxxxxxxxx"
      sim="Airtel, activated 2019"
      extended={{
        calls: 53,
        sms: 2,
        tower: "BLR-WF-0412",
        towerWindow: "22:10–22:40 (exact incident window)",
        towerMatchNote: "✓ Matches crime scene ping",
        bluetooth: "1 device (car handsfree — KA-01-AB-1234)",
        bluetoothNote: "Links phone to vehicle KA-01-AB-1234 (matches CCTV detection)",
        locationTimeline: [
          { time: "21:40", label: "Home" },
          { time: "22:10", label: "Crime scene (tower BLR-WF-0412)" },
          { time: "23:05", label: "Return home" },
        ],
      }}
    />
  );
}

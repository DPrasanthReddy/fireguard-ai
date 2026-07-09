import Topbar from "@/components/Topbar";
import CameraMonitor from "@/components/CameraMonitor";

export default function CameraPage() {
  return (
    <>
      <Topbar title="Live Camera Monitor" subtitle="Continuously samples frames and runs AI detection automatically" />
      <main className="flex-1 p-6">
        <CameraMonitor />
      </main>
    </>
  );
}

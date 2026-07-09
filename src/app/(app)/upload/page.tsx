import Topbar from "@/components/Topbar";
import UploadPanel from "@/components/UploadPanel";

export default function UploadPage() {
  return (
    <>
      <Topbar title="Upload & Detect" subtitle="Run the AI detector on a snapshot image" />
      <main className="flex-1 p-6">
        <UploadPanel />
      </main>
    </>
  );
}

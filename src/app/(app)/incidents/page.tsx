import Topbar from "@/components/Topbar";
import IncidentsTable from "@/components/IncidentsTable";

export default function IncidentsPage() {
  return (
    <>
      <Topbar title="Incident Management" subtitle="Review, filter and resolve detected incidents" />
      <main className="flex-1 p-6">
        <IncidentsTable />
      </main>
    </>
  );
}

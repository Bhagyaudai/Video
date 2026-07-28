import { Sidebar } from "@/components/layout/sidebar";

export default function DashboardGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="relative flex-1 overflow-x-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute inset-0 grid-noise opacity-40" />
        <div className="relative z-10 mx-auto max-w-7xl">{children}</div>
      </main>
    </div>
  );
}

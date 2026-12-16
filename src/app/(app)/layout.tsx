import Nav from "@/components/Nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-ink-50">
      <Nav />
      <main className="md:ps-64 pb-28 md:pb-12 print:ps-0 print:pb-0">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 py-6 sm:py-10">{children}</div>
      </main>
    </div>
  );
}

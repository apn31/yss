import StateNavbar from "@/components/layout/StateNavbar";
import StateFooter from "@/components/layout/StateFooter";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <StateNavbar />
      <main className="flex-1">{children}</main>
      <StateFooter />
    </div>
  );
}

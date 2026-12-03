// Public pages (landing, browse, donation details, impact, profiles, login, register):
// the top navbar and the footer.
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { VerifyBanner } from "@/components/VerifyBanner";
import { Suspense } from "react";

/** Navbar on top, the page, the footer at the bottom. */
export default function PublicLayout({ children }: LayoutProps<"/[lang]">) {
  return (
    <>
      <Navbar />
      <Suspense fallback={null}>
        <VerifyBanner />
      </Suspense>
      {/* "Skip to content" in the navbar jumps here. */}
      <div id="main-content" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </div>
      <Footer />
    </>
  );
}

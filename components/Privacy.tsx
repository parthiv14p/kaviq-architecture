import { BRAND } from "@/lib/brand";
import { studio } from "@/lib/content";
import { Footer } from "./Footer";

export function Privacy() {
  return (
    <>
      <section data-tone="ivory" className="gutter bg-ivory pb-[16svh] pt-[clamp(110px,18svh,190px)]">
        <h1 className="text-display">Privacy Policy</h1>
        <div className="mt-10 grid max-w-[62ch] gap-6 text-lead">
          <p>
            When you send an enquiry to {BRAND.legalName} we store what you wrote and how to reach you so that our team can reply. We do not sell it or use it for advertising.
          </p>
          <p>
            Enquiries are kept for {BRAND.retentionPeriod} and then deleted. You can ask to see, correct or delete yours at any time by writing to {studio.email}.
          </p>
          <p>We record privacy-friendly aggregate page interactions without third-party advertising trackers or cross-site tracking cookies.</p>
        </div>
        <h2 id="credits" className="mt-20 text-heading">
          {BRAND.showcaseCreditNote ? "Visualisation & image credits" : "Practice photography & credits"}
        </h2>
        <div className="mt-6 grid max-w-[62ch] gap-4">
          {BRAND.showcaseCreditNote ? (
            <>
              <p>
                Architectural studies, CAD plates, and spatial 3D visualisations on this portfolio demonstrate the design method and optical lighting pipeline of {BRAND.legalName}.
              </p>
              <p>
                Select interior furniture and botanical models in the showcase renders adapt openly licensed assets: sofa and potted plant by Eric Chadwick, Darmstadt Graphics Group (
                <a className="link" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), derived from public-domain geometry by Fran Calvente and Rico Cilliers; chair (public domain); pine vegetation grown with EZ-Tree by Daniel Greenheck (MIT).
              </p>
            </>
          ) : (
            <p>
              All photography, drawings, and project documentation remain the copyright of {BRAND.legalName} and respective project collaborators.
            </p>
          )}
        </div>
      </section>
      <Footer />
    </>
  );
}

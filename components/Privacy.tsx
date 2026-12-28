import { studio } from "@/lib/content";
import { Footer } from "./Footer";
export function Privacy() {
  return (
    <>
      <section data-tone="ivory" className="gutter bg-ivory pb-[16svh] pt-[clamp(110px,18svh,190px)]">
        <h1 className="text-display">Privacy Policy</h1>
        <p className="mt-8 max-w-[62ch] text-note text-clay">Draft for the studio to review with a legal adviser before launch.</p>
        <div className="mt-6 grid max-w-[62ch] gap-6 text-lead">
          <p>When you send an enquiry we store what you wrote and how to reach you, so that we can reply. We do not sell it or use it for advertising.</p>
          <p>Enquiries are kept for [retention period] and then deleted. You can ask to see, correct or delete yours at any time by writing to {studio.email}.</p>
          <p>This site sets no advertising or tracking cookies.</p>
        </div>
        <h2 id="credits" className="mt-20 text-heading">Image credits</h2>
        <div className="mt-6 grid max-w-[62ch] gap-4">
          <p>The buildings, models and drawings on this site are original computer-made images. They show imagined places, not finished projects.</p>
          <p>Some furniture and planting inside them comes from openly licensed work: sofa and potted plant by Eric Chadwick, Darmstadt Graphics Group (<a className="link" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>), based on public-domain models by Fran Calvente and Rico Cilliers. Colours and fabrics were changed. Chair: public domain. Trees: grown with EZ-Tree by Daniel Greenheck (MIT).</p>
        </div>
      </section>
      <Footer />
    </>
  );
}

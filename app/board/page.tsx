import type { Metadata } from "next";
import { Board } from "@/components/Board";
import { house } from "@/lib/house";
export const metadata: Metadata = { title: `${house.name}, presentation board`, robots: { index: false } };
/** The board on its own. Print this page and choose "Save as PDF" to get a true A1 sheet. */
export default function Page() {
  return <><style>{`@page{size:594mm 841mm;margin:0}@media print{header,.no-print{display:none!important}html,body{background:#f4f1ea;-webkit-print-color-adjust:exact;print-color-adjust:exact}.print-board{width:594mm!important;margin:0!important;padding:0!important}}`}</style><div className="print-board bg-char pt-[72px] print:pt-0"><Board id="page" interactive /></div></>;
}

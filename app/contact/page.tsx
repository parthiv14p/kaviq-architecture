import type { Metadata } from "next";
import { Contact } from "@/components/Contact";
export const metadata: Metadata = { title: "Contact", description: "Tell the studio about your site, your project and when you would like to start.", alternates: { canonical: "/contact" } };
export default function Page() { return <Contact />; }

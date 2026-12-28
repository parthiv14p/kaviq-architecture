import type { Metadata } from "next";
import { Privacy } from "@/components/Privacy";
export const metadata: Metadata = { title: "Privacy Policy", description: "What the studio stores when you send an enquiry.", alternates: { canonical: "/privacy" } };
export default function Page() { return <Privacy />; }

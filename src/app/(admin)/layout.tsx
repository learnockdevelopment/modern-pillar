import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cairo, fraunces, ibmPlexMono, interTight } from "../fonts";
import "./admin/admin.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Modern Pillar — CMS Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${fraunces.variable} ${interTight.variable} ${ibmPlexMono.variable} ${cairo.variable}`}
    >
      <body className="adm-body">{children}</body>
    </html>
  );
}

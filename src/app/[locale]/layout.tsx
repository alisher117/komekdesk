import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { komekdeskConfig } from "@/komekdesk/config/config";
import "../globals.css";

export const metadata: Metadata = {
  title: komekdeskConfig.name,
};

export function generateStaticParams() {
  return komekdeskConfig.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!komekdeskConfig.locales.includes(locale)) notFound();

  const brandVars = {
    "--cd-primary": komekdeskConfig.branding.primaryColor,
    "--cd-font": komekdeskConfig.branding.fontFamily ?? "system-ui",
  } as CSSProperties;

  return (
    <html lang={locale} style={brandVars}>
      <body className="antialiased">{children}</body>
    </html>
  );
}

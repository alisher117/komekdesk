import type { NextConfig } from "next";
import { komekdeskConfig } from "./src/komekdesk/config/config";
import { DASHBOARD_PATH } from "./src/komekdesk/web/routes";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  outputFileTracingRoot: __dirname,
  serverExternalPackages: ["exceljs"],
    async headers() {
    const locales = komekdeskConfig.locales.join("|");
    const embedOrigins = process.env.KOMEKDESK_EMBED_ORIGINS?.trim() || "*";
    return [
      { source: `/((?!(?:${locales})/embed$).*)`, headers: securityHeaders },
      {
        source: `/:locale(${locales})/embed`,
        headers: [
          ...securityHeaders.filter((h) => h.key !== "X-Frame-Options"),
          { key: "Content-Security-Policy", value: `frame-ancestors ${embedOrigins}` },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/",
        destination: `/${komekdeskConfig.defaultLocale}${DASHBOARD_PATH}`,
        permanent: false,
      },
      {
        source: `/:locale(${komekdeskConfig.locales.join("|")})`,
        destination: `/:locale${DASHBOARD_PATH}`,
        permanent: false,
      },
    ];
  },
};

export default nextConfig;

import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/plan/",
        "/plans",
        "/settings",
        "/invite/",
        "/here/",
        "/letter/",
        "/oauth/",
        "/api/",
      ],
    },
  };
}

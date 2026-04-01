export const siteConfig = {
  name: "do.it",
  tagline: "Ship faster, together",
  description: "Production-ready project management for teams that build. Kanban boards, initiative tracking, and issue management in one place.",
  auth: {
    googleOAuthUrl: "https://auth.emergentagent.com",
  },
  navigation: {
    mainLinks: [
      { key: "dashboard", path: "/dashboard", i18nKey: "nav.dashboard" },
    ],
  },
  boardTypes: ["initiatives", "design", "frontend", "backend", "bugs"] as const,
} as const;

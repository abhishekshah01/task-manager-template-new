/**
 * Shared issue style and board mapping constants.
 * Single source of truth — imported by IssueCard, IssueSidePanel, IssuePage, Dashboard, TopBar.
 */

export const TYPE_STYLES: Record<string, string> = {
  INITIATIVE: "bg-[#E0E7FF] text-[#3730A3] border-[#C7D2FE]",
  DESIGN: "bg-[#FFEDD5] text-[#9A3412] border-[#FED7AA]",
  FRONTEND: "bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]",
  BACKEND: "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]",
  QA: "bg-[#FEF9C3] text-[#854D0E] border-[#FEF08A]",
  BUG: "bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]",
};

export const BOARD_MAP: Record<string, string> = {
  INITIATIVE: "initiatives",
  DESIGN: "design",
  FRONTEND: "frontend",
  BACKEND: "backend",
  QA: "backend",
  BUG: "bugs",
};

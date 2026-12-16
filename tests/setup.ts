import { beforeEach, vi } from "vitest";
import { resetDbForTests } from "@/lib/db";

// Server actions call these Next.js helpers; outside a request they would throw.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw Object.assign(new Error(`REDIRECT ${to}`), { redirectTo: to });
  },
}));
vi.mock("@/lib/auth", () => ({ requireAuth: async () => {} }));

// Every test gets a fresh in-memory database.
beforeEach(() => resetDbForTests());

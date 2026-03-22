import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ActiveRole = "creator" | "editor";

type UserStore = {
  activeRole: ActiveRole;
  setActiveRole: (role: ActiveRole) => void;
};

export const useUserStore = create<UserStore>()(
  persist(
    (set) => ({
      activeRole: "creator",
      setActiveRole: (activeRole) => set({ activeRole }),
    }),
    { name: "cliplink-active-role" },
  ),
);

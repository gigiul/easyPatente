import { create } from "zustand";
import type { View } from "react-native";

export type TourStep =
  | "category"
  | "module"
  | "question"
  | "answer"
  | "feedback"
  | "navigation"
  | "done";
export type TourTarget =
  | "category"
  | "module"
  | "question"
  | "answer"
  | "feedback"
  | "navigation"
  | "progress";
export const tourStages: Record<TourStep, 1 | 2 | 3 | 4> = {
  category: 1,
  module: 2,
  question: 3,
  answer: 3,
  feedback: 3,
  navigation: 4,
  done: 4,
};
export interface TourSession {
  account: string;
  replay: boolean;
  categoryId: string;
  categoryName: string;
  batchId: string;
  batchTitle: string;
}
interface WalkthroughStore {
  session: TourSession | null;
  step: TourStep;
  run: number;
  targets: Partial<Record<TourTarget, View>>;
  start: (session: TourSession, step: TourStep) => void;
  advance: (step: TourStep) => void;
  stop: () => void;
  register: (id: TourTarget, view: View | null) => void;
}
export const useWalkthrough = create<WalkthroughStore>((set) => ({
  session: null,
  step: "category",
  run: 0,
  targets: {},
  start: (session, step) =>
    set((state) => ({ session, step, run: state.run + 1 })),
  advance: (step) => set({ step }),
  stop: () => set({ session: null }),
  register: (id, view) =>
    set((state) => {
      if (state.targets[id] === view || (!view && !state.targets[id]))
        return state;
      const targets = { ...state.targets };
      if (view) targets[id] = view;
      else delete targets[id];
      return { targets };
    }),
}));

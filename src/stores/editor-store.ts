"use client";

import { create } from "zustand";

export type EditorScene = {
  id: string;
  title: string;
  order: number;
  startTime: number;
  endTime: number;
  duration: number;
  prompt: string;
  status: string;
  outputUrl?: string | null;
  emotion?: string | null;
  selected?: boolean;
};

type EditorState = {
  scenes: EditorScene[];
  selectedId: string | null;
  playhead: number;
  zoom: number;
  setScenes: (scenes: EditorScene[]) => void;
  selectScene: (id: string | null) => void;
  setPlayhead: (t: number) => void;
  setZoom: (z: number) => void;
  updateSceneLocal: (id: string, patch: Partial<EditorScene>) => void;
  reorder: (from: number, to: number) => void;
};

export const useEditorStore = create<EditorState>((set, get) => ({
  scenes: [],
  selectedId: null,
  playhead: 0,
  zoom: 12,
  setScenes: (scenes) => set({ scenes }),
  selectScene: (id) => set({ selectedId: id }),
  setPlayhead: (playhead) => set({ playhead }),
  setZoom: (zoom) => set({ zoom }),
  updateSceneLocal: (id, patch) =>
    set({
      scenes: get().scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }),
  reorder: (from, to) => {
    const scenes = [...get().scenes];
    const [item] = scenes.splice(from, 1);
    scenes.splice(to, 0, item);
    set({
      scenes: scenes.map((s, i) => ({ ...s, order: i })),
    });
  },
}));

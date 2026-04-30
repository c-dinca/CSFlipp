import { create } from 'zustand';
import * as flipsApi from '../api/flips';

const useFlipsStore = create((set, get) => ({
  flips: [],
  loading: false,
  error: null,

  fetchFlips: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await flipsApi.getFlips();
      set({ flips: data });
    } catch (err) {
      set({ error: err.response?.data?.message ?? 'Failed to fetch flips' });
    } finally {
      set({ loading: false });
    }
  },

  addFlip: async (data) => {
    const tempId = `temp_${Date.now()}`;
    set((s) => ({ flips: [{ ...data, _id: tempId }, ...s.flips] }));
    try {
      const { data: created } = await flipsApi.createFlip(data);
      set((s) => ({ flips: s.flips.map((f) => (f._id === tempId ? created : f)) }));
    } catch (err) {
      set((s) => ({
        flips: s.flips.filter((f) => f._id !== tempId),
        error: err.response?.data?.message ?? 'Failed to add flip',
      }));
    }
  },

  removeFlip: async (id) => {
    const previous = get().flips;
    set((s) => ({ flips: s.flips.filter((f) => f._id !== id) }));
    try {
      await flipsApi.deleteFlip(id);
    } catch (err) {
      set({ flips: previous, error: err.response?.data?.message ?? 'Failed to delete flip' });
    }
  },

  updateFlip: async (id, data) => {
    const previous = get().flips;
    set((s) => ({ flips: s.flips.map((f) => (f._id === id ? { ...f, ...data } : f)) }));
    try {
      const { data: updated } = await flipsApi.updateFlip(id, data);
      set((s) => ({ flips: s.flips.map((f) => (f._id === id ? updated : f)) }));
      return updated;
    } catch (err) {
      set({ flips: previous, error: err.response?.data?.message ?? 'Failed to update flip' });
      throw err;
    }
  },
}));

export default useFlipsStore;

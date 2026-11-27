import { createSlice } from '@reduxjs/toolkit';

const uiSlice = createSlice({
  name: 'ui',
  initialState: { toasts: [], sidebarOpen: false },
  reducers: {
    toast(state, action) {
      state.toasts.push({ id: Date.now() + Math.random(), type: action.payload.type || 'success', message: action.payload.message });
    },
    removeToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
    toggleSidebar(state) { state.sidebarOpen = !state.sidebarOpen; },
  },
});

export const { toast, removeToast, toggleSidebar } = uiSlice.actions;
export default uiSlice.reducer;

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/login', credentials);
    localStorage.setItem('token', data.data.token);
    localStorage.setItem('user', JSON.stringify(data.data.user));
    return data.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.message || (e.request ? 'Cannot reach the server. Make sure the backend is running.' : 'Login failed'));
  }
});

export const register = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('token', data.data.token);
    localStorage.setItem('user', JSON.stringify(data.data.user));
    return data.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.message || (e.request ? 'Cannot reach the server. Make sure the backend is running.' : 'Registration failed'));
  }
});

export const fetchMe = createAsyncThunk('auth/me', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/auth/me');
    localStorage.setItem('user', JSON.stringify(data.data));
    return data.data;
  } catch (e) {
    return rejectWithValue(e.response?.data?.message || 'Failed');
  }
});

const initialState = {
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  token: localStorage.getItem('token') || null,
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.user = null;
      state.token = null;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    },
    clearError(state) { state.error = null; },
  },
  extraReducers: (builder) => {
    [login, register].forEach((thunk) => {
      builder.addCase(thunk.pending, (s) => { s.loading = true; s.error = null; });
      builder.addCase(thunk.fulfilled, (s, a) => { s.loading = false; s.user = a.payload.user; s.token = a.payload.token; });
      builder.addCase(thunk.rejected, (s, a) => { s.loading = false; s.error = a.payload; });
    });
    builder.addCase(fetchMe.fulfilled, (s, a) => { s.user = a.payload; });
    builder.addCase(fetchMe.rejected, (s) => {
      s.user = null; s.token = null;
      localStorage.removeItem('token'); localStorage.removeItem('user');
    });
  },
});

export const { logout, clearError } = authSlice.actions;
export default authSlice.reducer;

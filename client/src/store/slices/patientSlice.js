import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { patientService } from '../../services/patientService';

export const fetchPatients = createAsyncThunk('patients/fetchAll', async (params, { rejectWithValue }) => {
  try { return (await patientService.list(params)).data; }
  catch (e) { return rejectWithValue(e.response?.data || { error: e.message }); }
});

export const fetchPatient = createAsyncThunk('patients/fetchOne', async (id, { rejectWithValue }) => {
  try { return (await patientService.getById(id)).data; }
  catch (e) { return rejectWithValue(e.response?.data || { error: e.message }); }
});

const patientSlice = createSlice({
  name: 'patients',
  initialState: { list: [], current: null, loading: false, error: null },
  reducers: {
    clearCurrent: (state) => { state.current = null; },
    clearError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPatients.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchPatients.fulfilled, (state, action) => { state.loading = false; state.list = action.payload; })
      .addCase(fetchPatients.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(fetchPatient.fulfilled, (state, action) => { state.current = action.payload; });
  },
});

export const { clearCurrent, clearError } = patientSlice.actions;
export default patientSlice.reducer;

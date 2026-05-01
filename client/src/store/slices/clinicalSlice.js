import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import clinicalService from '../../services/clinicalService';

// Async thunks
export const fetchClinicalSession = createAsyncThunk(
  'clinical/fetchSession',
  async (patientId, { rejectWithValue }) => {
    try {
      return await clinicalService.getClinicalSession(patientId);
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch clinical session');
    }
  }
);

export const checkProceedGate = createAsyncThunk(
  'clinical/checkProceedGate',
  async (patientId, { rejectWithValue }) => {
    try {
      return await clinicalService.checkProceedGate(patientId);
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to check proceed gate');
    }
  }
);

export const acknowledgeDoctorNote = createAsyncThunk(
  'clinical/ackDoctorNote',
  async ({ patientId, noteId, ackData }, { rejectWithValue }) => {
    try {
      await clinicalService.acknowledgeDoctorNote(patientId, noteId, ackData);
      return noteId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to acknowledge note');
    }
  }
);

export const acknowledgeClinicalNote = createAsyncThunk(
  'clinical/ackClinicalNote',
  async ({ attendanceId, noteId }, { rejectWithValue }) => {
    try {
      await clinicalService.acknowledgeClinicalNote(attendanceId, noteId);
      return noteId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to acknowledge note');
    }
  }
);

const clinicalSlice = createSlice({
  name: 'clinical',
  initialState: {
    // Session state
    sessionPayload: null, // { clinicalNotes, doctorVisitNotes, treatmentProgram }
    isLoading: false,
    error: null,
    
    // Modal orchestration
    isModalOpen: false,
    hasModalOpenedThisSession: false, // Prevents reopening
    
    // Blocking state
    canProceed: false,
    
    // Local ack state for quick UI updates before refetch
    acknowledgedDoctorNotes: [],
    acknowledgedClinicalNotes: []
  },
  reducers: {
    openModal: (state) => {
      if (!state.hasModalOpenedThisSession) {
        state.isModalOpen = true;
        state.hasModalOpenedThisSession = true;
      }
    },
    closeModal: (state) => {
      state.isModalOpen = false;
    },
    resetClinicalSession: (state) => {
      state.sessionPayload = null;
      state.isModalOpen = false;
      state.hasModalOpenedThisSession = false;
      state.canProceed = false;
      state.acknowledgedDoctorNotes = [];
      state.acknowledgedClinicalNotes = [];
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch Session
      .addCase(fetchClinicalSession.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchClinicalSession.fulfilled, (state, action) => {
        state.isLoading = false;
        state.sessionPayload = action.payload;
        
        // Auto-determine proceed gate based on unread doctor notes
        const unreadDoctorNotes = action.payload.doctorVisitNotes?.filter(note => !note.acknowledged) || [];
        state.canProceed = unreadDoctorNotes.length === 0;
      })
      .addCase(fetchClinicalSession.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      
      // Proceed Gate Check
      .addCase(checkProceedGate.fulfilled, (state, action) => {
        state.canProceed = action.payload.canProceed;
      })
      
      // Acknowledge Doctor Note
      .addCase(acknowledgeDoctorNote.fulfilled, (state, action) => {
        const noteId = action.payload;
        if (!state.acknowledgedDoctorNotes.includes(noteId)) {
          state.acknowledgedDoctorNotes.push(noteId);
        }
        
        // Update session payload locally
        if (state.sessionPayload?.doctorVisitNotes) {
          const note = state.sessionPayload.doctorVisitNotes.find(n => n._id === noteId);
          if (note) {
            note.acknowledged = true;
          }
        }
        
        // Re-evaluate proceed gate
        const unreadDoctorNotes = state.sessionPayload?.doctorVisitNotes?.filter(n => !n.acknowledged) || [];
        state.canProceed = unreadDoctorNotes.length === 0;
      })
      
      // Acknowledge Clinical Note
      .addCase(acknowledgeClinicalNote.fulfilled, (state, action) => {
        const noteId = action.payload;
        if (!state.acknowledgedClinicalNotes.includes(noteId)) {
          state.acknowledgedClinicalNotes.push(noteId);
        }
      });
  }
});

export const { openModal, closeModal, resetClinicalSession } = clinicalSlice.actions;

// Selectors
export const selectClinicalSession = (state) => state.clinical.sessionPayload;
export const selectIsClinicalModalOpen = (state) => state.clinical.isModalOpen;
export const selectCanProceed = (state) => state.clinical.canProceed;
export const selectAcknowledgedDoctorNotes = (state) => state.clinical.acknowledgedDoctorNotes;
export const selectAcknowledgedClinicalNotes = (state) => state.clinical.acknowledgedClinicalNotes;

export default clinicalSlice.reducer;

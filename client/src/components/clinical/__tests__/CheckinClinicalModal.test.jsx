import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import clinicalReducer from '../../../store/slices/clinicalSlice';
import CheckinClinicalModal from '../CheckinClinicalModal';
import clinicalService from '../../../services/clinicalService';
import '@testing-library/jest-dom';

// Mock dependencies
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: key => key, i18n: { language: 'en' } })
}));

jest.mock('../../../services/clinicalService', () => ({
  acknowledgeDoctorNote: jest.fn()
}));

const renderWithStore = (initialState) => {
  const store = configureStore({
    reducer: {
      clinical: clinicalReducer
    },
    preloadedState: {
      clinical: initialState
    }
  });

  return render(
    <Provider store={store}>
      <CheckinClinicalModal patientId="123" />
    </Provider>
  );
};

describe('CheckinClinicalModal', () => {
  const mockSessionData = {
    clinicalNotes: [
      { _id: 'cn1', body: 'Clinical Note 1', severity: 'warning' }
    ],
    doctorVisitNotes: [
      { _id: 'dn1', body: 'Doc Note 1', doctorType: 'General', acknowledged: false },
      { _id: 'dn2', body: 'Doc Note 2', doctorType: 'Specialist', acknowledged: true }
    ],
    treatmentProgram: [
      { modality: 'Ultrasound', durationMinutes: 15, isActive: true }
    ]
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders nothing when modal is not open', () => {
    const { container } = renderWithStore({
      isModalOpen: false,
      sessionPayload: mockSessionData,
      canProceed: false
    });
    expect(container).toBeEmptyDOMElement();
  });

  it('renders three sections when modal is open with data', () => {
    renderWithStore({
      isModalOpen: true,
      sessionPayload: mockSessionData,
      canProceed: false
    });

    expect(screen.getByText('clinical.doctorNotes')).toBeInTheDocument();
    expect(screen.getByText('clinical.notes')).toBeInTheDocument();
    expect(screen.getByText('clinical.treatment')).toBeInTheDocument();
  });

  it('disables proceed button when there are unacknowledged doctor notes', () => {
    renderWithStore({
      isModalOpen: true,
      sessionPayload: mockSessionData,
      canProceed: false
    });

    const proceedBtn = screen.getByText('clinical.proceedBtn');
    expect(proceedBtn).toBeDisabled();
    expect(screen.getByText('clinical.blockingMessage')).toBeInTheDocument();
  });

  it('calls acknowledge endpoint when acknowledge button is clicked', async () => {
    clinicalService.acknowledgeDoctorNote.mockResolvedValueOnce({});
    
    renderWithStore({
      isModalOpen: true,
      sessionPayload: mockSessionData,
      canProceed: false,
      acknowledgedDoctorNotes: []
    });

    const ackBtns = screen.getAllByText('clinical.acknowledgeBtn');
    fireEvent.click(ackBtns[0]);

    expect(clinicalService.acknowledgeDoctorNote).toHaveBeenCalledWith('123', 'dn1', {});
  });

  it('enables proceed button when canProceed is true', () => {
    renderWithStore({
      isModalOpen: true,
      sessionPayload: {
        ...mockSessionData,
        doctorVisitNotes: [
          { _id: 'dn1', body: 'Doc Note 1', doctorType: 'General', acknowledged: true }
        ]
      },
      canProceed: true
    });

    const proceedBtn = screen.getByText('clinical.proceedBtn');
    expect(proceedBtn).not.toBeDisabled();
    expect(screen.getByText('clinical.readyToProceed')).toBeInTheDocument();
  });
});

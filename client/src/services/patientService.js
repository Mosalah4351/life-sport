import api from './api';
export const patientService = {
  list: (params) => api.get('/patients', { params }),
  getById: (id) => api.get(`/patients/${id}`),
  create: (data) => api.post('/patients', data),
  createForce: (data) => api.post('/patients/force', data),
  update: (id, data) => api.patch(`/patients/${id}`, data),
  updateBalance: (id, amount, mode) => api.patch(`/patients/${id}/balance`, { amount, mode }),
  updateStatus: (id, status) => api.patch(`/patients/${id}/status`, { status }),
  checkPhone: (phone) => api.get('/patients/check-phone', { params: { phone } }),
};

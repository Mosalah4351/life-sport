import api from './api';
export const companyService = {
  list: () => api.get('/companies'),
  create: (data) => api.post('/companies', data),
  update: (id, data) => api.patch(`/companies/${id}`, data),
  createContract: (companyId, data) => api.post(`/companies/${companyId}/contracts`, data),
  listContracts: (companyId) => api.get(`/companies/${companyId}/contracts`),
  deactivateContract: (companyId, contractId) => api.patch(`/companies/${companyId}/contracts/${contractId}`, { active: false }),
};

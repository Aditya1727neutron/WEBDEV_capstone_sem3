import api from './axios';

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/users/profile', data),
};

export const publicApi = {
  getDepartments: () => api.get('/departments'),
  getDoctors: (params) => api.get('/doctors', { params }),
  getDoctorById: (id) => api.get(`/doctors/${id}`),
  getDoctorSlots: (id, date) => api.get(`/doctors/${id}/slots`, { params: { date } }),
};

export const patientApi = {
  bookAppointment: (data) => api.post('/appointments', data),
  getMyAppointments: (params) => api.get('/appointments/my', { params }),
  rescheduleAppointment: (id, data) => api.put(`/appointments/${id}/reschedule`, data),
  cancelAppointment: (id, data = {}) => api.patch(`/appointments/${id}/cancel`, data),
  createPaymentOrder: (appointmentId) => api.post('/payments/create-order', { appointmentId }),
  verifyPayment: (data) => api.post('/payments/verify', data),
  getMyQueuePosition: () => api.get('/queue/my-position'),
  getMyPrescriptions: (params) => api.get('/prescriptions/my', { params }),
  downloadPrescriptionPdf: (id) =>
    api.get(`/prescriptions/${id}/pdf`, { responseType: 'blob' }),
  uploadReport: (formData) =>
    api.post('/reports', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getMyReports: (params) => api.get('/reports/my', { params }),
};

export const doctorApi = {
  getProfile: () => api.get('/doctor/profile'),
  getAppointments: (params) => api.get('/doctor/appointments', { params }),
  updateAvailability: (data) => api.put('/doctor/availability', data),
  manageLeave: (data) => api.post('/doctor/leave', data),
  getLiveQueue: (doctorId = 'me', date) =>
    api.get(`/queue/doctor/${doctorId}`, { params: { date } }),
  callNextPatient: (completeCurrent = false) =>
    api.patch('/queue/call-next', { completeCurrent }),
  updateAppointmentStatus: (id, data) => api.patch(`/appointments/${id}/status`, data),
  createPrescription: (data) => api.post('/prescriptions', data),
  getPatientHistory: (patientId) => api.get(`/doctor/patients/${patientId}/history`),
  downloadPrescriptionPdf: (id) =>
    api.get(`/prescriptions/${id}/pdf`, { responseType: 'blob' }),
};

export const receptionApi = {
  registerWalkIn: (data) => api.post('/reception/walk-in', data),
  getQueue: (params) => api.get('/reception/queue', { params }),
  checkInAppointment: (id) => api.patch(`/appointments/${id}/check-in`),
  collectCashPayment: (appointmentId) => api.post('/payments/cash', { appointmentId }),
  cancelAppointment: (id, data = {}) => api.patch(`/appointments/${id}/cancel`, data),
};

export const adminApi = {
  getAnalytics: () => api.get('/admin/analytics'),
  createDoctor: (data) => api.post('/admin/doctors', data),
  createReceptionist: (data) => api.post('/admin/receptionists', data),
  getUsers: (params) => api.get('/admin/users', { params }),
  updateUserStatus: (id, isActive) => api.patch(`/admin/users/${id}/status`, { isActive }),
  createDepartment: (data) => api.post('/admin/departments', data),
  updateDepartment: (id, data) => api.put(`/admin/departments/${id}`, data),
  deleteDepartment: (id) => api.delete(`/admin/departments/${id}`),
  getAppointments: (params) => api.get('/admin/appointments', { params }),
};

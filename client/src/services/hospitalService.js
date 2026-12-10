import api from './api';

export const hospitalApi = {
  getDepartments: () => api.get('/departments').then((r) => r.data),
  createDepartment: (payload) => api.post('/departments', payload).then((r) => r.data),

  getDoctors: (params) => api.get('/doctors', { params }).then((r) => r.data),
  getDoctorSlots: (doctorId, date) =>
    api.get(`/doctors/${doctorId}/slots`, { params: { date } }).then((r) => r.data),
  createDoctor: (payload) => api.post('/doctors', payload).then((r) => r.data),
  updateMyAvailability: (payload) => api.patch('/doctors/me/availability', payload).then((r) => r.data),
  addDoctorBreak: (payload) => api.post('/doctors/me/breaks', payload).then((r) => r.data),
  toggleDoctorBreak: (breakId) => api.patch(`/doctors/me/breaks/${breakId}`).then((r) => r.data),
  reportDoctorDelay: (payload) => api.post('/doctors/me/delay', payload).then((r) => r.data),

  getAppointments: (params) => api.get('/appointments', { params }).then((r) => r.data),
  createAppointment: (payload) => api.post('/appointments', payload).then((r) => r.data),
  cancelAppointment: (id, cancelReason) =>
    api.patch(`/appointments/${id}/cancel`, { cancelReason }).then((r) => r.data),
  rescheduleAppointment: (id, payload) =>
    api.patch(`/appointments/${id}/reschedule`, payload).then((r) => r.data),
  checkInAppointment: (id, priority = 'Normal') =>
    api.patch(`/appointments/${id}/check-in`, { priority }).then((r) => r.data),
  updateAppointmentStatus: (id, status) =>
    api.patch(`/appointments/${id}/status`, { status }).then((r) => r.data),

  getAppointmentQr: (id) => api.get(`/appointments/${id}/qr`).then((r) => r.data),
  checkInViaQr: (qrPayload, priority = 'Normal') =>
    api.post('/appointments/qr-check-in', { qrPayload, priority }).then((r) => r.data),

  getMyRescheduleOffers: () => api.get('/appointments/reschedule-offers/my').then((r) => r.data),
  respondRescheduleOffer: (offerId, payload) =>
    api.post(`/appointments/reschedule-offers/${offerId}/respond`, payload).then((r) => r.data),
  detectSmartReschedule: (payload) =>
    api.post('/appointments/smart-reschedule/detect', payload).then((r) => r.data),

  joinWaitlist: (payload) => api.post('/waitlist', payload).then((r) => r.data),
  getMyWaitlist: () => api.get('/waitlist/my').then((r) => r.data),
  acceptWaitlistOffer: (id) => api.post(`/waitlist/${id}/accept`).then((r) => r.data),
  rejectWaitlistOffer: (id) => api.post(`/waitlist/${id}/reject`).then((r) => r.data),

  getWaitPrediction: (doctorId, date) =>
    api.get('/queue/predict', { params: { doctorId, date } }).then((r) => r.data),
  getMyQueue: () => api.get('/queue/my').then((r) => r.data),
  getDoctorQueue: (date) => api.get('/queue/doctor', { params: { date } }).then((r) => r.data),
  getAllQueues: (params) => api.get('/queue', { params }).then((r) => r.data),
  generateToken: (payload) => api.post('/queue/generate-token', payload).then((r) => r.data),
  updateQueueEntry: (id, payload) => api.patch(`/queue/${id}`, payload).then((r) => r.data),

  getPatients: (q) => api.get('/patients', { params: { q } }).then((r) => r.data),
  registerPatientByDesk: (payload) => api.post('/patients', payload).then((r) => r.data),
  updateMyPatientProfile: (payload) => api.patch('/patients/me', payload).then((r) => r.data),

  getNotifications: () => api.get('/notifications').then((r) => r.data),
  markNotificationRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllNotificationsRead: () => api.patch('/notifications/read-all').then((r) => r.data),

  getAdminAnalytics: () => api.get('/admin/analytics').then((r) => r.data),
  getUsers: (params) => api.get('/users', { params }).then((r) => r.data),
  createStaffUser: (payload) => api.post('/users', payload).then((r) => r.data),
  getSystemSettings: () => api.get('/admin/settings').then((r) => r.data),
  updateSystemSettings: (payload) => api.patch('/admin/settings', payload).then((r) => r.data),
  createMedicalRecord: (payload) => api.post('/medical-records', payload).then((r) => r.data),
};

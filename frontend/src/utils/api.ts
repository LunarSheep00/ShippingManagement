import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// 请求拦截器 - 添加 token
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => {
    return Promise.reject(error);
  }
);

// 响应拦截器 - 统一错误处理
api.interceptors.response.use(
  response => {
    return response;
  },
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('currentUser');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// ==================== 认证 API ====================
export const authAPI = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
  
  register: (userData: any) =>
    api.post('/auth/register', userData)
};

// ==================== 船舶 API ====================
export const shipsAPI = {
  getAll: (params?: any) => api.get('/ships', { params }),
  getById: (id: number) => api.get(`/ships/${id}`),
  create: (data: any) => api.post('/ships', data),
  update: (id: number, data: any) => api.put(`/ships/${id}`, data),
  delete: (id: number) => api.delete(`/ships/${id}`),
  
  // 维护记录
  getMaintenanceRecords: (shipId: number, params?: any) => 
    api.get(`/ships/${shipId}/maintenance`, { params }),
  addMaintenanceRecord: (shipId: number, data: any) =>
    api.post(`/ships/${shipId}/maintenance`, data),
  updateMaintenanceRecord: (maintenanceId: number, data: any) =>
    api.put(`/ships/maintenance/${maintenanceId}`, data),
  deleteMaintenanceRecord: (maintenanceId: number) =>
    api.delete(`/ships/maintenance/${maintenanceId}`),
  
  // 证书
  getCertificates: (shipId: number, params?: any) =>
    api.get(`/ships/${shipId}/certificates`, { params }),
  addCertificate: (shipId: number, data: any) =>
    api.post(`/ships/${shipId}/certificates`, data),
  updateCertificate: (certificateId: number, data: any) =>
    api.put(`/ships/certificates/${certificateId}`, data),
  deleteCertificate: (certificateId: number) =>
    api.delete(`/ships/certificates/${certificateId}`)
};

// ==================== 货物 API ====================
export const cargosAPI = {
  // 货物
  getAll: () => api.get('/cargos'),
  create: (data: any) => api.post('/cargos', data),
  update: (id: number, data: any) => api.put(`/cargos/${id}`, data),
  delete: (id: number) => api.delete(`/cargos/${id}`),
  
  // 运输订单
  getAllOrders: () => api.get('/cargos/orders'),
  getOrderDetail: (id: number) => api.get(`/cargos/orders/${id}`),
  createOrder: (data: any) => api.post('/cargos/orders', data),
  updateOrder: (id: number, data: any) => api.put(`/cargos/orders/${id}`, data),
  deleteOrder: (id: number) => api.delete(`/cargos/orders/${id}`)
};

// ==================== 船员 API ====================
export const crewsAPI = {
  // 船员
  getAll: () => api.get('/crews'),
  create: (data: any) => api.post('/crews', data),
  update: (id: number, data: any) => api.put(`/crews/${id}`, data),
  delete: (id: number) => api.delete(`/crews/${id}`),
  
  // 排班
  getAllSchedules: () => api.get('/crews/schedules'),
  createSchedule: (data: any) => api.post('/crews/schedules', data),
  updateSchedule: (id: number, data: any) => api.put(`/crews/schedules/${id}`, data),
  deleteSchedule: (id: number) => api.delete(`/crews/schedules/${id}`),
  
  // 考勤
  getAllAttendances: () => api.get('/crews/attendances'),
  createAttendance: (data: any) => api.post('/crews/attendances', data),
  updateAttendance: (id: number, data: any) => api.put(`/crews/attendances/${id}`, data),
  deleteAttendance: (id: number) => api.delete(`/crews/attendances/${id}`)
};

// ==================== 航线 API ====================
export const routesAPI = {
  // 港口
  getAllPorts: () => api.get('/routes/ports'),
  
  // 航线
  getAll: () => api.get('/routes'),
  create: (data: any) => api.post('/routes', data),
  update: (id: number, data: any) => api.put(`/routes/${id}`, data),
  delete: (id: number) => api.delete(`/routes/${id}`),
  
  // 航行计划
  getAllVoyages: () => api.get('/routes/voyages'),
  createVoyage: (data: any) => api.post('/routes/voyages', data),
  updateVoyage: (id: number, data: any) => api.put(`/routes/voyages/${id}`, data),
  deleteVoyage: (id: number) => api.delete(`/routes/voyages/${id}`),
  
  // 调度指令
  getAllDispatches: () => api.get('/routes/dispatches'),
  createDispatch: (data: any) => api.post('/routes/dispatches', data),
  updateDispatch: (id: number, data: any) => api.put(`/routes/dispatches/${id}`, data),
  deleteDispatch: (id: number) => api.delete(`/routes/dispatches/${id}`)
};

// ==================== 报表 API ====================
export const reportsAPI = {
  getStats: () => api.get('/reports/stats'),
  getShipStatus: () => api.get('/reports/ship-status'),
  getOrderStatus: () => api.get('/reports/order-status'),
  getExpiringCertificates: () => api.get('/reports/expiring-certificates'),
  getAvailableYears: () => api.get('/reports/available-years'),
  getOrderTrend: (year?: number) => api.get('/reports/order-trend', { params: { year } }),
  getPortVolume: () => api.get('/reports/port-volume'),
  getMonthlyOperation: (year?: number) => api.get('/reports/monthly-operation', { params: { year } }),
  getCrewPosition: () => api.get('/reports/crew-position')
};

// ==================== 字典管理 API ====================

// ==================== 轨迹可视化 API ====================
export const tracksAPI = {
  getOverview: () => api.get('/tracks/overview'),
  getShipDetail: (shipId: number, voyageId: number) =>
    api.get(`/tracks/ship/${shipId}/detail`, { params: { voyageId } }),
  filter: (params: any) => api.post('/tracks/filter', params),
};

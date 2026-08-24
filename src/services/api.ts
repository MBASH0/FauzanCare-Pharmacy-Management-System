import { ApiResponse } from '../types';

const API_BASE_URL = '/api';

class ApiService {
  private getToken(): string | null {
    return localStorage.getItem('medicare_token');
  }

  private async request<T = any>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || `HTTP error ${response.status}: ${response.statusText}`,
        };
      }

      return data;
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Network error or server unreachable',
      };
    }
  }

  // Auth
  public async login(credentials: { username: string; password: string }) {
    return this.request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  public async getMe() {
    return this.request('/auth/me');
  }

  public async getUsers() {
    return this.request('/auth/users');
  }

  public async createUser(userData: any) {
    return this.request('/auth/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  public async updateUser(id: string, updates: any) {
    return this.request(`/auth/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  // Medicines & Batches
  public async getMedicines(params?: { search?: string; categoryId?: string; status?: string; prescriptionRequired?: boolean }) {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.categoryId) query.append('categoryId', params.categoryId);
    if (params?.status) query.append('status', params.status);
    if (params?.prescriptionRequired !== undefined) query.append('prescriptionRequired', String(params.prescriptionRequired));

    const qs = query.toString();
    return this.request(`/medicines${qs ? `?${qs}` : ''}`);
  }

  public async getMedicineByBarcode(barcode: string) {
    return this.request(`/medicines/barcode/${encodeURIComponent(barcode)}`);
  }

  public async createMedicine(medData: any) {
    return this.request('/medicines', {
      method: 'POST',
      body: JSON.stringify(medData),
    });
  }

  public async updateMedicine(id: string, updates: any) {
    return this.request(`/medicines/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  public async getBatches(medicineId?: string) {
    const qs = medicineId ? `?medicineId=${medicineId}` : '';
    return this.request(`/batches${qs}`);
  }

  public async createBatch(batchData: any) {
    return this.request('/batches', {
      method: 'POST',
      body: JSON.stringify(batchData),
    });
  }

  // Inventory
  public async adjustStock(adjustData: any) {
    return this.request('/inventory/adjust', {
      method: 'POST',
      body: JSON.stringify(adjustData),
    });
  }

  public async getInventoryTransactions() {
    return this.request('/inventory/transactions');
  }

  // POS & Sales
  public async checkout(saleData: any) {
    return this.request('/pos/checkout', {
      method: 'POST',
      body: JSON.stringify(saleData),
    });
  }

  public async getSales() {
    return this.request('/pos/sales');
  }

  public async getSaleById(id: string) {
    return this.request(`/pos/sales/${id}`);
  }

  public async processReturn(returnData: any) {
    return this.request('/pos/returns', {
      method: 'POST',
      body: JSON.stringify(returnData),
    });
  }

  // Prescriptions
  public async getPrescriptions(status?: string) {
    const qs = status ? `?status=${status}` : '';
    return this.request(`/prescriptions${qs}`);
  }

  public async createPrescription(rxData: any) {
    return this.request('/prescriptions', {
      method: 'POST',
      body: JSON.stringify(rxData),
    });
  }

  public async updatePrescriptionStatus(id: string, status: string, notes?: string) {
    return this.request(`/prescriptions/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, notes }),
    });
  }

  // Customers & Suppliers
  public async getCustomers(search?: string) {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return this.request(`/customers${qs}`);
  }

  public async createCustomer(custData: any) {
    return this.request('/customers', {
      method: 'POST',
      body: JSON.stringify(custData),
    });
  }

  public async recordCustomerPayment(id: string, paymentData: any) {
    return this.request(`/customers/${id}/payments`, {
      method: 'POST',
      body: JSON.stringify(paymentData),
    });
  }

  public async getSuppliers() {
    return this.request('/suppliers');
  }

  public async createSupplier(supData: any) {
    return this.request('/suppliers', {
      method: 'POST',
      body: JSON.stringify(supData),
    });
  }

  public async recordSupplierPayment(id: string, paymentData: any) {
    return this.request(`/suppliers/${id}/payments`, {
      method: 'POST',
      body: JSON.stringify(paymentData),
    });
  }

  public async getPurchaseOrders(status?: string) {
    const qs = status ? `?status=${status}` : '';
    return this.request(`/suppliers/orders${qs}`);
  }

  public async createPurchaseOrder(poData: any) {
    return this.request('/suppliers/orders', {
      method: 'POST',
      body: JSON.stringify(poData),
    });
  }

  public async receivePurchaseOrder(id: string, receiveData: any) {
    return this.request(`/suppliers/orders/${id}/receive`, {
      method: 'POST',
      body: JSON.stringify(receiveData),
    });
  }

  // Finance & Expenses
  public async getDashboardMetrics(filter?: string) {
    const qs = filter ? `?filter=${filter}` : '';
    return this.request(`/finance/dashboard${qs}`);
  }

  public async getExpenses() {
    return this.request('/finance/expenses');
  }

  public async createExpense(expData: any) {
    return this.request('/finance/expenses', {
      method: 'POST',
      body: JSON.stringify(expData),
    });
  }

  // Reports
  public async getReportsSummary() {
    return this.request('/reports/summary');
  }

  // Notifications
  public async getNotifications() {
    return this.request('/notifications');
  }

  public async markNotificationRead(id: string) {
    return this.request(`/notifications/${id}/read`, {
      method: 'POST',
    });
  }

  // Audit Logs
  public async getAuditLogs() {
    return this.request('/audit');
  }

  // Settings
  public async getSettings() {
    return this.request('/settings');
  }

  public async updateSettings(settings: any) {
    return this.request('/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  public async exportDatabaseBackup() {
    return this.request('/settings/backup');
  }

  public async resetDemoData() {
    return this.request('/settings/reset-demo', {
      method: 'POST',
    });
  }

  // AI Insights
  public async getAiInsights(promptType: string) {
    return this.request('/ai/insights', {
      method: 'POST',
      body: JSON.stringify({ promptType }),
    });
  }
}

export const api = new ApiService();

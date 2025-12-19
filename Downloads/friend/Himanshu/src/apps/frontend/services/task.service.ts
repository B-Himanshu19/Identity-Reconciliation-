// Task API service
import APIService from 'frontend/services/api.service';
import { Task } from 'frontend/types/task';
import { AccessToken, ApiResponse } from 'frontend/types';

export default class TaskService extends APIService {
    getHeaders = (token: AccessToken) => ({ Authorization: `Bearer ${token.token}` });

    getTasks = async (token: AccessToken): Promise<ApiResponse<Task[]>> =>
        this.apiClient.get(`/accounts/${token.accountId}/tasks`, { headers: this.getHeaders(token) });

    createTask = async (token: AccessToken, title: string, description: string): Promise<ApiResponse<Task>> =>
        this.apiClient.post(`/accounts/${token.accountId}/tasks`, { title, description }, { headers: this.getHeaders(token) });

    updateTask = async (token: AccessToken, taskId: string, title: string, description: string): Promise<ApiResponse<Task>> =>
        this.apiClient.patch(`/accounts/${token.accountId}/tasks/${taskId}`, { title, description }, { headers: this.getHeaders(token) });

    deleteTask = async (token: AccessToken, taskId: string): Promise<ApiResponse<void>> =>
        this.apiClient.delete(`/accounts/${token.accountId}/tasks/${taskId}`, { headers: this.getHeaders(token) });
}

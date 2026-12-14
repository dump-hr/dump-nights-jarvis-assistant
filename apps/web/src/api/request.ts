import type { AxiosRequestConfig } from 'axios';
import { api } from './client';

export const post = <T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
) => api.post(url, body, config) as unknown as Promise<T>;

export const get = <T>(url: string, config?: AxiosRequestConfig) =>
  api.get(url, config) as unknown as Promise<T>;

export const patch = <T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
) => api.patch(url, body, config) as unknown as Promise<T>;

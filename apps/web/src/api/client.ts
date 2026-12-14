import axios, { AxiosError, type AxiosResponse } from 'axios';
import camelcaseKeys from 'camelcase-keys';

export const BASE_URL = '/api';

export const api = axios.create({
  baseURL: BASE_URL,
});

type ErrorResponse = AxiosError & {
  response: AxiosResponse<{
    statusCode: number;
    path: string;
    message: string;
  }>;
};

api.interceptors.response.use(
  (response) => {
    if (response.config.responseType === 'blob') {
      return response;
    }

    const unwrapped = response.data.data;
    return camelcaseKeys(unwrapped, { deep: true });
  },
  async (error: ErrorResponse) => {
    if (axios.isCancel(error)) return Promise.reject(error);

    const data = error.response?.data;
    const body = data instanceof Blob ? JSON.parse(await data.text()) : data;

    return Promise.reject(body?.message || error.message);
  },
);

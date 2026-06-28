import { AxiosInstance } from "axios";

export interface TokenCache {
  token: string;
  expiresAt: number;
}

export type TokenResponse = {
  access_token: string;
  expires_in: number;
};

export interface CoreApiRequest {
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  url: string;
  params?: any;
  data?: any;
  headers?: Record<string, string>;
}

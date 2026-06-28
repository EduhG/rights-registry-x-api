import axios, { AxiosInstance, AxiosHeaders } from "axios";
import { CoreApiRequest, TokenCache, TokenResponse } from "./core-api.types";

export class CoreApiService {
  private client: AxiosInstance;
  private tokenCache: TokenCache | null = null;

  constructor(
    private config: {
      coreApiUrl: string;
      authUrl: string;
      username: string;
      password: string;
    },
    private logger: any,
  ) {
    this.client = axios.create({
      baseURL: config.coreApiUrl,
    });

    this.client.interceptors.request.use(async (config) => {
      const token = await this.getSystemToken();

      config.headers = AxiosHeaders.from(config.headers ?? {});

      config.headers.set("Authorization", `Bearer ${token}`);
      config.headers.set("Accept", "application/json");

      return config;
    });
  }

  // -------------------------
  // TOKEN MANAGEMENT
  // -------------------------
  async warmUp(): Promise<void> {
    await this.getSystemToken();
  }

  private async getSystemToken(): Promise<string> {
    const now = Date.now();

    if (this.tokenCache && this.tokenCache.expiresAt > now + 30_000) {
      return this.tokenCache.token;
    }

    const response = await axios.post<TokenResponse>(
      `${this.config.authUrl}/api/v1.0/auth/access-token`,
      new URLSearchParams({
        grant_type: "",
        username: this.config.username,
        password: this.config.password,
        scope: "",
        client_id: "",
        client_secret: "",
      }),
      {
        headers: {
          accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
      },
    );

    const { access_token, expires_in = 3600 } = response.data;

    this.tokenCache = {
      token: access_token,
      expiresAt: now + expires_in * 1000,
    };

    this.logger.info(`Fetched system token (expires in ${expires_in}s)`);

    return access_token;
  }

  private async get<T>(url: string, params?: any): Promise<T> {
    const response = await this.client.get<T>(url, {
      params,
    });

    return response.data;
  }

  // -------------------------
  // CORE API METHODS
  // -------------------------
  async approveCopyright(id: string) {
    const response = await this.client.put(`/copyrights/${id}/approve`);
    return response.data;
  }

  async rejectCopyright(id: string, reason?: string) {
    const response = await this.client.put(`/copyrights/${id}/reject`, {
      reason,
    });
    return response.data;
  }

  async archiveCopyright(id: string) {
    const response = await this.client.delete(`/copyrights/${id}`);
    return response.data;
  }

  async getCopyright(id: string) {
    return this.get(`/copyrights/${id}`);
  }

  async getCopyrights(params: any) {
    return this.get(`/copyrights`, { params });
  }

  async request(req: CoreApiRequest) {
    return this.client.request({
      method: req.method,
      url: req.url,
      params: req.params,
      data: req.data,
      headers: req.headers,
    });
  }
}

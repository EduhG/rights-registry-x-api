// token-service.ts
import axios, { AxiosError } from "axios";

type TokenResponse = {
  access_token: string;
  expires_in: number;
};

type ErrorResponse = {
  message: string;
  status: number;
};

class TokenService {
  private token: string | null = null;
  private expiry: number | null = null;
  private refreshing: Promise<string> | null = null;

  private isExpired() {
    if (!this.token || !this.expiry) return true;

    // add buffer (e.g. 10s) to avoid edge expiry
    return Date.now() >= this.expiry - 10_000;
  }

  async getToken(): Promise<string> {
    if (!this.isExpired()) {
      return this.token!;
    }

    // prevent multiple refresh calls (important)
    if (!this.refreshing) {
      this.refreshing = this.fetchToken();
    }

    try {
      const token = await this.refreshing;
      return token;
    } finally {
      this.refreshing = null;
    }
  }

  private async fetchToken(): Promise<string> {
    try {
      const response = await axios.post<TokenResponse>(
        `${process.env.NRR_API_URL}/api/v1.0/auth/access-token`,
        new URLSearchParams({
          grant_type: "",
          username: process.env.NRR_API_USERNAME,
          password: process.env.NRR_API_PASSWORD,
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

      console.log({ access_token });

      this.token = access_token;
      this.expiry = Date.now() + expires_in * 1000;

      return access_token;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const axiosError = err as AxiosError<ErrorResponse>;

        const status = axiosError.response?.status;
        const data = axiosError.response?.data;

        console.error("Token fetch failed", {
          status,
          data,
          message: axiosError.message,
        });

        throw new Error(
          `Token request failed: ${status ?? "NO_STATUS"} - ${data?.message}`,
        );
      }

      if (err instanceof Error) {
        console.error("Token fetch failed", {
          message: err.message,
          stack: err.stack,
        });

        throw err; // preserve original error
      }

      console.error("Token fetch failed", err);

      throw new Error("Unknown error occurred while fetching token");
    }
  }

  // optional: force refresh (used on 401)
  async refreshToken(): Promise<string> {
    this.token = null;
    this.expiry = null;
    return this.getToken();
  }
}

export const tokenService = new TokenService();

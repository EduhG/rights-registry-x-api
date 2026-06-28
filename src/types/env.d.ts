declare namespace NodeJS {
  interface ProcessEnv {
    NRR_API_URL: string;
    NRR_API_USERNAME: string;
    NRR_API_PASSWORD: string;
    KEYCLOAK_REALM: string;
    KEYCLOAK_CLIENT_ID: string;
    KEYCLOAK_SERVER_URL: string;
    DATABASE_URL: string;
    MONGO_URL: string;
  }
}

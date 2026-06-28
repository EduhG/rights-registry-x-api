export const config = {
  KEYCLOAK_BASE_URL: process.env.KEYCLOAK_SERVER_URL,
  KEYCLOAK_REALM: process.env.KEYCLOAK_REALM,
  KEYCLOAK_CLIENT_ID: process.env.KEYCLOAK_CLIENT_ID,

  get issuer() {
    return `${this.KEYCLOAK_BASE_URL}/realms/${this.KEYCLOAK_REALM}`;
  },

  get jwksUri() {
    return `${this.issuer}/protocol/openid-connect/certs`;
  },

  get authUrl() {
    return `${this.issuer}/protocol/openid-connect/auth`;
  },

  get tokenUrl() {
    return `${this.issuer}/protocol/openid-connect/token`;
  },
};

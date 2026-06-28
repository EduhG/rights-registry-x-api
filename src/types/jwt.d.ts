import "@fastify/jwt";

export interface JwtUser {
  sub: string;
  preferred_username: string;
  email: string;
  exp: number;
  iat: number;
  iss: string;
  aud: string;
  realm_access?: {
    roles: string[];
  };

  realm_access?: {
    roles: string[];
  };

  resource_access?: {
    [client: string]: { roles: string[] };
  };

  permissions?: string[];
}

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: JwtUser;
    user: JwtUser;
  }
}

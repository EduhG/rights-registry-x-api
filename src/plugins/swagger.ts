import fs from "fs";
import path from "path";
import fp from "fastify-plugin";
import swagger from "@fastify/swagger";
import swaggerUI from "@fastify/swagger-ui";
import { config } from "@/config/env";

const logoPath = path.join(__dirname, "../../public/kecobo-logo.png");
const base64Logo = fs.readFileSync(logoPath, "base64");

export default fp(async function (fastify) {
  await fastify.register(swagger, {
    openapi: {
      info: {
        title: "NRR Backoffice API",
        version: "1.0.0",
      },
      components: {
        securitySchemes: {
          oauth2: {
            type: "oauth2",
            flows: {
              authorizationCode: {
                authorizationUrl: config.authUrl,
                tokenUrl: config.tokenUrl,
                scopes: {
                  openid: "OpenID",
                  profile: "Profile",
                  email: "Email",
                },
              },
            },
          },
        },
      },
    },
  });

  await fastify.register(swaggerUI, {
    routePrefix: "/docs",
    uiConfig: {
      //   oauth2RedirectUrl: "http://localhost:3000/docs",
      oauth2RedirectUrl: "http://127.0.0.1:3000/docs",
    },
    initOAuth: {
      clientId: config.KEYCLOAK_CLIENT_ID,
      usePkceWithAuthorizationCodeGrant: true,
    },
    logo: {
      type: "image/png",
      content: Buffer.from(base64Logo, "base64"),
      href: "/docs", // Optional
      target: "_blank",
    },
  });
});

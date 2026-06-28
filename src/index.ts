// import fastify from "fastify";
// import swagger from "@fastify/swagger";
// import swaggerUI from "@fastify/swagger-ui";
// import keycloak, { KeycloakOptions } from "fastify-keycloak-adapter";
// import connectDB from "@/plugins/mongoose";

// const server = fastify();

// const opts: KeycloakOptions = {
//   appOrigin: process.env.APP_ORIGIN as string, // Example: 'http://localhost:8888'
//   keycloakSubdomain: process.env.KEYCLOAK_SERVER_URL as string, // Example: 'http://localhost:8080/realms/my-realm'
//   clientId: process.env.KEYCLOAK_CLIENT_ID as string, // Example: 'client01'
//   clientSecret: process.env.KEYCLOAK_CLIENT_SECRET as string, // Client secret from Keycloak
//   // bypassFn: (req) => handleRouteSecurity(req), // Optional: Define logic to bypass routes
//   unauthorizedHandler: (request, reply) => {
//     reply.status(401).send({
//       statusCode: 401,
//       error: "Unauthorized",
//       message: "Access denied. You are not authorized to perform this action.",
//     });
//   },
// };

// // Register Keycloak plugin
// server.register(keycloak, opts);

// // server.register(connectDB, {
// //   uri: "mongodb://localhost:27017/fastify-ts-db",
// // });

// server.register(swagger, {
//   openapi: {
//     info: { title: "Fastify Keycloak API", version: "1.0.0" },
//     components: {
//       securitySchemes: {
//         keycloak: {
//           type: "oauth2",
//           description: "Keycloak OAuth2",
//           flows: {
//             implicit: {
//               // or 'authorizationCode'
//               authorizationUrl:
//                 "https://keycloak.example.com/auth/realms/myrealm/protocol/openid-connect/auth",
//               scopes: {
//                 openid: "OpenID Connect",
//                 profile: "Profile",
//               },
//             },
//           },
//         },
//       },
//     },
//   },
// });

// // 2. Register Swagger UI
// server.register(swaggerUI, { routePrefix: "/docs" });

// server.get("/ping", async (request, reply) => {
//   return "pong\n";
// });

// // Protected Route (requires authentication)
// server.get('/protected', { preValidation: server.keycloak.protect() }, async (request, reply) => {
//     // Access user information from the session
//     const user = request.session.user;
//     return {
//         message: 'Access granted to protected route!',
//         user: user
//     };
// });

// // // Protected Route
// // server.get(
// //   "/protected",
// //   { preValidation: server.keycloak.protect() },
// //   async (request, reply) => {
// //     return {
// //       message: "Access granted to protected route!",
// //       user: request.keycloak,
// //     };
// //   },
// // );

// // server.listen({ port: 8080 }, (err, address) => {
// //   if (err) {
// //     console.error(err);
// //     process.exit(1);
// //   }
// //   console.log(`Server listening at ${address}`);
// // });

// const start = async () => {
//   try {
//     const port = process.env.PORT || 3000;
//     const address = await server.listen({
//       port: Number(port),
//       // host: "0.0.0.0",
//     });
//     console.log(`Server listening at ${address}`);
//   } catch (err) {
//     server.log.error(err);
//     process.exit(1);
//   }
// };

// start();

// import fp from "fastify-plugin";
// import { WorkflowRunner } from "./workflow.runner";

// export default fp(async (fastify) => {
//   const runner = new WorkflowRunner(fastify);

//   fastify.decorate("workflow", {
//     runAction: runner.run.bind(runner),
//   });
// });

import fp from "fastify-plugin";
import { WorkflowService } from "./workflow.service";

export default fp(async (fastify) => {
  const service = new WorkflowService(fastify);

  fastify.decorate("workflow", service);
});

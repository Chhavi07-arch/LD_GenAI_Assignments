import supertest from "supertest";
import { writeFile } from "node:fs/promises";

// Record actual local HTTP exchanges made by the automated tests.
// All test inputs are synthetic; provider responses are explicitly scripted.
export function createHttpRecorder() {
  const exchanges = [];
  return {
    request(app) {
      const client = supertest(app);
      for (const method of ["get", "post", "patch", "delete"]) {
        const original = client[method].bind(client);
        client[method] = (path) => {
          const req = original(path);
          let body = null;
          const send = req.send.bind(req);
          req.send = (data) => {
            body = data;
            return send(data);
          };
          req.on("response", (res) =>
            exchanges.push({
              method: method.toUpperCase(),
              path,
              request: body,
              status: res.status,
              response: res.body ?? null,
            }),
          );
          return req;
        };
      }
      return client;
    },
    save: (file) =>
      writeFile(
        file,
        JSON.stringify(
          {
            mode: "Actual local HTTP exchanges; synthetic data; scripted AI provider, NOT live Gemini",
            exchanges,
          },
          null,
          2,
        ) + "\n",
      ),
  };
}

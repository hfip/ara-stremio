import http from "node:http";
import { handleNodeRequest } from "./handler.js";

const port = Number(process.env.PORT) || 7000;

const server = http.createServer((req, res) => {
  handleNodeRequest(req, res).catch((error) => {
    console.error(error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Content-Type", "application/json; charset=utf-8");
    }
    res.end(JSON.stringify({ error: "Internal server error" }));
  });
});

server.listen(port, () => {
  console.log(`Ara Stremio listening on http://127.0.0.1:${port}/manifest.json`);
});

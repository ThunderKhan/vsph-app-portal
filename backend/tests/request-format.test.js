import assert from "node:assert/strict";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { serverConfig } from "../src/config.js";
import { createApp } from "../src/server.js";

test("unsupported JSON charset or content coding is a client-format error", async t => {
  const config=serverConfig({PORTAL_MODE:"local",PORTAL_SECRET_KEY:randomBytes(48).toString("hex")});
  const server=createApp({},config).listen(0,"127.0.0.1");
  await once(server,"listening");
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const host=`127.0.0.1:${server.address().port}`,base=`http://${host}/portal-api`;
  config.hosts.add(host);
  const session=await fetch(base+"/session"),{csrf_token}=await session.json();
  const cookie=session.headers.getSetCookie().map(header=>header.split(";")[0]).join("; ");
  for (const format of [{"Content-Type":"application/json; charset=us-ascii"},{"Content-Type":"application/json","Content-Encoding":"compress"}]) {
    const response=await fetch(base+"/apps/crm/launch",{method:"POST",headers:{...format,Origin:"http://localhost:5173",Cookie:cookie,"X-CSRFToken":csrf_token},body:"{}"});
    assert.equal(response.status,415);
    assert.deepEqual(await response.json(),{code:"invalid_request"});
  }
});

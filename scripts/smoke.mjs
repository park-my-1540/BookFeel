import { load } from "cheerio";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const port = process.env.SMOKE_PORT ?? "4182";
const existingUrl = process.env.SMOKE_BASE_URL;
const baseUrl = existingUrl ?? `http://127.0.0.1:${port}`;
let server;
let startupError;

try {
  if (!existingUrl) {
    // Use inert credentials and a loopback upstream for deterministic CI.
    server = spawn(
      process.execPath,
      ["node_modules/@react-router/serve/bin.js", "./build/server/index.js"],
      {
        env: {
          ...process.env,
          NODE_ENV: "production",
          HOST: "127.0.0.1",
          PORT: port,
          NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:1",
          NEXT_PUBLIC_SUPABASE_ANON_KEY: "smoke-placeholder",
          NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY: "smoke-placeholder",
        },
        stdio: ["ignore", "pipe", "pipe"],
      }
    );
    server.once("error", (error) => {
      startupError = error;
    });
    const ready = new Promise((resolve, reject) => {
      server.stdout.on("data", (chunk) => {
        if (String(chunk).includes("[react-router-serve]")) resolve();
      });
      server.once("error", reject);
      server.once("exit", (code) =>
        reject(new Error(`Smoke server exited early (${code})`))
      );
    });
    const startupTimeout = new AbortController();
    try {
      await Promise.race([
        ready,
        delay(8000, null, { signal: startupTimeout.signal }).then(() => {
          throw new Error("Smoke server did not start");
        }),
      ]);
    } finally {
      startupTimeout.abort();
    }
  }

  const checks = [
    ["/books", "도서 검색", "검색어를 입력해 주세요."],
    [
      "/library",
      "대출 가능한 도서관 찾기",
      "먼저 대출하려는 책을 검색해 주세요.",
    ],
    ["/auth/login", null, null],
  ];
  if (process.env.SMOKE_LIVE === "1") {
    assert.ok(existingUrl, "SMOKE_LIVE requires SMOKE_BASE_URL");
    checks.push(
      ["/", null, "기분에 맞는 책"],
      [
        "/library?book=k302932076&region=11",
        "대출 가능한 도서관 찾기",
        "비 그친 오후의 헌책방",
      ]
    );
  }

  for (const [path, heading, copy] of checks) {
    if (startupError) throw startupError;
    const response = await fetch(baseUrl + path, {
      signal: AbortSignal.timeout(20_000),
    });
    assert.equal(response.status, 200, path);
    const page = load(await response.text());
    page("script, style").remove();
    if (heading)
      assert.equal(page("main h1").first().text().trim(), heading, path);
    if (copy) assert.ok(page("body").text().includes(copy), path);
    if (path === "/auth/login")
      assert.equal(page('form input[type="password"]').length, 1);
    if (path.startsWith("/library?")) {
      assert.ok(
        page("main section ul li").length > 0,
        "Live library returned no result cards"
      );
      assert.doesNotMatch(
        page("main").text(),
        /도서관 조회 서비스에 연결하지 못했어요/
      );
    }
    console.log(`PASS ${path}`);
  }
} finally {
  if (server?.pid && server.exitCode === null && server.signalCode === null)
    server.kill();
}

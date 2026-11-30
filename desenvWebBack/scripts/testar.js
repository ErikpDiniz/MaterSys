const { execFileSync } = require("node:child_process");
const { randomUUID, randomBytes } = require("node:crypto");
const { Client } = require("pg");
const config = require("../src/configs/database").development;

async function testar() {
  const nome = "matersys_teste_" + randomUUID().replaceAll("-", "");
  const admin = new Client({
    database: "postgres", host: config.host, port: config.port,
    user: config.username, password: config.password, ssl: config.dialectOptions.ssl,
  });
  const env = {
    ...process.env, NODE_ENV: "test", DB_NAME: nome, DB_NAME_TEST: nome,
    JWT_SECRET: randomBytes(32).toString("hex"),
    ADMIN_SEED_EMAIL: "admin@teste.com", ADMIN_SEED_PASSWORD: "123456",
  };
  const executar = args => execFileSync(process.execPath, args, { env, stdio: "inherit" });
  await admin.connect();
  try {
    await admin.query('CREATE DATABASE "' + nome + '"');
    try {
      for (const comando of ["db:migrate", "db:seed:all"]) {
        executar([require.resolve("sequelize-cli/lib/sequelize"), comando, "--env", "test"]);
      }
      executar(["--test", "test/*.test.js"]);
    } finally {
      await admin.query('DROP DATABASE "' + nome + '"');
    }
  } finally {
    await admin.end();
  }
}

testar().catch(error => { console.error(error.message); process.exitCode = 1; });

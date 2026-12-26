/**
 * Makes sure there is an admin, using ADMIN_USERNAME / ADMIN_PASSWORD.
 * There is no default password. Safe to run on every start: an existing
 * admin is left alone, unless it still has the old public default password.
 */
import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const MIN_LENGTH = 12;
const USERNAME = process.env.ADMIN_USERNAME?.trim() || "admin";
const PASSWORD = process.env.ADMIN_PASSWORD || "";

// Earlier versions created every admin with this hash, and it is public on GitHub
const OLD_DEFAULT_HASH =
  "$2b$12$bK2iy6tifeJFTqIVGSYQt.0tX71om.UmOrinFX5fRyJwyv/Qe7S4y";

async function newHash(reason) {
  if (PASSWORD.length < MIN_LENGTH) {
    throw new Error(`${reason} Set ADMIN_PASSWORD (at least ${MIN_LENGTH} characters) and start again.`);
  }
  return bcrypt.hash(PASSWORD, Number(process.env.BCRYPT_ROUNDS || 12));
}

async function main() {
  const exposed = await prisma.user.findMany({
    where: { passwordHash: OLD_DEFAULT_HASH },
    select: { id: true, username: true },
  });

  if (exposed.length) {
    const names = exposed.map((u) => u.username).join(", ");
    const passwordHash = await newHash(`"${names}" still has the old default password.`);
    await prisma.user.updateMany({
      where: { id: { in: exposed.map((u) => u.id) } },
      data: { passwordHash },
    });
    console.log(`✔ Replaced the old default password for: ${names}`);
  }

  if (await prisma.user.findFirst({ where: { role: "admin" }, select: { id: true } })) {
    console.log("✔ Admin account exists");
    return;
  }

  // Never promote a player who happened to register this name
  if (await prisma.user.findUnique({ where: { username: USERNAME }, select: { id: true } })) {
    throw new Error(`"${USERNAME}" is already taken by a player. Set a different ADMIN_USERNAME.`);
  }

  const passwordHash = await newHash("There is no admin yet.");
  await prisma.user.create({ data: { username: USERNAME, passwordHash, role: "admin" } });
  console.log(`✔ Admin created: ${USERNAME}`);
}

main()
  .catch((e) => {
    console.error("❌ Admin setup failed:", e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

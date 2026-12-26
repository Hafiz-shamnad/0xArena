// Waits until the database in DIRECT_URL / DATABASE_URL accepts connections
import "dotenv/config";
import net from "net";

const { hostname, port } = new URL(process.env.DIRECT_URL || process.env.DATABASE_URL);

const canConnect = () =>
  new Promise((resolve) => {
    const socket = net.connect({ host: hostname, port: Number(port || 5432), timeout: 2000 });
    const done = (ok) => { socket.destroy(); resolve(ok); };
    socket.once("connect", () => done(true));
    socket.once("error", () => done(false));
    socket.once("timeout", () => done(false));
  });

for (let i = 0; i < 60; i++) {
  if (await canConnect()) process.exit(0);
  await new Promise((r) => setTimeout(r, 1000));
}
console.error(`❌ No database at ${hostname}:${port || 5432} after 60 tries`);
process.exit(1);

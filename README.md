# 0xArena

An open-source platform for running Capture The Flag (CTF) competitions: challenges, teams, a leaderboard and an admin panel, for clubs, classrooms and hackathons.

![0xArena logo](./0xarena-logo.png)

## Features

**For players**

- Register, sign in, and create a team or join one with a code
- Browse challenges by category and difficulty, download their files, and submit flags
- Team leaderboard, team statistics and a personal profile
- Announcements that arrive live
- Works on phones

**For organisers**

- Create, edit, release, hide and delete challenges, one at a time or in bulk
- Event timer with a start, an end and an optional score freeze
- Ban teams for a while or for good, and give point penalties
- Score timeline of the top teams
- Post announcements to everyone

**Fair play**

- Flags are stored as salted hashes and checked only on the server
- After 5 wrong flags on one challenge within a minute, the team waits 60 seconds
- Before an event starts, players can't see any challenges, not even their names
- During a freeze, new scores are hidden everywhere, except from admins and the team itself

## Quick start with Docker

You need Git and Docker with Compose.

```bash
git clone https://github.com/Hafiz-shamnad/Project-X-Web.git
cd Project-X-Web/Project-X-Web-ctf
cp .env.example .env
```

Fill in `.env`:

| Setting | What it is |
| --- | --- |
| `POSTGRES_PASSWORD` | Database password, letters and numbers only |
| `JWT_SECRET` | Signs logins |
| `FLAG_SALT` | Mixed into flag hashes. Never change it once challenges exist, or their flags stop working |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | The first admin. The password needs at least 12 characters, and there is no default |
| `FRONTEND_URL` | Address players open in the browser |
| `NEXT_PUBLIC_API_URL` | Address of the API, ending in `/api`. Changing it needs a rebuild |

Make the password and secrets with `openssl rand -hex 32`. Then start it:

```bash
docker compose up -d --build
```

- Site: <http://localhost:3000>
- API check: <http://localhost:4000/api/health>

Sign in as the admin to open the admin panel. Stop everything with `docker compose down`; your data stays.

## Running an event

1. In **Admin → Create challenge**, add your challenges.
2. In **Admin → Event timer**, set the start, the end and, if you like, a freeze time.
3. In **Admin → Manage challenges**, release the challenges. They stay secret until the start.

At the start, challenges appear without a refresh. At the end, flags close and the final scores show. With no event set, the arena is always open.

Good to know:

- Solves made before the event count on the leaderboard, so clear test solves first.
- The server accepts 200 requests a minute from one network address. Many players behind one Wi-Fi share that limit; it is set in `backend/server.js`.

## Putting it online

- Serve the site and the API from **one hostname over HTTPS**. A reverse proxy sends `/api`, `/ws` and `/uploads` to port 4000 and everything else to port 3000. Block ports 3000 and 4000 from the internet.
- Set `FRONTEND_URL=https://ctf.example.com` and `NEXT_PUBLIC_API_URL=https://ctf.example.com/api`, then rebuild.
- **Upgrading from an older version:** an admin still using the old default password gets `ADMIN_PASSWORD` on the next start. An existing database volume keeps its old password, so change that inside Postgres first.

### Challenge environments

A challenge can name a Docker image, and each player then starts their own copy for 45 minutes. This is **off by default**: the backend needs access to `/var/run/docker.sock`, which gives it full control of the host. Turn it on only on a machine set aside for this. Two sample images are in `backend/challenges/`.

## Development

From the repository root, this starts the site, the API and a database, and reloads as you edit:

```bash
docker compose -f compose.dev.yml up
```

- Site: <http://localhost:3000>
- API: <http://localhost:8000/api>
- Admin login: see `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `compose.dev.yml`. They are for local use only.

### Without Docker

You need Node.js 20.9 or newer and PostgreSQL.

**Backend:** create `Project-X-Web-ctf/backend/.env`:

```bash
DATABASE_URL="postgresql://user:password@localhost:5432/projectx"
DIRECT_URL="postgresql://user:password@localhost:5432/projectx"
JWT_SECRET="a-long-random-string"
JWT_EXPIRES_IN="7d"
FLAG_SALT="another-long-random-string"
ADMIN_PASSWORD="at-least-12-characters"
FRONTEND_URL="http://localhost:3000"
```

Then, in `Project-X-Web-ctf/backend`:

```bash
npm ci
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run dev
```

**Frontend:** create `Project-X-Web-ctf/frontend/.env.local`:

```bash
NEXT_PUBLIC_API_URL="http://localhost:4000/api"
```

Then, in `Project-X-Web-ctf/frontend`:

```bash
npm ci
npm run dev
```

## Built with

| Part | Technology |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Backend | Node.js, Express 5, WebSockets |
| Database | PostgreSQL 16 with Prisma 6 |
| Sign-in | JWT in an HTTP-only cookie, bcrypt password hashes |

## Project structure

```
Project-X-Web/
├── compose.dev.yml            Development stack
└── Project-X-Web-ctf/
    ├── docker-compose.yml     Production stack
    ├── .env.example           Settings to copy to .env
    ├── backend/
    │   ├── server.js          Starts the API
    │   ├── prisma/            Database schema, migrations and first admin
    │   ├── challenges/        Sample challenge images
    │   └── src/               Routes, controllers, services, WebSocket
    └── frontend/
        ├── proxy.ts           Keeps non-admins out of /admin
        └── app/               Pages, components and hooks
```

## API

All paths start with `/api`. Sign-in sets a cookie that the other calls need, except those marked public.

| Method | Path | What it does |
| --- | --- | --- |
| `POST` | `/auth/register` | Create an account (public) |
| `POST` | `/auth/login` | Sign in (public) |
| `POST` | `/auth/logout` | Sign out (public) |
| `GET` | `/auth/me` | The signed-in player |
| `GET` | `/event` | Event times and status (public) |
| `GET` | `/challenges` | Released challenges (public) |
| `GET` | `/challenges/:id` | One challenge |
| `POST` | `/flag/submit` | Submit `{ challengeId, flag }` |
| `GET` | `/leaderboard` | Player ranking (public) |
| `GET` | `/leaderboard/teams` | Team ranking (public) |
| `GET` | `/team/me` | Your team |
| `POST` | `/team/create` | Create a team with `{ name }` |
| `POST` | `/team/join` | Join a team with `{ joinCode }` |
| `GET`, `PUT` | `/profile/me` | Read or change your profile |
| `GET` | `/announcement` | Announcements |

These need an admin account:

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/admin/challenges` | All challenges, hidden ones too |
| `POST` | `/admin/challenge` | Create a challenge |
| `PUT`, `DELETE` | `/admin/challenge/:id` | Edit or delete a challenge |
| `PATCH` | `/admin/challenge/:id/toggle` | Release or hide a challenge |
| `PUT`, `DELETE` | `/admin/event` | Set or remove the event |
| `POST` | `/announcement` | Post an announcement with `{ title, message }` |
| `GET` | `/admin/teams` | All teams |
| `POST` | `/admin/team/:id/ban`, `/unban`, `/penalty` | Act on a team |

## Ideas for later

- First-solver badge and hints
- Team size limit, leaving a team and removing members
- Submission log for admins
- Password change and reset

## License

GNU General Public License v3. See [LICENSE](./LICENSE).

## Contact

Hafiz Shamnad, [linkedin.com/in/hafiz-shamnad](https://linkedin.com/in/hafiz-shamnad)

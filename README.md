# RoomReady

Housekeeping at Harbour View, from a guest's checkout to a room ready for the next guest: 60 rooms on four floors and
nine housekeepers. A room is checked out, assigned, cleaned, inspected by somebody else, and ready - with the minutes
of margin before the next arrival stamped as it happens.

## Running it

All you need is Docker. From this folder:

    docker compose build
    docker compose up -d

The board then answers on port 8080, from this machine and from the front desk's: for example
`http://<back-office PC's IP>:8080/properties/harbour-view/rooms`. `http://localhost:8080/healthz` says
`{"status":"ok"}` once the database is reachable, and the API docs are at `http://localhost:8080/docs`.

- **The data** lives on the `mongo-data` volume, so `docker compose down` and `docker compose up -d` keep the whole
  board. (`docker compose down -v` would delete it.)
- **After a power cut or a reboot** both containers start again by themselves (`restart: unless-stopped`), as long as
  Docker itself starts with the machine: in Docker Desktop, turn on "Start Docker Desktop when you sign in".
- **Logs** go to stdout, one line per request and per event, never a guest: `docker compose logs app`.

## Settings

Every setting is in `.env.example`. To change one, copy the file to `.env` (it stays out of git and out of the
image), change the line, and run `docker compose up -d` again. (`docker compose restart` would keep the old values.)

| Setting | Default | Meaning |
|---|---|---|
| `INSPECTION_REQUIRED_FOR` | `Standard,Deluxe,Suite` | The room types that wait for an inspection; the others are ready when the clean finishes |
| `STALL_AFTER_MINUTES` | 60 | Minutes after which a clean in progress counts as stalled |
| `MONGODB_URI` | the `mongo` service | Where the data lives |
| `SEED_DIR` | `/app/seed` | The folder with `rooms.csv` and `housekeepers.csv` |
| `HOST`, `PORT` | `0.0.0.0`, `8080` | Where the app listens inside its container |

For example, standard rooms without inspection: put `INSPECTION_REQUIRED_FOR=Deluxe,Suite` in `.env`, run
`docker compose up -d`, and `curl http://localhost:8080/settings` shows `"inspectionRequiredFor":["Deluxe","Suite"]`.
No image is rebuilt.

## One room, from checkout to ready

The guest in 214 leaves; the next guest is due at one (use the current time for `at` and a later time for `arrivalAt`):

    curl -X POST http://localhost:8080/checkouts -H "content-type: application/json" -d '{"room":"214","at":"2026-09-28T10:40:00Z","arrivalAt":"2026-09-28T13:00:00Z"}'

    {"stayId":"ST0029","room":"214","checkedOutAt":"2026-09-28T10:40:00Z","state":"dirty"}

Sunita (HK03) is given the room:

    curl -X POST http://localhost:8080/assignments -H "content-type: application/json" -d '{"room":"214","housekeeper":"HK03"}'

    {"assignmentId":"AS001","room":"214","assignedTo":"Sunita","assignedAt":"2026-09-28T10:52:00Z"}

She starts cleaning, and finishes; the minutes of the clean are stored:

    curl -X POST http://localhost:8080/assignments/AS001/start
    curl -X POST http://localhost:8080/assignments/AS001/finish

    {"assignmentId":"AS001","finishedAt":"2026-09-28T11:31:00Z","cleanMinutes":36}

Grace (HK01) inspects it and passes it; the room is ready, with the margin before the arrival:

    curl -X POST http://localhost:8080/inspections -H "content-type: application/json" -d '{"room":"214","inspector":"HK01","result":"pass"}'

    {"inspectionId":"IN001","room":"214","cleanedBy":"Sunita","inspectedBy":"Grace","result":"pass","state":"ready","readyAt":"2026-09-28T12:20:00Z","arrivalAt":"2026-09-28T13:00:00Z","marginMinutes":40}

`curl http://localhost:8080/properties/harbour-view/rooms/214/history` now shows the whole day: checked_out, assigned,
started, finished, inspected.

<!-- learntube:start -->
---

[![tests](https://github.com/AkashRaja123/roomready-mern/actions/workflows/tests.yml/badge.svg)](https://github.com/AkashRaja123/roomready-mern/actions/workflows/tests.yml)

### Progress

- [x] Ticket 1 · The hotel, as something you can look at
- [x] Ticket 2 · A checkout makes a room dirty
- [x] Ticket 3 · Assign it, and start the clock
- [x] Ticket 4 · Three ways to say no
- [x] Ticket 5 · The room reaches ready
- [x] Ticket 6 · A clipboard nobody can re-tick
- [x] Ticket 7 · One file becomes an app
- [x] Ticket 8 · The rule table, and then the rule changes
- [x] Ticket 9 · It runs on the machine in the back office
- [x] Ticket 10 · It survives being switched off

Built by AKASH R on [LearnTube Guided Projects](https://guidedprojects.learntube.ai).
<!-- learntube:end -->

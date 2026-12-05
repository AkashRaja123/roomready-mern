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
- [ ] Ticket 10 · It survives being switched off

Built by AKASH R on [LearnTube Guided Projects](https://guidedprojects.learntube.ai).
<!-- learntube:end -->

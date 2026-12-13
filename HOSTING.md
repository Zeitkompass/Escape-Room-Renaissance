# Replit-unabhängiger Betrieb

Die Lern-App braucht keinen API-Server und keine Datenbank. Die Replit-Dateien
bleiben für einen Rückweg unverändert erhalten.

## Lokal / CI

Node 24 und pnpm (Lockfile-Version 9) verwenden. Im Repository-Stamm:

```sh
pnpm --filter @workspace/renaissance-escape-room... install --frozen-lockfile
pnpm --filter @workspace/renaissance-escape-room test
pnpm --filter @workspace/renaissance-escape-room typecheck
pnpm --filter @workspace/renaissance-escape-room build
```

Der Build funktioniert ohne PORT, BASE_PATH und REPL_ID; bei Bedarf lassen sich
PORT und BASE_PATH weiterhin setzen.

## Cloudflare Pages

- GitHub-Repository und vorhandenen Produktionsbranch beibehalten.
- Root: Repository-Stamm.
- Build: `pnpm --filter @workspace/renaissance-escape-room... install --frozen-lockfile && pnpm --filter @workspace/renaissance-escape-room build`
- Output: `artifacts/renaissance-escape-room/dist/public`
- Node: 24; keine Zugangsdaten oder Datenbank für diese App nötig.

Zuerst Preview-Deployment testen (Start, Aufgaben, Hilfekarten, Abschluss,
Neuladen, iPad). Bestehende öffentliche URL und Replit-Deployment erst nach
erfolgreicher Abnahme ändern; bei Fehlern vorheriges Deployment wiederherstellen.

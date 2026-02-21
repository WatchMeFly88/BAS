# Web Prototype (Phaser + TypeScript + Vite)

## Quick Start

```bash
cd web
npm install
npm run dev
```

Open: http://localhost:5173

## If npm network/proxy fails

You may have invalid proxy env pointing to `127.0.0.1:7897`.

Run once in current terminal before install:

```bash
unset HTTP_PROXY HTTPS_PROXY ALL_PROXY http_proxy https_proxy all_proxy
npm config delete proxy
npm config delete https-proxy
```

Then retry:

```bash
npm install
npm run dev
```

## Current Scope

- Boot scene routes to phase scene from LocalStorage.
- Night scene: keyboard movement + mouse aiming + quick settlement.
- Day scene: simple recipe cooking simulation.
- Upgrade scene: spending gold and starting next loop.

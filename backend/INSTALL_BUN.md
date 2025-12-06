# Installing and Using Bun

Elysia.js is optimized for the **Bun runtime** (not Node.js). Bun is a fast all-in-one JavaScript runtime that's faster than Node.js and has built-in WebSocket support.

## Install Bun

### macOS / Linux
```bash
curl -fsSL https://bun.sh/install | bash
```

### Windows
```bash
powershell -c "irm bun.sh/install.ps1|iex"
```

### Verify Installation
```bash
bun --version
```

## Run the Backend with Bun

```bash
cd backend

# Install dependencies with Bun (optional, npm works too)
bun install

# Run in development mode with auto-reload
bun run dev

# Or run directly
bun src/index.ts
```

## Why Bun?

1. **3x faster** than Node.js
2. **Built-in WebSocket** support (required for this project)
3. **Native TypeScript** support (no need for tsx or ts-node)
4. **Drop-in replacement** for Node.js and npm
5. **Faster package installation**

## If You Can't Install Bun

If you prefer to use Node.js, you'll need to modify the backend to use a different framework like Express.js with ws library. Let me know if you'd like me to create a Node.js version instead.

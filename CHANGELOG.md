# Changelog

## 0.1.2

- `/btw` works with providers registered by extensions (it failed with "No API provider registered for api"). Requests now go through Pi's model registry, which also resolves auth.

## 0.1.1

- `/btw` no longer touches the main thread's server-side continuation state (Anthropic message threads, the Codex WebSocket). It still uses the session's prompt cache.

## 0.1.0

- `/btw <question>`: a side question answered from the session context, shown above the editor, never saved.

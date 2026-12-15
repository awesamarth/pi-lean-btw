# Changelog

## 0.1.3

- With providers that bring their own API (such as claude-native), `/btw` now uses its own session id. Sharing the main one let the provider's per-session state mix with the main conversation: from the second `/btw` on, both `/btw` and the main chat lost the earlier history. Providers built on pi-ai's own APIs keep sharing the session id and its prompt cache.

## 0.1.2

- `/btw` works with providers registered by extensions (it failed with "No API provider registered for api"). Requests now go through Pi's model registry, which also resolves auth.

## 0.1.1

- `/btw` no longer touches the main thread's server-side continuation state (Anthropic message threads, the Codex WebSocket). It still uses the session's prompt cache.

## 0.1.0

- `/btw <question>`: a side question answered from the session context, shown above the editor, never saved.

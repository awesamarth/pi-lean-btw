# pi-lean-btw

`/btw` for [Pi](https://pi.dev): ask a side question about the session while the agent keeps working.

```
/btw what number did it read from secret.ts?
```

```
btw: what number did it read from secret.ts?
 42
```

```bash
pi install npm:pi-lean-btw
```

- **Doesn't stop the agent.** Ask while it works; the answer shows above the editor.
- **Stays out of the conversation.** Nothing is saved to the session, so the agent never sees the question or the answer. The answer clears when you send your next message, or with `/btw` on its own.
- **Sees what the agent sees.** The question is sent with the session's own context: system prompt, tools, messages and tool results, nothing cut.
- **Cheap.** That context matches the agent's own requests, so the provider's prompt cache covers it. In a test, 89% of the input came from the cache.
- **No tools, no prompt cost.** About 70 lines, zero dependencies.

The answer uses the current model and thinking level.

## License

MIT

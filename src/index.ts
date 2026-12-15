// /btw <question>: ask about the current session without adding to it or stopping the agent.
// The request is the session's own context (system prompt, tools, messages, tool results) plus the question,
// so the provider's prompt cache usually covers everything but the question. The answer shows above the
// editor and stays out of the conversation; it clears on your next message or with /btw on its own.
import { buildSessionContext, convertToLlm, type ExtensionAPI, getMarkdownTheme } from "@earendil-works/pi-coding-agent";
import { Markdown } from "@earendil-works/pi-tui";

const INSTRUCTION =
	"(Side question from the user, answered outside the session: the answer is not saved and the task above keeps running. " +
	"Answer briefly from what is above. Do not call tools; if something can't be answered from the context, say so.)";

// APIs pi-ai implements itself. They honor disableContinuation, so /btw can share the session id (and its
// prompt cache). Providers with their own API (e.g. claude-native) may keep per-session state that
// disableContinuation doesn't cover, so /btw uses a throwaway id there.
const PI_AI_APIS = new Set([
	"openai-completions",
	"mistral-conversations",
	"openai-responses",
	"azure-openai-responses",
	"openai-codex-responses",
	"anthropic-messages",
	"bedrock-converse-stream",
	"google-generative-ai",
	"google-vertex",
	"google-interactions",
	"pi-messages",
]);

export default function (pi: ExtensionAPI) {
	let current: AbortController | undefined;

	const clear = (ui: { setWidget(key: string, content: undefined): void }) => {
		current?.abort();
		current = undefined;
		ui.setWidget("btw", undefined);
	};

	// A new message from you clears the answer.
	pi.on("input", (_event, ctx) => {
		if (current) clear(ctx.ui);
	});

	pi.registerCommand("btw", {
		description: "Ask a side question about the session without adding it or stopping the agent: /btw <question>",
		handler: async (args, ctx) => {
			clear(ctx.ui);
			const question = args.trim();
			if (!question) return;
			const model = ctx.model;
			if (!model) return ctx.ui.notify("No model selected", "error");

			const abort = new AbortController();
			current = abort;
			const show = (text: string, color: "dim" | "error" = "dim") =>
				ctx.ui.setWidget("btw", (_tui, theme) => {
					const md = new Markdown(text, 1, 0, getMarkdownTheme());
					return { render: (w: number) => [theme.fg(color, `btw: ${question}`), ...md.render(w)], invalidate: () => md.invalidate() };
				});
			show("…");

			try {
				const sm = ctx.sessionManager;
				const messages = convertToLlm(buildSessionContext(sm.getEntries(), sm.getLeafId()).messages);
				messages.push({ role: "user", content: [{ type: "text", text: `${question}\n\n${INSTRUCTION}` }], timestamp: Date.now() });
				const thinking = pi.getThinkingLevel();
				// The registry resolves auth and sees providers registered by extensions (pi-ai/compat does not).
				const reply = await ctx.modelRegistry
					.streamSimple(
						model,
						{ messages },
						{
							// Same session id, so the request hits the session's prompt cache. It must not touch the
							// main thread's continuation state: no Anthropic message thread, and no reuse of the
							// session's Codex WebSocket, whose next request continues from its last response.
							sessionId: PI_AI_APIS.has(model.api)
								? ctx.sessionManager.getSessionId()
								: `${ctx.sessionManager.getSessionId()}-btw-${Date.now()}`,
							disableContinuation: true,
							transport: "sse",
							reasoning: thinking === "off" ? undefined : thinking,
							toolChoice: "none",
							signal: abort.signal,
						},
					)
					.result();
				if (abort.signal.aborted) return;
				if (reply.stopReason === "error") throw new Error(reply.errorMessage ?? "request failed");
				const text = reply.content
					.flatMap((c: { type: string; text?: string }) => (c.type === "text" && c.text ? [c.text] : []))
					.join("\n")
					.trim();
				show(text || "(no answer)");
			} catch (error) {
				if (!abort.signal.aborted) show(error instanceof Error ? error.message : String(error), "error");
			}
		},
	});
}

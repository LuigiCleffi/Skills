---
name: web-built-in-ai
description: "The browser's built-in on-device AI APIs: Translator, LanguageDetector, Summarizer, and the Prompt API (LanguageModel), with availability checks, model download progress, user activation, streaming output, and fallbacks to a server model or no feature. Use when translating, detecting language, or summarizing text in the browser, or deciding between an on-device model and a server call."
---

# Built-in AI

Some browsers ship small on-device models behind task APIs. They keep text
on the device and cost nothing per call, but they are not everywhere and the
model may need a download first. Treat them as an enhancement with a planned
fallback.

## Status at writing (verify)

| API | Status |
|---|---|
| `Translator`, `LanguageDetector` | Limited (Chromium desktop) |
| `Summarizer` | Limited (Chromium desktop) |
| `LanguageModel` (Prompt API), `Writer`, `Rewriter`, `Proofreader` | Limited; some still Origin Trial: **gated** |

These are single-engine features. Follow the gating rules in
`../BaselinePolicy/baselinePolicy.md`; an Origin Trial API needs the
developer's explicit consent.

## MANDATORY

- Feature-detect, then check `availability()` before creating a session:
  `"unavailable"`, `"downloadable"`, `"downloading"`, or `"available"`.
- Create sessions after a user action when a download may be needed, and
  show download progress.
- The feature works, or is clearly absent, in browsers without the API.
- Label machine-generated text (translations, summaries) as such.
- Model output is untrusted text: render with `textContent`, never as HTML
  or instructions.

## Patterns

```js
async function translate(text, sourceLanguage, targetLanguage, onProgress) {
  if (!("Translator" in self)) return null;               // fallback path
  const options = { sourceLanguage, targetLanguage };
  if ((await Translator.availability(options)) === "unavailable") return null;
  const translator = await Translator.create({
    ...options,
    monitor(m) { m.addEventListener("downloadprogress", (e) => onProgress(e.loaded)); },
  });
  return translator.translate(text);
}
```

Detect the source language first when unknown:
`(await LanguageDetector.create()).detect(text)` returns candidates with
confidence; ignore low-confidence results on short text.

Summarize long text with streaming so the first words appear quickly:

```js
const summarizer = await Summarizer.create({ type: "key-points", format: "plain-text", length: "short" });
for await (const chunk of summarizer.summarizeStreaming(article)) output.append(chunk);
```

Reuse a session for many calls; call `destroy()` when done. Pass an
`AbortSignal` to cancel.

## Fallbacks

Decide per feature, and write it in the spec or UI/UX record:

- Hide the feature where unavailable (pure enhancement).
- Call the project's server model (send only what the privacy policy
  allows; say so in the UI).
- Offer a manual alternative (a link to translate, the full text).

## Red flags

- Calling `create()` on page load (forces a large download without consent).
- No `availability()` check; no progress UI during download.
- Origin Trial APIs in production code without recorded consent and token
  expiry tracking.
- Generated text inserted with `innerHTML` or used as instructions.
- Quality claims with no evaluation; on-device models are small.

## Testing notes

- Wrap the API behind a small module and unit-test callers with a fake for
  each availability state, including `"unavailable"` and a rejected
  `create()`.
- Evaluate output quality on a fixed sample before shipping, as with any
  model (`LLM/README.md`).
- End-to-end tests run against the fallback path by default; the real API
  needs a browser profile with the model present.

## Related

- `../../LLM/README.md` — evaluation and choosing between models.
- `../SecurityAndIdentity/securityAndIdentity.md` — untrusted text.

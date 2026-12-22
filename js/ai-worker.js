import { env, pipeline } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.0";

const MODEL_ID = "MidlightDDK/pocketsql-base-0.5b";
let generator = null;
let busy = false;

async function loadGenerator() {
  if (generator) return generator;

  // Force the CPU/WASM path and keep memory use conservative.
  env.backends.onnx.wasm.numThreads = 1;
  env.useBrowserCache = true;

  generator = await pipeline("text-generation", MODEL_ID, {
    device: "wasm",
    dtype: "q4",
    progress_callback: (progress) => {
      self.postMessage({
        type: "progress",
        text: progress.file || "Preparing CPU model",
        progress: typeof progress.progress === "number" ? progress.progress : null
      });
    }
  });

  return generator;
}

self.addEventListener("message", async (event) => {
  const data = event.data || {};
  if (data.type !== "generate" || busy) return;

  busy = true;
  try {
    self.postMessage({ type: "status", text: "Preparing the CPU model…" });
    const pipe = await loadGenerator();
    self.postMessage({ type: "status", text: "Generating your website…" });

    const result = await pipe(
      [
        {
          role: "system",
          content: "You create small, complete, responsive websites. Return only valid JSON in this exact shape: {\"files\":{\"index.html\":\"...\",\"style.css\":\"...\",\"script.js\":\"...\"}}. Keep code compact. Use semantic HTML, mobile-friendly CSS, and simple working JavaScript. Do not use external libraries or external image URLs."
        },
        {
          role: "user",
          content: "Website name: " + data.name + "\nWebsite description: " + data.description
        }
      ],
      {
        max_new_tokens: 900,
        do_sample: false,
        return_full_text: false
      }
    );

    const generated = result?.[0]?.generated_text;
    const content = Array.isArray(generated)
      ? (generated[generated.length - 1]?.content || "")
      : String(generated || "");

    self.postMessage({ type: "complete", content });
  } catch (error) {
    self.postMessage({
      type: "error",
      message: error?.message || "The local CPU model could not finish generating."
    });
  } finally {
    busy = false;
  }
});

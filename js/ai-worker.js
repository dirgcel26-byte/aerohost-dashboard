import {
  env,
  AutoTokenizer,
  AutoModelForCausalLM
} from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.0";

const MODEL_ID = "MidlightDDK/pocketsql-base-0.5b";
let tokenizer = null;
let model = null;
let busy = false;

function reportProgress(progress) {
  self.postMessage({
    type: "progress",
    text: progress.file || "Preparing CPU model",
    progress: typeof progress.progress === "number" ? progress.progress : null
  });
}

async function loadModel() {
  if (tokenizer && model) return { tokenizer, model };

  // Keep CPU use conservative and use the model's dedicated WASM weights.
  env.backends.onnx.wasm.numThreads = 1;
  env.useBrowserCache = true;

  tokenizer = await AutoTokenizer.from_pretrained(MODEL_ID, {
    progress_callback: reportProgress
  });

  model = await AutoModelForCausalLM.from_pretrained(MODEL_ID, {
    device: "wasm",
    dtype: "q4",
    progress_callback: reportProgress
  });

  return { tokenizer, model };
}

self.addEventListener("message", async (event) => {
  const data = event.data || {};
  if (data.type !== "generate" || busy) return;

  busy = true;
  try {
    self.postMessage({ type: "status", text: "Preparing the CPU model…" });
    const loaded = await loadModel();
    self.postMessage({ type: "status", text: "Writing your website code…" });

    const messages = [
      {
        role: "system",
        content: "You are AeroHost AI, a website code generator. Create a complete small website. Output ONLY valid JSON, with exactly this structure: {\"files\":{\"index.html\":\"complete HTML\",\"style.css\":\"complete CSS\",\"script.js\":\"complete JavaScript\"}}. The values must be code strings, not filenames or explanations. Escape newlines and quotation marks correctly for JSON. The HTML must link style.css and script.js. Keep the website compact, responsive, and functional. Do not use external libraries or external image URLs."
      },
      {
        role: "user",
        content: "Website name: " + String(data.name || "My Website") +
          "\nWebsite description: " + String(data.description || "")
      }
    ];

    const inputs = loaded.tokenizer.apply_chat_template(messages, {
      add_generation_prompt: true,
      return_dict: true
    });

    const output = await loaded.model.generate({
      ...inputs,
      max_new_tokens: 1200,
      do_sample: false
    });

    const promptLength = inputs.input_ids.dims[1];
    const generatedTokens = output.slice(null, [promptLength, output.dims[1]]);
    const content = loaded.tokenizer.batch_decode(generatedTokens, {
      skip_special_tokens: true
    })[0];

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

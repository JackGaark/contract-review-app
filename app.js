// The webhook URL comes from config.js (kept out of Git). See config.example.js.
const WEBHOOK_URL = window.APP_CONFIG?.WEBHOOK_URL ?? "";

const $ = (id) => document.getElementById(id);

const fileInput = $("file-input");
const dropzone = $("dropzone");
const viewer = $("viewer");
let fileUrl = null;
let contractFile = null;

function showFile(file) {
  if (!file) return;
  if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) {
    $("error").textContent = "Please choose a PDF file.";
    return;
  }
  $("error").textContent = "";
  contractFile = file;
  if (fileUrl) URL.revokeObjectURL(fileUrl);
  fileUrl = URL.createObjectURL(new Blob([file], { type: "application/pdf" }));
  viewer.src = fileUrl;
  viewer.hidden = false;
  dropzone.hidden = true;
  $("replace").hidden = false;
  $("file-name").textContent = file.name;
}

fileInput.addEventListener("change", () => {
  showFile(fileInput.files[0]);
  fileInput.value = "";
});
$("replace").addEventListener("click", () => fileInput.click());
$("upload").addEventListener("click", () => fileInput.click());

// Without this, a file dropped outside the dropzone replaces the app in the tab.
document.addEventListener("dragover", (e) => e.preventDefault());
document.addEventListener("drop", (e) => e.preventDefault());

dropzone.addEventListener("dragover", () => dropzone.classList.add("dragging"));
dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragging"));
dropzone.addEventListener("drop", (e) => {
  dropzone.classList.remove("dragging");
  showFile(e.dataTransfer.files[0]);
});

const messages = $("messages");
const chatInput = $("chat-input");
const send = $("send");

function addMessage(text, who) {
  $("empty")?.remove();
  const el = document.createElement("div");
  el.className = `message ${who}`;
  el.textContent = text;
  messages.append(el);
  messages.scrollTop = messages.scrollHeight;
  return el;
}

function showAnswer(el, { response, citation, reasoning }) {
  el.className = "message bot";
  el.textContent = response;
  if (citation.length) {
    const section = document.createElement("div");
    section.className = "citations";
    const label = document.createElement("strong");
    label.textContent = citation.length === 1 ? "Citation" : "Citations";
    section.append(label);
    for (const text of citation) {
      const quote = document.createElement("blockquote");
      quote.textContent = text;
      section.append(quote);
    }
    el.append(section);
  }
  if (reasoning) {
    const section = document.createElement("div");
    section.className = "reasoning";
    const label = document.createElement("strong");
    label.textContent = "Reasoning";
    const p = document.createElement("p");
    p.textContent = reasoning;
    section.append(label, p);
    el.append(section);
  }
}

async function askWebhook(file, message) {
  if (!/^https?:\/\//i.test(WEBHOOK_URL)) {
    throw new Error("No webhook URL is set. Copy config.example.js to config.js and add your URL.");
  }
  const body = new FormData();
  body.append("file", file, file.name);
  body.append("message", message);

  let res;
  try {
    res = await fetch(WEBHOOK_URL, { method: "POST", body });
  } catch {
    throw new Error("Couldn't reach the webhook. Check the URL, your connection, and that the webhook allows CORS.");
  }
  if (!res.ok) throw new Error(`The webhook returned an error (HTTP ${res.status}).`);

  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error("The webhook didn't return valid JSON.");
  }
  if (
    typeof data?.response !== "string" ||
    !Array.isArray(data.citation) ||
    !data.citation.every((c) => typeof c === "string") ||
    typeof data.reasoning !== "string"
  ) {
    throw new Error("The webhook's JSON doesn't match the expected shape (response, citation, reasoning).");
  }
  return data;
}

let busy = false;
const updateSend = () => {
  send.disabled = busy || !chatInput.value.trim();
};
chatInput.addEventListener("input", updateSend);

$("chat-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text || busy) return;
  if (!contractFile) {
    addMessage("Please upload a contract first.", "bot error-message");
    return;
  }

  addMessage(text, "user");
  const reply = addMessage("Reviewing the contract…", "bot pending");
  chatInput.value = "";
  chatInput.focus();
  busy = true;
  updateSend();

  try {
    showAnswer(reply, await askWebhook(contractFile, text));
  } catch (err) {
    reply.className = "message bot error-message";
    reply.textContent = err.message;
    if (!chatInput.value) chatInput.value = text;
  } finally {
    busy = false;
    updateSend();
    messages.scrollTop = messages.scrollHeight;
  }
});

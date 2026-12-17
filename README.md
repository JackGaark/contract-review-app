# Contract Review App

A simple web app for asking questions about a contract. Upload a PDF, ask a question, and get an answer with the exact clauses that support it.

## Features

- **Two-column layout:** the contract PDF on the left, the chat on the right, always side by side.
- **PDF upload:** drag and drop a file or click to choose one. Only PDFs are accepted.
- **Answers from your contract:** each question is sent with the PDF to an n8n webhook, and the reply appears in the chat.
- **Citations and reasoning:** every answer shows the clauses that support it and a short explanation.
- **Clear errors:** the chat tells you if no contract is uploaded, the webhook can't be reached, or its reply is invalid.

Plain HTML, CSS and JavaScript. No frameworks, no build step.

## Run it locally

1. **Add your webhook URL.** Copy `config.example.js` to `config.js` and replace the placeholder with your n8n webhook URL:

   ```bash
   cp config.example.js config.js
   ```

   `config.js` is ignored by Git, so your URL is never uploaded to GitHub.

2. **Start a local server** in this folder:

   ```bash
   python3 -m http.server 8000
   ```

3. **Open** http://localhost:8000 in your browser.

You can also open `index.html` directly, but a local server is more reliable.

## The webhook

The app sends a `POST` request (`multipart/form-data`) with two fields:

| Field | Contents |
|---|---|
| `file` | the uploaded PDF |
| `message` | the user's question |

The webhook must reply with JSON in exactly this shape:

```json
{
  "response": "The answer, based only on the contract.",
  "citation": ["Section 2, p. 1: the exact clause that supports the answer."],
  "reasoning": "One or two sentences on how the citations support the answer."
}
```

If the contract doesn't contain the answer, return `"This information is not mentioned in the contract."` as `response`, `[]` as `citation` and `""` as `reasoning`.

In n8n, set **Allowed Origins (CORS)** on the Webhook node to `*` (or your site's address), and send the JSON back with a **Respond to Webhook** node.

**Test vs. live URLs:** a `webhook-test` URL works only while you click **Listen for test event** in n8n, and only once per click. To go live, activate the workflow and use the `webhook` URL instead.

## Files

| File | Purpose |
|---|---|
| `index.html` | page structure |
| `style.css` | navy and orange styling |
| `app.js` | upload, chat and webhook logic |
| `config.example.js` | template for your private `config.js` |

# Jarvis

Jarvis is a personal AI assistant you can talk or write to. It keeps notes in Obsidian, reads and adds events in Google Calendar and tasks in Google Tasks, shows a daily briefing, makes quizzes from your study material, and helps with your CV and job applications. It answers in the language you use (Croatian or English).

## Contents

1. [What Jarvis can do](#what-jarvis-can-do)
2. [How the project is organised](#how-the-project-is-organised)
3. [Requirements](#requirements)
4. [Quick start](#quick-start)
5. [Configuration](#configuration)
6. [Connecting the services, step by step](#connecting-the-services-step-by-step)
   - [Gemini API key](#1-gemini-api-key)
   - [Claude API key (optional)](#claude-api-key-optional)
   - [Obsidian](#2-obsidian)
   - [Indexing the vault](#indexing-the-vault)
   - [Google Calendar and Google Tasks](#3-google-calendar-and-google-tasks)
7. [Using Jarvis](#using-jarvis)
8. [Daily briefing](#daily-briefing)
9. [API reference](#api-reference)
10. [Voice](#voice)
11. [Tools and skills](#tools-and-skills)
12. [Development](#development)
13. [Troubleshooting](#troubleshooting)

## What Jarvis can do

| Area      | What it does                                                                                                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chat      | Answers questions in a conversation that is saved in the database, with streaming answers. Uses tools when it needs your notes, calendar or CV.                                                   |
| Voice     | Transcribes your speech, answers, and reads the answer aloud.                                                                                                                                     |
| Notes     | Reads and writes notes in your Obsidian vault and finds them by meaning (semantic search).                                                                                                        |
| Documents | Converts PDF, DOCX, images, txt and md files to Markdown, saves them to the vault as `Documents/<name>-<timestamp>.md` and indexes them for search. You can also attach a file to a chat message. |
| Calendar  | Lists events, finds free time and adds events in Google Calendar.                                                                                                                                 |
| Tasks     | Lists your open tasks, adds tasks and marks them done in Google Tasks. Tasks also show in Google Calendar.                                                                                        |
| Briefing  | A daily overview on the home page: your schedule, tasks and a short summary, also with the quizzes you took lately.                                                                               |
| Settings  | Pick the chat model, how your speech is recognized, the speech model and the voice Jarvis uses. Saved in your browser.                                                                            |
| Quizzes   | Turns a note into a multiple-choice quiz, scores your attempts and shows your progress.                                                                                                           |
| Career    | Imports CVs, compares a CV with a job posting (match score, matching and missing skills) and writes a CV tailored to the job.                                                                     |

## How the project is organised

It is an npm workspaces monorepo.

```
apps/
  api/        NestJS API (global prefix /api). Also serves the built web app.
  web/        React 19 + Vite web app
packages/
  ai/         Gemini and Claude clients and the agent loop
  calendar/   Google Calendar client
  config/     Reads environment variables
  dto/        Shared types and constants for the API and the web app
  memory/     Obsidian client, embeddings, document conversion
  tools/      Tools the agent can call, and their SKILL.md instructions
  voice/      Speech to text and text to speech
infrastructure/
  database/   Postgres with pgvector, Prisma schema and migrations
```

Packages consume each other through their compiled `dist` folders, so a package change needs a rebuild (see [Development](#development)).

## Requirements

- Node.js 22 or newer
- [Docker](https://docs.docker.com/get-started/get-docker/) with docker compose (runs Postgres with pgvector)
- Obsidian with the **Local REST API** plugin (see [Obsidian](#2-obsidian))
- A Gemini API key
- Optional: an Anthropic API key, to also chat with Claude models
- A Google account and a Google Cloud project (only for the calendar and tasks)

## Quick start

```bash
npm install
cp .env.example .env        # then fill in the values, see Configuration
npm run db:up               # start Postgres
npm run db:migrate          # create the tables
npm run build               # build every package, the API and the web app
npm run start:api           # start the API
```

Open `http://localhost:<PORT>` (the API serves the built web app). `<PORT>` is the `PORT` value from `.env`.

The web app is served by the API, so there is nothing else to start. After you change a package or the web app, run `npm run build` again and restart the API. Changing only a `SKILL.md` file needs just a restart.

## Configuration

Copy `.env.example` to `.env`. Only the variables marked required have to be set before the first start.

| Variable                                                             | Required        | Description                                                                        |
| -------------------------------------------------------------------- | --------------- | ---------------------------------------------------------------------------------- |
| `PORT`                                                               | yes             | API port, for example `3000`                                                       |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT` | yes             | Credentials for the Docker database. `POSTGRES_PORT` defaults to `5433` in Docker. |
| `DATABASE_URL`                                                       | yes             | `postgresql://<user>:<password>@localhost:<port>/<db>`                             |
| `OBSIDIAN_URL`, `OBSIDIAN_API_KEY`                                   | yes             | Address and key of the Obsidian Local REST API                                     |
| `GEMINI_API_KEY`                                                     | yes             | Gemini key                                                                         |
| `GEMINI_MODEL`                                                       | no              | Chat model, defaults to `gemini-3.5-flash-lite`                                    |
| `GEMINI_STT_MODEL`                                                   | no              | Speech to text model, defaults to `gemini-3.5-transcribe`                          |
| `VOICE_LANGUAGES`                                                    | no              | Transcription language hints, defaults to `hr,en`                                  |
| `GEMINI_TTS_MODEL`                                                   | no              | Text to speech model, defaults to `gemini-3.8-flash-lite-tts`                      |
| `GEMINI_TTS_VOICE`                                                   | no              | Voice, defaults to `Kore`                                                          |
| `ANTHROPIC_API_KEY`                                                  | no              | Claude key. When set, Claude models can be picked in Settings                      |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`    | yes             | Google OAuth client, see [Google Calendar](#3-google-calendar)                     |
| `GOOGLE_REFRESH_TOKEN`                                               | after 1st login | Filled in after the first Google login                                             |
| `BRIEFING_CRON`                                                      | no              | When the daily briefing is created, defaults to `0 7 * * *` (07:00)                |
| `BRIEFING_TIME_ZONE`                                                 | no              | Time zone of that schedule, defaults to `Europe/Zagreb`                            |
| `DAILY_NOTES_FOLDER`                                                 | no              | Vault folder with daily notes named `<date>.md`, defaults to `Daily`               |
| `BRIEFINGS_FOLDER`                                                   | no              | Vault folder where briefings are saved, defaults to `Briefings`                    |

`GEMINI_MODEL`, `GEMINI_TTS_MODEL` and `GEMINI_TTS_VOICE` are only the defaults. The web app can override them for each request from the Settings page.

The chat model variable is called `GEMINI_MODEL`. A differently named variable (for example `GOOGLE_GEMINI_MODEL`) is ignored.

`.env` holds secrets. It is git-ignored: never commit it or paste it into a chat or an issue.

## Connecting the services, step by step

### 1. Gemini API key

1. Open [Google AI Studio](https://aistudio.google.com/apikey) and sign in.
2. Click **Create API key** and choose or create a Google Cloud project.
3. Copy the key into `.env` as `GEMINI_API_KEY`.
4. Restart the API.

Free-plan limits are per project and per model, and several of them apply at once (requests per day, input tokens per minute, embedding tokens per minute). See [Troubleshooting](#troubleshooting) for the `429` errors you can get. Your current limits are on the [rate limit page](https://ai.dev/rate-limit).

### Claude API key (optional)

With an Anthropic key, Claude Opus 5.5, Claude Sonnet 5.5 and Claude Haiku 5.5 show up in the Settings model list next to the Gemini models, and chat (typed or spoken) runs on the one you pick. Without the key only Gemini models are listed and nothing else changes.

1. Open the [Claude Console](https://platform.claude.com/settings/keys) and create an API key.
2. Copy the key into `.env` as `ANTHROPIC_API_KEY`.
3. Restart the API.

Gemini stays required: embeddings and text to speech always use Gemini (and speech to text, unless the browser recognizes it), and so do the daily briefing and the career features. If you remove the key later, a saved Claude choice falls back to the default Gemini model.

### 2. Obsidian

Jarvis reads and writes notes through the Local REST API plugin, so Obsidian must be running while the API is used.

1. In Obsidian open **Settings > Community plugins > Browse**, install and enable **Local REST API**.
2. Open the plugin settings and copy the **API key**.
3. Check the server address. The HTTP server listens on `http://127.0.0.1:27123`. The HTTPS server on port 27124 uses a self-signed certificate, so use HTTP unless you handle that.
4. If the HTTP server is off, enable **Enable Non-encrypted (HTTP) Server** in the plugin settings.
5. Put both values into `.env`:

```
OBSIDIAN_URL=http://127.0.0.1:27123
OBSIDIAN_API_KEY=<the key from the plugin>
```

6. Restart the API.

Uploaded documents are saved to the vault as `Documents/<name>-<timestamp>.md`.

### Indexing the vault

Jarvis finds notes through a search index in the database, so notes must be indexed before Jarvis can search, summarize or quiz them. The API indexes the open vault in the background every time it starts. Only new notes and notes edited since the last run are embedded, so later runs take seconds.

To index notes added while the API is running:

```bash
curl -X POST localhost:3000/api/documents/sync   # start indexing in the background
curl localhost:3000/api/documents/sync           # progress and the last report
```

On the Gemini free tier, embeddings are limited to 30,000 tokens per minute, so the first run on a large vault takes a few minutes; the sync waits out the limit and continues by itself. Notes deleted from the vault stay in the index, because Obsidian serves whichever vault is open and switching vaults must not wipe it.

### 3. Google Calendar and Google Tasks

One Google login covers both. Jarvis then reads and adds events in Google Calendar and reads, adds and completes tasks in Google Tasks. You do the steps in the Google Cloud Console and then log in once from Jarvis to get a token.

**Step 1: create a project**

1. Open the [Google Cloud Console](https://console.cloud.google.com/) and sign in.
2. Click the project picker at the top, then **New project**.
3. Name it (for example `Jarvis`) and click **Create**.
4. Make sure the new project is selected in the picker before you continue. Everything below must happen in this one project.

**Step 2: enable both APIs**

1. Open **APIs & Services > Library**.
2. Search for **Google Calendar API**, open it and click **Enable**.
3. Go back to the library, search for **Google Tasks API**, open it and click **Enable**.

Direct links:

- Calendar: <https://console.cloud.google.com/apis/library/calendar-json.googleapis.com>
- Tasks: <https://console.cloud.google.com/apis/library/tasks.googleapis.com>

**Step 3: set up the consent screen**

1. Open **Google Auth Platform** (or **APIs & Services > OAuth consent screen**) and click **Get started** if it asks.
2. Fill in the app name (for example `Jarvis`) and your email as the support email.
3. Audience: choose **External**. (**Internal** only exists for Google Workspace organisations. If you have one, it is the safer choice and you can skip the test-user step.)
4. Add your email as the contact, accept the policy and click **Create**.
5. Open **Audience** and, under **Test users**, click **Add users** and add the Google account whose calendar and tasks Jarvis should use.

You do not have to add any scopes under **Data Access**. Jarvis asks for the permissions it needs (`calendar.events`, `calendar.freebusy` and `tasks`) itself when you log in at step 6, and Google lists them on the login screen.

An app that is in the **Testing** state issues refresh tokens that **expire after 7 days**. When Jarvis suddenly cannot reach the calendar or tasks after a week, repeat the login in step 6.

**Step 4: create the OAuth client**

1. Open **Clients** (or **APIs & Services > Credentials**) and click **Create client**.
2. Application type: **Web application**.
3. Under **Authorized redirect URIs** click **Add URI** and enter exactly the address below, with your real `PORT`:

```
http://localhost:<PORT>/api/google/callback
```

4. Click **Create** and copy the **Client ID** and the **Client secret**.

**Step 5: put the values into `.env`**

```
GOOGLE_CLIENT_ID=<client id>
GOOGLE_CLIENT_SECRET=<client secret>
GOOGLE_REDIRECT_URI=http://localhost:<PORT>/api/google/callback
```

`GOOGLE_REDIRECT_URI` must be **identical**, character for character, to the URI you added in step 4. Restart the API so it reads the new values.

**Step 6: log in once and get the refresh token**

1. In a browser open `http://localhost:<PORT>/api/google/auth`.
2. Choose your Google account.
3. Google shows **"Google hasn't verified this app"**. This is expected for your own app in Testing. Click **Advanced**, then **Go to Jarvis (unsafe)**.
4. Tick **every** permission box on the next screen, including the ones for the calendar and for tasks, then click **Continue**. If a box is left out, that part will not work later.
5. Google sends you back to `/api/google/callback`, which shows JSON. Copy the `refreshToken` value from it.
6. Paste it into `.env`:

```
GOOGLE_REFRESH_TOKEN=<the refreshToken>
```

7. Restart the API.

Do not refresh the callback page or reopen an old address with `?code=...`. The code works only once and then Google answers `invalid_grant`. If that happens, start again from step 6.1.

**Step 7: check that it works**

Ask Jarvis in the chat:

- `What do I have today?` (calendar)
- `What tasks do I have?` (tasks)

Or from a terminal:

```bash
curl -X POST localhost:<PORT>/api/agent/chat \
  -H 'Content-Type: application/json' \
  -d '{"message":"What tasks do I have?"}'
```

An answer such as "nothing planned" or "no open tasks" is normal when they are empty. A message that Jarvis cannot reach Google Calendar or Google Tasks means one of the steps above failed, see [Troubleshooting](#troubleshooting). The Home page briefing also shows which of the two is unavailable.

## Using Jarvis

The web app has these pages:

| Page     | Address     | What it is for                                                      |
| -------- | ----------- | ------------------------------------------------------------------- |
| Home     | `/`         | The daily briefing: schedule, tasks and a short summary             |
| Chat     | `/chat`     | Talk or write to Jarvis, with voice replies and file attachments    |
| Quizzes  | `/quizzes`  | The quizzes Jarvis made, and a page to take each one                |
| Progress | `/progress` | Your quiz results over time                                         |
| Career   | `/career`   | Import CVs, compare one with a job posting and create a tailored CV |
| Settings | `/settings` | Choose the chat model, the speech model and the voice               |

Chat tips:

- Write or speak in Croatian or English. Jarvis answers in the same language.
- Ask about your notes: `What did I write about neural networks?`
- Ask for a quiz: `Make a quiz from my note about JavaScript`.
- Add an event: `Add a lecture on Monday at 9:00 for 90 minutes`.
- Add a task: `Add a task: submit the homework, due Friday`.
- Attach a document: use the paperclip next to the message box, then write what to do with it, for example `Summarize this`. The file is converted to Markdown and saved to `Documents/` in the vault. The limit is 10 MB.
- Start a new conversation with the **New chat** button in the top right of the chat.
- The chat keeps your messages when you move to another page and come back.

## Daily briefing

The Home page shows a briefing for today: your schedule, your tasks and a short summary written by Gemini in English.

- **Schedule**: the events from Google Calendar for the day.
- **Tasks**: open tasks due today or earlier from Google Tasks, overdue ones first. Tick a task to mark it done in Google Tasks.
- **Summary**: a few lines with a first task for the day and, when you took quizzes in the last 7 days, what to revise. It is built from the schedule, the tasks, the daily note `Daily/<date>.md` in your vault (if it exists) and your latest result for each quiz.
- **Unavailable sources**: if Google Calendar or Google Tasks cannot be reached, the page says so and the rest still works. For a token without the tasks permission it tells you to allow access to Tasks and put the new refresh token in `.env`.

The summary is saved in the vault as `Briefings/<date>.md` and is written again only when its sources change. The briefing for each day is created automatically at 07:00 (`BRIEFING_CRON` and `BRIEFING_TIME_ZONE`). The refresh button on the page checks the sources again.

To read a briefing from a terminal:

```bash
curl localhost:<PORT>/api/briefing              # today
curl localhost:<PORT>/api/briefing/2026-12-12   # a given day, YYYY-MM-DD
```

The answer has `date`, `summary`, `events` and `tasks`. `events` or `tasks` is `null` when that source is unavailable. You can also ask Jarvis for the briefing in the chat.

## API reference

Every path starts with `/api`. `/agent/chat`, `/agent/chat/stream` and `/voice/chat` also accept the optional fields `model`, `voice` and `ttsModel` (where they apply) that override the defaults from `.env` for that request. Responses are wrapped as `{ "statusCode": ..., "message": ..., "data": ... }`, except audio and streamed answers.

| Method | Path                       | Description                                                                                         |
| ------ | -------------------------- | --------------------------------------------------------------------------------------------------- |
| POST   | `/agent/chat`              | Send `{ message, conversationId? }`, get `{ conversationId, answer }`                               |
| POST   | `/agent/chat/stream`       | Same request, answer streamed as server-sent events. Also accepts multipart with an optional `file` |
| GET    | `/agent/conversations/:id` | Messages of a conversation                                                                          |
| GET    | `/models`                  | Chat models you can pick (Claude only with `ANTHROPIC_API_KEY`) and the default model               |
| POST   | `/documents`               | Import a document (`file` field, up to 10 MB): PDF, DOCX, image, txt, md                            |
| POST   | `/documents/sync`          | Start indexing new and edited vault notes in the background                                         |
| GET    | `/documents/sync`          | Indexing progress and the last report                                                               |
| GET    | `/briefing`                | The daily briefing for today                                                                        |
| GET    | `/briefing/:date`          | The daily briefing for a day (`YYYY-MM-DD`)                                                         |
| PATCH  | `/tasks/:listId/:taskId`   | Mark a task done or not done: `{ "completed": true }`                                               |
| GET    | `/quizzes`                 | List quizzes                                                                                        |
| GET    | `/quizzes/:id`             | Questions of a quiz                                                                                 |
| POST   | `/quizzes/:id/attempts`    | Submit answers and get the score                                                                    |
| GET    | `/progress`                | Quiz progress                                                                                       |
| GET    | `/career/cvs`              | List CVs (optional `type`: `base` or `tailored`)                                                    |
| GET    | `/career/cvs/:id`          | One CV with its text                                                                                |
| POST   | `/career/cvs`              | Import a CV (`file` field)                                                                          |
| POST   | `/career/analyze`          | Compare a CV with a job posting                                                                     |
| POST   | `/career/tailor`           | Write a CV tailored to a job posting                                                                |
| POST   | `/voice/transcribe`        | Recording in, text out                                                                              |
| POST   | `/voice/speak`             | Text in, WAV audio out                                                                              |
| POST   | `/voice/chat`              | Recording in, spoken answer out                                                                     |
| GET    | `/google/auth`             | Starts the Google login (open it in a browser)                                                      |
| GET    | `/google/callback`         | Where Google returns after login, shows the refresh token                                           |

Examples:

```bash
# chat (send the returned conversationId to continue the conversation)
curl -X POST localhost:3000/api/agent/chat \
  -H 'Content-Type: application/json' \
  -d '{"message":"What do I have tomorrow?"}'

# chat, streamed as server-sent events (-N turns off curl's buffering)
curl -N -X POST localhost:3000/api/agent/chat/stream \
  -H 'Content-Type: application/json' \
  -d '{"message":"What do I have tomorrow?"}'

# import a document (PDF, DOCX, image, txt, md)
curl -X POST localhost:3000/api/documents -F 'file=@/path/to/document.pdf'
```

## Voice

Jarvis replies in the language you speak or write (Croatian or English).

By default the web app recognizes speech in the browser with the Web Speech API (Chrome, Edge, Safari), so no recording is uploaded and nothing is spent on Gemini quota. The browser listens in one language: choose Croatian or English under Speech input in Settings. To have Gemini transcribe instead and detect the language itself, choose Gemini there. Brave cannot recognize speech, so it always uses Gemini. If the browser's speech service cannot be reached (for example behind a VPN or firewall), the recording goes to Gemini instead, and the rest of the visit uses Gemini.

**Firefox:** speech recognition is off by default, so Firefox uses Gemini. To try it in the browser, open `about:config` in the address bar, click **Accept the Risk and Continue**, set `media.webspeech.recognition.enable` and `media.webspeech.recognition.force_enable` to `true`, and restart Firefox. If the two settings do not exist, or **Speech input** in Settings still shows only Gemini, your Firefox cannot recognize speech and Gemini stays in use.

Three endpoints cover voice:

| Endpoint                 | In                  | Out                        |
| ------------------------ | ------------------- | -------------------------- |
| `POST /voice/transcribe` | recording           | `{ "text": "..." }`        |
| `POST /voice/speak`      | `{ "text": "..." }` | WAV audio                  |
| `POST /voice/chat`       | recording           | WAV audio, text in headers |

`/voice/chat` transcribes, asks the agent and speaks the answer in one request. Send the recording in the `audio` field and, to continue a conversation, its `conversationId`. The answer comes back as WAV. The conversation id, what Jarvis understood and the answer as text are in the headers `X-Conversation-Id`, `X-Transcript` and `X-Answer` (URL-encoded).

```bash
curl -X POST localhost:3000/api/voice/speak \
  -H 'Content-Type: application/json' \
  -d '{"text":"Dobar dan, ja sam Jarvis."}' \
  -o answer.wav

curl -X POST localhost:3000/api/voice/chat \
  -F 'audio=@/path/to/question.m4a;type=audio/mp4' \
  -D headers.txt -o reply.wav
```

Every voice call uses Gemini quota, and on the free plan the speech model allows only a few requests a day.

## Tools and skills

The agent calls tools to act. Each group of tools has a `SKILL.md` file in `packages/tools/skills/` with instructions on when and how to use them. The agent loads the skill with `load_skill` when it needs it.

| Tool                      | What it does                                                |
| ------------------------- | ----------------------------------------------------------- |
| `search_notes`            | Finds notes by meaning (embeddings in Postgres)             |
| `read_note`, `write_note` | Reads and writes a note in the Obsidian vault               |
| `list_events`             | Lists calendar events in a time range                       |
| `find_free_slots`         | Finds free time of a given length                           |
| `add_event`               | Adds an event to Google Calendar                            |
| `list_tasks`              | Lists open Google Tasks, ordered by due date                |
| `add_task`                | Adds a task (title, due date, notes) to Google Tasks        |
| `complete_task`           | Marks a task as done, or as not done again                  |
| `get_daily_briefing`      | Returns the daily briefing for a day                        |
| `save_quiz`               | Saves a quiz made from a note                               |
| `save_summary`            | Saves a summary of a note in the `Summaries/` folder        |
| `get_summary`             | Reads a saved summary, or reports that it is out of date    |
| `list_cvs`                | Lists base and tailored CVs                                 |
| `analyze_job_posting`     | Compares a job posting (pasted text or link) with a CV      |
| `tailor_cv`               | Writes a CV adapted to a job posting and saves it as a note |
| `load_skill`              | Loads the instructions for a group of tools                 |

## Development

```bash
npm run build         # build everything, in dependency order
npm run start:api     # run the API (node dist/main.js)
npm run db:up         # start Postgres
npm run db:down       # stop Postgres
npm run db:migrate    # apply migrations during development
npm run db:generate   # regenerate the Prisma client and typed SQL
```

- The API and the packages import each other from `dist`. After changing a package, run `npm run build` and restart the API, otherwise the API keeps running the old code.
- `prisma generate --sql` needs the database to be running, because it checks the SQL files against it.
- The API serves `apps/web/dist`. To see web changes at the API address, rebuild the web app with `npm run build -w @jarvis/web`.

## Troubleshooting

| Problem                                                     | Fix                                                                                                     |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| After the Google login I land on a page that does not exist | `GOOGLE_REDIRECT_URI` must end in `/api/google/callback`, in `.env` and in the Cloud Console.           |
| `redirect_uri_mismatch`                                     | The URI in `.env` and in the Cloud Console differ. Make them identical.                                 |
| `invalid_grant` on the callback                             | The code was already used. Start again from `/api/google/auth` and do not refresh the callback page.    |
| `Google did not return a refresh token`                     | Remove the app at <https://myaccount.google.com/permissions> and log in again.                          |
| Google blocks the login                                     | Add your account under **Test users** (Audience) on the consent screen.                                 |
| Calendar or tasks stopped working after about a week        | Tokens of an app in Testing expire after 7 days. Log in again and replace `GOOGLE_REFRESH_TOKEN`.       |
| `403 SERVICE_DISABLED`                                      | Enable the Calendar or Tasks API in the same project as the OAuth client.                               |
| `403 ACCESS_TOKEN_SCOPE_INSUFFICIENT`, or Tasks unavailable | Log in again at `/api/google/auth`, approve every permission and replace `GOOGLE_REFRESH_TOKEN`.        |
| Gemini `429`                                                | A quota of that model is used up. Pick another model, start a new chat or wait for the limit to reset.  |
| Gemini `503`, the model is overloaded                       | The model has too many requests at the moment. Try again in a minute or pick another model in Settings. |
| Gemini `404 ... is not found`                               | The model does not exist for your key. Check `GEMINI_MODEL`.                                            |
| The API cannot reach Obsidian                               | Start Obsidian with the Local REST API plugin on and check `OBSIDIAN_URL` and `OBSIDIAN_API_KEY`.       |
| `prisma generate` cannot reach the database                 | Start it with `npm run db:up` and build again.                                                          |
| The API behaves like the old code after a change            | Run `npm run build` and restart the API.                                                                |

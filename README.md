## AI Skill Coach – LightPanda + Redis + Claude Edition

This version of the project wires the backend to **real APIs**:

- **LightPanda Headless Browser** – to search/scrape web content about a skill
- **Redis** – to cache synthesized ideal technique specs
- **Anthropic Claude** – to synthesize ideal technique and evaluate performance

Nothing about the ideal technique or scoring is hard-coded; everything flows through these services.

### 1. Environment variables / API keys you must provide

Please create a `.env` file in the project root with the following keys:

```bash
# Server
PORT=4000

# Redis
REDIS_URL=redis://localhost:6379

# LightPanda
LIGHTPANDA_BASE_URL=https://api.lightpanda.ai
LIGHTPANDA_API_KEY=YOUR_LIGHTPANDA_API_KEY_HERE

# Claude / Anthropic
ANTHROPIC_API_KEY=YOUR_ANTHROPIC_API_KEY_HERE
CLAUDE_MODEL=claude-3-5-sonnet-20241022
```

#### I need from you

- **LightPanda API key** to use with `LIGHTPANDA_API_KEY`
- **Redis connection URL** for `REDIS_URL` (or confirm you have a local Redis on `localhost:6379`)
- **Anthropic Claude API key** for `ANTHROPIC_API_KEY`

You can paste redacted versions here if you want me to double‑check the `.env` format, but keep the real values private in your local environment.

### 2. How the pipeline works (no hard-coding)

1. **Frontend** (`frontend/`)
   - Sends `POST /api/coach/session` with:

     ```json
     {
       "skill": "push ups",
       "performanceNotes": "Optional notes for context"
     }
     ```

2. **Ideal technique discovery** (`server/services/idealTechniqueService.js`)
   - Checks Redis (`redisClient.js`) for `ideal-technique:{normalized-skill}`.
   - On cache miss:
     - Calls **LightPanda** via `lightpandaClient.js`:
       - Endpoint: `${LIGHTPANDA_BASE_URL}/v1/headless/search-and-scrape`
       - Body includes a query like `"how to perform ideal technique for ${skill}"`, `maxPages`, etc.
       - Aggregates scraped page content into a text corpus.
     - Calls **Claude** via `claudeClient.js` with that corpus:
       - System prompt instructs Claude to output a JSON object:
         - `title`, `skillCategory`, and an array of `cues[]` (each with `id`, `name`, `description`, `visualIndicators[]`).
     - Stores the resulting JSON in Redis with a 24h TTL.

3. **Evaluation** (`server/services/evaluationService.js`)
   - Receives:
     - `skill`
     - `idealTechnique` (from previous step)
     - `performanceNotes`
     - `videoContext` (placeholder object for now)
   - Sends all of this to **Claude** with a structured system prompt asking for:
     - `overallScore` (0–100)
     - `criteriaScores[]` (per cue; each has id, criterion, score, comment, microAction)
     - `strengths[]`
     - `improvements[]`
     - `coachingScript` (spoken-style summary)
   - The shape is fully model-driven; there are no baked-in scores or canned comments.

4. **Response to frontend**

   - `/api/coach/session` returns:

     ```json
     {
       "skill": "push ups",
       "idealTechnique": { ... },
       "evaluation": { ... }
     }
     ```

   - The frontend renders:
     - Ideal technique checklist from `idealTechnique.cues`.
     - Score ring + per-criterion chips from `evaluation`.
     - Strengths, improvements, and coach summary.

### 3. Running locally

1. Install dependencies:

   ```bash
   cd "/Users/suryakannan/Desktop/Production Agent Hackathon"
   npm install
   ```

2. Create `.env` with the variables listed above (fill in your keys/URLs).

3. Start the server:

   ```bash
   npm start
   ```

4. Open the UI:

   - Go to `http://localhost:4000` in your browser.

### 4. Notes

- The LightPanda endpoint path/body may need to be adjusted to match your account’s exact API surface; the code is structured so you can tweak it inside `lightpandaClient.js` without touching the rest of the system.
- The Claude prompts are designed for `response_format: { type: "json_object" }` and will throw if the API key is missing or invalid.
- Redis is used only as a JSON cache; if you prefer, you can point `REDIS_URL` at a managed Redis instance.

## AI Skill Coach – Hackathon Prototype

This project is a **generalized AI skill coach** designed to help users improve any **visually verifiable skill** – from push-up form to basketball shooting to job interview body language.

The prototype simulates the full loop you described:

- **Ideal technique discovery**: A `LightPanda`-style layer (stubbed here) that would search the web and normalize ideal technique cues per skill, cached via a Redis-style client.
- **AI evaluation**: A `Claude`-style layer (implemented as a deterministic heuristic for now) that scores the user’s attempt against those cues and generates a coaching narrative.
- **Voice/agent UX ready**: The API returns structured feedback that can be read by a voice agent or any multimodal front-end.

### 1. Tech stack

- **Backend**: Node.js + Express
  - `server/index.js` – HTTP API + static hosting for the frontend
  - `server/services/idealTechniqueService.js` – “LightPanda + web search” stub, with Redis-style caching
  - `server/services/evaluationService.js` – “Claude evaluation + feedback synthesis” stub
  - `server/services/redisClient.js` – In-memory Redis-like client (Promise-based API, easy to swap for real Redis)
- **Frontend**: Vanilla HTML/CSS/JS, no build step
  - `frontend/index.html` – Single-page UI
  - `frontend/styles.css` – Custom gradient/glassmorphism UI styling
  - `frontend/app.js` – Calls the backend and renders technique + scoring + coaching

### 2. Running the project

1. **Install dependencies**

   ```bash
   cd "/Users/suryakannan/Desktop/Production Agent Hackathon"
   npm install
   ```

2. **Start the backend (serves the frontend too)**

   ```bash
   npm start
   ```

   The server runs on `http://localhost:4000`.

3. **Open the UI**

   Go to `http://localhost:4000` in your browser.

### 3. How the flow works

1. **User input (frontend)**
   - User types a **skill** (e.g., “push ups”, “basketball shooting”, “job interview body language”).
   - Optionally adds **performance notes** (how it felt, where they struggle, etc.).
   - In a production system, the video area would stream camera or capture uploads; here it’s a designed placeholder.

2. **Ideal technique retrieval (backend)**
   - Frontend calls:

     ```http
     POST /api/coach/session
     Content-Type: application/json

     {
       "skill": "push ups",
       "performanceNotes": "Felt my hips sag a bit on the last few reps."
     }
     ```

   - `idealTechniqueService`:
     - Normalizes the skill name.
     - Checks Redis (`redisClient`) for cached criteria.
     - If not found:
       - Uses curated templates for a few common skills (`push ups`, `basketball shooting`, `job interview`).
       - Falls back to a generic “ideal technique for X” description for arbitrary skills.
     - Stores the result via the Redis-style client (so a real Redis client can drop in later).

3. **Evaluation + coaching (backend)**
   - `evaluationService`:
     - Takes the `skill`, `idealTechnique`, and `performanceNotes`.
     - Produces:
       - `overallScore` (0–100)
       - `criteriaScores` per cue (each with score, comment, and micro-action)
       - `strengths` and `improvements` lists
       - `coachingScript`: a human-readable summary suitable for a voice agent

4. **Rendering feedback (frontend)**
   - The UI shows:
     - **Overall score ring**
     - **Ideal technique checklist** (cues + visual indicators)
     - **Score breakdown** (per-criterion chips with Strong / Developing / Opportunity labels)
     - **Strengths and high-leverage improvements**
     - **Coach summary** paragraph

### 4. Where to plug in real components

- **LightPanda headless browser / web search**
  - Replace the curated/generic logic in:
    - `server/services/idealTechniqueService.js`
  - Use the existing async `getOrCreateIdealTechnique(skill)` signature.

- **Redis**
  - Swap `server/services/redisClient.js` with a real Redis client (e.g., `ioredis` or `redis`).
  - Keep the `get(key)`, `set(key, value)`, `del(key)` async shape.

- **Claude / video analysis**
  - Replace the heuristic logic in:
    - `server/services/evaluationService.js`
  - Extend the `/api/coach/session` payload to include:
    - `videoUrl` or `frameFeatures` / pose landmarks.
  - Use those features plus ideal technique cues to compute scores and narrative coaching.

- **Voice agent**
  - Consume the `coachingScript` + `criteriaScores` from `/api/coach/session`.
  - You can easily serialize this into SSML or feed into a voice agent pipeline.

### 5. API contract (for other clients)

**POST** `/api/coach/session`

- **Request body**

  ```json
  {
    "skill": "push ups",
    "performanceNotes": "Felt my hips sag on the last few reps.",
    "videoUrl": null,
    "metadata": {}
  }
  ```

- **Response body (shape)**

  ```json
  {
    "skill": "push ups",
    "idealTechnique": {
      "title": "Ideal Push-Up Technique",
      "skillCategory": "fitness",
      "cues": [
        {
          "id": "body-line",
          "name": "Straight body line",
          "description": "Head, shoulders, hips, knees, and ankles form a straight line...",
          "visualIndicators": ["Core engaged", "Glutes squeezed", "Neck neutral (not craned up)"]
        }
      ]
    },
    "evaluation": {
      "overallScore": 82,
      "criteriaScores": [
        {
          "id": "body-line",
          "criterion": "Straight body line",
          "score": 88,
          "comment": "Your straight body line looks strong...",
          "microAction": "Pick one indicator..."
        }
      ],
      "strengths": ["Your straight body line is a clear strength."],
      "improvements": ["Improve your elbow path by: pick one indicator..."],
      "coachingScript": "For push ups, your current technique looks..."
    }
  }
  ```

This should give you a clean, demoable base for the hackathon, with clear seams to plug in LightPanda, Redis, Claude, and a voice agent. 



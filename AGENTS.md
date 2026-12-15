<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Game architecture
- Pure rules live in `src/lib/barRules.ts` (drinks, totals, share text) and `src/lib/answerEvaluator.ts` (answer scoring); content in `src/data/questions.ts` and `src/data/bartenders.ts`. None import React, three.js or audio; tests in `src/test/`. Why: rules stay testable without a browser.
- `barRules.judge` reaches scoring only through the async `AnswerEvaluator` type. Why: the dictionary can be swapped for a server-side AI judge without touching the game.
- `src/components/bar/` holds the UI and the scene; scene files only draw props, and one `useFrame` in `PubScene`'s `World` advances entrance walk, bartender, drink slide, effects and camera. Why: a single stepper keeps animation order predictable.
- All 3D is procedural box/cylinder/sphere geometry with `flatShading`; no model files. Why: the user asked for it.
- Sound goes through the `audio` singleton in `src/lib/audioManager.ts`; optional clips play only when listed in `public/sounds/manifest.json` (`pub_music.mp3`, `enter_bar.mp3`, `<weekday 0-6>_<drink kind>.mp3`). Why: requesting a missing file logs a console error.
- Dev only: `window.__bar.audio.peak()` returns the master output level. Why: sound can be measured where it cannot be heard.
- The game route is `ssr: false`. Why: WebGL cannot render on the server.

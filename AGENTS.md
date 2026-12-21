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

## Project rules

- Routing is TanStack Router (file routes in `src/routes`), not React Router: the stack is fixed.
- Data comes from the user's own Supabase project through the single client in `src/lib/supabase.ts` (URL and publishable key in `src/lib/config.ts`); the client is `null` until the key is set, so every caller handles that case.
- Table reads go through `readTable` in `src/lib/content.ts`, which maps loosely named columns (`<field>_ar` / `<field>_en` or a single `<field>`) and falls back to `src/lib/content-defaults.ts`: the real column names were not known when it was written.
- All visible text is bilingual via `usePrefs()` (`tr(ar, en)` for UI strings, `pick({ ar, en })` for content); never hard-code a single-language string in a component. Use logical Tailwind classes (`ms-`, `ps-`, `start-`, `text-start`) so RTL and LTR both work.
- Language and theme live in `src/lib/preferences.tsx` (localStorage, applied before paint by the boot script in `__root.tsx`); SSR always renders Arabic + dark.
- Who may read or change a row is decided in the database (grants + row-level security, `is_admin()` reading `user_roles`), never by a check in a page: `authenticated` is shared by clients and admins, so every new grant to it needs a matching admin-only or owner-only policy.
- The AI assistant runs in the site's own server route `/api/ai-chat` (`src/lib/ai-chat.server.ts`), called from `src/lib/assistant.ts` with the signed-in user's token; the model call goes straight to Google Gemini with the owner's `GEMINI_API_KEY` (`src/lib/ai-model.server.ts`; never Lovable AI: the owner refused it), actions run only after confirmation through `src/lib/ai-actions.server.ts` with the caller's own token and the daily limit is enforced there from `ai_settings` / `ai_user_limits`, never in the browser: new Supabase edge functions cannot be written from this project.

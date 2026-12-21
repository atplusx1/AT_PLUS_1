# Roadmap
- [x] Assistant calls Google Gemini directly with the owner's key; Lovable AI removed (needs GEMINI_API_KEY in the project's secrets before it answers)
- [x] Confirmed actions: client website request, support message, change request; admin request/project updates, client message, notification, knowledge entry (not yet checked in a browser)
- [x] Sign-up and sign-in inside the chat window; eye button on password fields (not yet checked in a browser)
- [ ] Owner adds GEMINI_API_KEY to the project's secrets (the copy in Supabase secrets cannot be read by the site)
- [ ] Admin "AI management" screen: daily limits for clients, admins and single users, model, prompt, on/off, action switches, usage, feedback, knowledge base (data layer in src/lib/ai-admin.ts is written; the screen waits on workspace credits)

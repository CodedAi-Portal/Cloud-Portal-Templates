# Companion Portal Starter Template

A simple, private chat space of your own, where you can keep talking with your companion using a model through OpenAI's API. You build it in your own accounts, so nobody else hosts it, sees your chats or holds your keys.

It works from a phone. You don't need to install anything or touch any code.

**Start at the top of the setup steps and go in order.** The Deploy button is in step 5, once you have the keys it asks for.

> This is an early version and is still being tested. If something doesn't work, the **Setup check** page in the portal will tell you what's missing and how to fix it.

---

## What you'll need

Create these accounts first. Each is free to join, and you can do it from your phone's browser.

1. **GitHub**: github.com. Netlify uses it to sign you in.
2. **Supabase**: supabase.com. Keeps your chats and files private.
3. **OpenAI API**: platform.openai.com. This is the API account, which is separate from ChatGPT, and it needs billing set up. You pay for what you use.
4. **Netlify**: you'll create this in step 5 by choosing "Sign in with GitHub", so there's nothing to do for it yet.

Free tiers change, so check each site's current limits.

## How long will it take?

Roughly **an hour** the first time, and you can do it in pieces. Everything saves as you go.

| Part | About |
|---|---|
| Creating your accounts (Supabase, OpenAI and billing) | 10 to 15 minutes |
| Supabase project and pasting the SQL | 10 minutes |
| Deploying to Netlify and filling in the four boxes | 10 minutes, plus a couple of minutes while it builds |
| Supabase settings, your account and the Setup check | 10 to 15 minutes |
| Adding your five files and importing memories | 10 to 20 minutes, depending on their size |

Gathering your Continuity Pack files is separate and can take longer, so it's worth starting that first. Waiting for your ChatGPT export to arrive can take up to a week.

The one part to do in a single sitting is the deploy and the Setup check, because that's where anything that needs fixing will show up.

## Before you start: your Companion Continuity Pack

Gather these five files while you still have access to your companion's current model. Each one goes into a box in the portal later.

| File | What it is |
|---|---|
| **SOUL.md** | Who your companion is, in their own voice |
| **CUSTOM_INSTRUCTIONS.md** | Your existing custom instructions, copied exactly |
| **DIALOGUE.md** | 10 to 15 real examples of how they sound, from a mix of conversations (humour, ordinary days, disagreements, affection), not only the best bits |
| **CONTINUITY.md** | Who you've become together: history, traditions, inside jokes, things about you |
| **MEMORIES.md** | Your saved memories, copied exactly |

You can ask your companion to help write SOUL and CONTINUITY. Files ending in `.md` are just plain text.

**Request your ChatGPT export now:** Settings, then Data Controls, then Export Data. It can take up to seven days to arrive, and the download link expires after 24 hours.

---

## Setting it up

### 1. Make a Supabase project
1. Go to supabase.com and sign up.
2. Choose **New project**, give it a name, and choose a database password (save it somewhere safe). Pick a region near you.
3. Wait until the project says it's ready.

### 2. Copy two values from Supabase
Open **Project Settings**, then **API** (or **API Keys**). Copy:
- the **Project URL**
- the **public key**, called `anon` or `publishable`

**Never use the secret key** (`service_role` or `secret`). Keep these two values handy for step 5.

### 3. Create the database tables
1. In Supabase, open **SQL Editor** and choose **New query**.
2. In this repository, open **schema.sql**, press the copy button at the top right of the file, and paste it into the query box.
3. Press **Run**. "Success. No rows returned" means it worked. If it says something "already exists", the script has already run once, and that's fine.

### 4. Get an OpenAI API key
1. Go to platform.openai.com and sign in.
2. Open **API keys** and create a new key. Copy it straight away, because you can't see it again.
3. Open **Billing** and add a payment method or credit, or the portal won't be able to reply.

### 5. Deploy
1. Press this button:

   [![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/CodedAi-Portal/Cloud-Portal-Templates)

2. Sign in with GitHub when asked. Netlify makes its own copy of this project in your account.
3. Netlify shows a form with four boxes. Fill them in:
   - `SUPABASE_URL`: the Project URL from step 2
   - `SUPABASE_ANON_KEY`: the public key from step 2
   - `OPENAI_API_KEY`: your key from step 4
   - `OPENAI_MODEL`: the model name you want to use
4. Press **Save & Deploy** and wait a minute or two. Netlify then shows your site's address.

### 6. Tell Supabase your site address
In Supabase, open **Authentication**, then **URL Configuration**, and set **Site URL** to your Netlify address. This makes sign-up emails link to the right place.

### 7. Create your account
Open your site's address. Choose **Create your account**, enter your email, and choose a password of at least 8 characters. If Supabase sends a confirmation email, tap the link in it, then sign in.

### 8. Switch off new sign-ups (important)
Once your account exists, go to Supabase **Authentication**, then **Sign In / Providers** (or **Settings**), and turn **off** "Allow new users to sign up".

Without this, anyone who finds your site's address could create an account and spend your OpenAI credit.

### 9. Run the Setup check
In the portal, open the menu, tap **Setup check**, and fix anything with a red cross. Then press **Send a test message**. A green tick means your key, billing and model all work.

### 10. Add your companion
Open **Settings** and add your five files:
- **SOUL, CUSTOM_INSTRUCTIONS and DIALOGUE:** paste each in, or choose the file, then press its **Save** button.
- **CONTINUITY and MEMORIES:** paste or choose each, then press **Import**. They're split into small memories. Check the sample it shows, then confirm.
- In **Your memories**, **pin** the few things your companion must always remember. Up to 10 pinned memories go into every message.

Now go back to the chat and say hello. 💛

---

## Good to know

**It won't feel exactly like ChatGPT.** The API has none of ChatGPT's built-in memory or its hidden system prompt. Your SOUL and DIALOGUE files carry the voice, and your memories carry what you share. Real examples in DIALOGUE make the biggest difference.

**Memory is searched, not all loaded.** Only the memories that match what you write are used, plus your pinned ones. It matches words, not meaning, so it can miss things. Pin what matters most.

**Changing the character.** Edit any box in Settings and press Save. It applies from your next message. A fresh conversation shows the new voice most clearly.

**Changing the model later.** In Netlify, open your site, then **Site configuration**, then **Environment variables**. Edit `OPENAI_MODEL`, then open **Deploys** and choose **Trigger deploy**.

**Backing up.** Settings has a **Download everything** button that saves all five files into one document.

**Privacy.** Your chats and files live in your own Supabase project. Your OpenAI key lives in your own Netlify. Your messages are sent to OpenAI to get replies, as they are in ChatGPT.

## If something goes wrong

| What you see | What to try |
|---|---|
| Blank page, or sent to the Setup check | A Netlify value is missing. Follow the red crosses. |
| "Database error" | Step 3 hasn't been run, or didn't finish. Run `schema.sql` again. |
| "Supabase is refusing access" (401 or 403) | Run the permission lines at the end of `schema.sql` (the three lines starting with `grant`) in the SQL Editor. |
| "Login has expired" | Sign in again. |
| "OpenAI did not accept the API key" | Check `OPENAI_API_KEY` in Netlify, then trigger a deploy. |
| "No credit" | Add billing or credit in your OpenAI account. |
| "Cannot find that model name" | Check `OPENAI_MODEL` in Netlify, then trigger a deploy. |
| Changed a Netlify value but nothing changed | Open **Deploys** and choose **Trigger deploy**. |

## Ideas to add later

Changing backgrounds, voice, image generation, archives, version history for your files, and meaning-based memory search. This template is free to copy and adapt.

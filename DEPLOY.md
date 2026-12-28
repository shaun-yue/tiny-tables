# Deploying Koala Times with Cloud Sync (Free Tier)

Koala Times works **100% offline/locally** out of the box, and includes ready-to-deploy **Cloudflare Pages Functions + KV** scaffolding so a student's profile can automatically sync across devices (laptop, iPad, phone) using a kid-friendly Sync Code like `KOALA-4829`.

---

## Option A: Deploy to Cloudflare Pages (Recommended — $0 Free Tier)

### 1. Push this folder to GitHub
Create a new GitHub repo and push the files in this folder (`index.html`, `styles.css`, `js/`, `functions/`, `wrangler.toml`).

### 2. Create a Cloudflare Pages project
1. Sign in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) (free account, no credit card needed).
2. Go to **Workers & Pages → Create → Pages → Connect to Git**.
3. Pick your repository.
4. Leave **Build command** blank and **Build output directory** as `/` (or `.`).
5. Click **Save and Deploy**.

### 3. Attach the Free KV Namespace for Sync Codes
1. In Cloudflare Dashboard, go to **Storage & Databases → KV → Create a namespace** and name it `TIMESTABLES_KV`.
2. Open your Pages project → **Settings → Bindings → Add → KV namespace**:
   - **Variable name:** `TIMESTABLES_KV`
   - **KV namespace:** select `TIMESTABLES_KV`
3. Trigger a quick redeploy (**Deployments → Retry deployment**).

That's it! `/api/sync/:code` is now live on your site.

### 4. How the Student Uses Sync
- **On Device 1 (e.g., laptop):** Go to **Progress → ☁️ Cloud Sync** and click **Create Sync Code** (e.g., `KOALA-4829`).
- **On Device 2 (e.g., iPad):** Open the site, click the profile pill (or **Progress → ☁️ Cloud Sync**), click **Load with Sync Code**, and type `KOALA-4829`.
- From then on, every completed drill and unlocked buddy automatically syncs between devices!

---

## Testing Cloud Sync Locally

Instead of `python3 -m http.server`, you can test the `/api/sync/:code` endpoint locally with Wrangler:

```bash
npx wrangler pages dev . --kv TIMESTABLES_KV
```

---

## Prefer Google Cloud / Firebase Instead?

If you'd rather host on **Firebase Hosting + Firestore** (Spark Free Tier), you only need to swap the `fetch()` calls inside [`js/sync.js`](js/sync.js) to read/write the `profiles/{code}` document in Firestore — all the UI and auto-sync hooks in `js/app.js` stay the same!

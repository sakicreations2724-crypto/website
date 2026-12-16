# SAKI boutique

Responsive SAKI storefront with the supplied intro video and logo, a Node/Express API, MongoDB models, bcrypt based admin login, Cloudinary upload endpoints, and WhatsApp order handoff.

## Start locally

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env`. For the local preview, you can leave MongoDB and Cloudinary settings blank; the API then uses a small JSON development store at `server/data.json`.
3. Run `npm install`, then `npm run dev`.
4. Open `http://localhost:5173`. The intro runs on each full page load or refresh and does not replay during internal navigation; it uses `public/SAKI brand intro (2).mp4`.
5. Development admin access: `admin@1113` / `admin1234`. Change `ADMIN_PASSWORD` and `JWT_SECRET` before production. The password is bcrypt hashed on the server and is never sent to the client.

## Connect services

### Where the files live

```text
.env                         Your local private settings (create from .env.example)
.env.example                 Safe template; no real credentials
server/
  config/env.js              Loads and validates environment settings
  database/
    connection.js            MongoDB connection
    models.js                MongoDB collections and schemas
  services/cloudinary.js     Cloudinary setup and image operations
  index.js                   Express API and routes
```

The real `.env` file belongs in the project root and is ignored by Git. Copy `.env.example` to `.env` and add your values there. Do not put credentials into `server/config`, frontend files, or any `VITE_` variable.

### MongoDB

Create a MongoDB Atlas database and paste its connection string into `MONGODB_URI` in `.env`. On startup the server creates the SAKI collections, inserts starter catalog items when the catalog is empty, and creates the first admin if no account exists for `ADMIN_EMAIL`. The admin can change the password later in the panel’s Settings tab.

### Cloudinary

Copy the Cloud Name, API Key, and API Secret from the Cloudinary Console into the three `CLOUDINARY_*` fields in `.env`. The admin Product Images section uses Cloudinary to upload and remove product images. Keep the API Secret on the server only.

Deleting a product or one of its images removes its MongoDB references and deletes its Cloudinary asset when no other product or collection uses it. Failed Cloudinary deletions are queued and retried. Collection image replacements and removals use the same cleanup flow. The admin Settings tab stores the contact email, WhatsApp destination, and Instagram handle in MongoDB; the Contact page links to WhatsApp without printing the number.

### Deploy to Netlify

The Netlify setup serves the Vite build from Netlify's CDN and runs the existing Express API as a small Netlify Server. The server entry is `netlify/server/index.mjs`; Netlify Server requires Node.js 24 or newer. SPA page routes are rewritten to the static `index.html`, while `/api/*` continues to reach Express.

1. Create a Netlify site and choose the Free plan. The Netlify Free plan has a 300-credit monthly limit; usage is visible in the Netlify dashboard.
2. In **Site configuration → Environment variables**, add `NODE_ENV=production`, `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. Set `CLIENT_ORIGIN` to the site's HTTPS URL if needed. Use a new strong admin password and a random JWT secret of at least 32 characters. Never upload `.env` or put secrets in `VITE_` variables.
3. Deploy the project with Netlify CLI 27.17.0 or newer (`npx netlify-cli login`, `npx netlify-cli link`, then `npx netlify-cli deploy --build --prod`). The CLI opens a browser to authorize your Netlify account. Alternatively, connect a Git repository in Netlify and let it run `npm run build` with `dist` as the publish directory.
4. Confirm the deployed site's storefront, `/api/health`, admin login, MongoDB connection, and a Cloudinary image upload. Production admin cookies are secure, HTTP-only, and SameSite strict. The admin Connections tab shows whether MongoDB and Cloudinary are configured.

The server scales down after five minutes without requests. Its Cloudinary deletion retry behavior is the same as in the existing Express deployment.

The project retains your previous `SAKI brand intro.mp4` as a backup. The landing page uses your replacement video, `public/SAKI brand intro (2).mp4`.

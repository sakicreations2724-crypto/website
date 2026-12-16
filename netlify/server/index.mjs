import { app, boot } from "../../server/index.js";

// Netlify serves built assets from its CDN first. The server handles API routes
// and the Express SPA fallback for routes without a static file.
await boot();
app.listen(process.env.PORT || 3000);

export const config = {
  region: "fra",
  size: "small",
};

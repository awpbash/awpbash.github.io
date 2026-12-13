# Public product scorecard

The portfolio and Labs share Vercel project `webpage`. Its host-specific rule rewrites the root of `labs.junwei.ng` to `/labs`. The scorecard is an independent Vercel project named `junwei-scorecard`. Deploy this directory separately with `vercel deploy --prod` after running `npm ci`, `npm test` and `npm run build`.

Each site has Vercel Web Analytics. The public report imports only daily totals from the portfolio's production analytics through 12 December 2026. The original Fun stuff gallery and its experiments count toward Labs. The three standalone products have no earlier coverage. The first day of collection on 13 December is partial.

For later dates, a first-party POST sends only the view category. The origin identifies the product. Counters store a pair of integers per product and UTC date, total views and the subset that opened content. They do not measure unique visitors. The reporting logic excludes the current day. Automated traffic, tracking preferences and script blocking can cause differences from Vercel Web Analytics.

The Vercel Cron Job calls `/api/refresh` daily in the 01:00 UTC hour. The function reads the private daily totals and publishes a rolling 56-day aggregate. The browser requests `/api/summary` and can fall back to the dated historical snapshot when offline. Keep `CRON_SECRET` and the private Vercel Blob connection in the scorecard production environment. No personal Vercel access token is used.

Check Vercel Blob operation usage if traffic grows. The collector normally uses one read and one conditional write per measured view. The Hobby allowance is shared across the team. A counter database is a better choice at higher volume.

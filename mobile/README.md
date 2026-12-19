# Fine Photos

Native Expo SDK 58 app for the existing Fine Photo Gen service, following the Legendary Picks mobile layout (standalone npm package, index.js, React Native and safe areas). The app identifiers in app.json are provisional.

## Run

Use Node 22.13+ from mobile/. Run `npm ci` and put the HTTPS origin of the Next.js deployment in `.env.local` as `EXPO_PUBLIC_API_URL=https://YOUR_HOST` without /api. Use `npm start` with an SDK 58 client, `npm run ios` or `npm run android`. Leave the URL unset for offline browsing, camera import and local image tools. No service credentials belong in this bundle.

## Screens

| Web area | Phone entry |
| --- | --- |
| Home, generate, edit and video | Create, with three modes, template carousel, format and model controls, camera and photo picker |
| Inspiration | Explorer, category filters and prompt remix |
| Gallery | Gallery, photos and videos, filters, layouts, selection, metadata, playback, sharing, edit and animate |
| Login, registration | Sign in from Create or Account, with a link to Sign up |
| Dashboard, analytics and billing | Account overview, Analytics and Billing |
| Models, new model and detail | Account → Models, New model and individual rows |
| Training list and detail | Account → Training and individual jobs |
| Settings | Profile, Password, Notifications, account summary and deletion support |
| Admin | Account → Admin for admin sessions |
| Legal | Account → Legal, all five policies. Run python3 sync-legal.py when the site copy changes. |

The three developer-only web test routes are excluded. The gallery uses the server's history. Explorer uses bundled examples. AI presets fill the edit prompt and require submission. Square crop, flip, rotation and undo run locally. Video supports text or still input, generation status and playback controls. It has no multi-clip editing or re-encoding. The generation model and plan catalog is synchronized from the web source via `node sync-catalog.mjs` (Node 22.13+). Unsupported video reference-media models and deprecated models are excluded. Credit estimates follow repository defaults and can differ under server overrides.

## Integration boundaries

Credentials go to NextAuth with CSRF and the native cookie jar. The standalone login API does not set a session. Billing opens existing Stripe sessions externally. Verify portal and checkout return URLs and store payment requirements before distribution. Profile and password updates use authenticated routes; email changes require the current password. Notification preferences are stored in the existing JSON field; delivery logic is not connected to those preferences. Account export includes photo/video and model metadata, not media binaries. Self-service account deletion remains unavailable and offers support contact. Gallery video removal deletes the history record, not the storage object. The shared web API changes must be deployed with the mobile app; no schema migration is required.

## Checks

Run `npm test`, `npm run check:deps` and `npx expo export --platform all`. To repeat the phone-sized browser smoke test with intercepted API calls, run the following from mobile/ and then run `node tests/screens.cjs` in another shell. CHROMIUM_PATH can point to an installed Chromium.

```sh
npx playwright install chromium
EXPO_PUBLIC_API_URL=https://test.invalid npx expo export -p web --output-dir dist-test
python3 -m http.server 8190 --bind 127.0.0.1 --directory dist-test
```

Verify on iOS and Android against staging before release. Check session restoration and logout, denied permissions, image orientation, model uploads, credit deductions and failure paths, actual video playback, share-sheet downloads, and Stripe test checkout with a refreshed balance. Bundle exports and mocked browser tests do not establish these results. From the repository root, run `npx jest src/app/api/gallery/__tests__/mobile-parity.test.js --runInBand` for gallery route tests with a mocked database. Native in-app purchases, multi-clip editing, full web inspiration/demo coverage, bulk media export, complete model and training administration, and coordinated account deletion are not implemented.

## Branding and appearance

The header logo comes from the web app's public/favicon-transparent.png. The icon, Android adaptive foreground and native splash use the same artwork in assets/brand. The splash uses a dark background. The app opens in dark mode by default and remembers the theme selected with the sun or moon button. The light palette follows the web app's light surface and text colors and FineGen cyan accent.

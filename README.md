# Terminal Forex

Terminal Forex personnel et gratuit : calendrier économique, banques centrales et news pour EUR, USD, GBP, CHF, AUD, CAD et NZD, filtrables par devise.

- `index.html` : l'application (page unique, marche sur Mac et iPhone).
- `scripts/fetch.mjs` : le robot qui récupère les données gratuites (ForexFactory, FXStreet, flux des banques centrales) et écrit `data/data.json`.
- `.github/workflows/update.yml` : lance le robot toutes les 15 minutes via GitHub Actions.
- `data/history.json` : historique des publications, utilisé pour estimer la fourchette et le % de surprise.

Sur iPhone : ouvrir le site dans Safari, Partager, « Sur l'écran d'accueil ».

# Legis Expo app

- Keep the app focused on legal documents, document templates, and Legis account features.
- Put Expo Router screens in `app/`, API calls in `services/`, and shared screen elements in `components/`.
- Follow the visual reference with Outfit typography, muted forest green, soft olive accents, rounded cards, and generous spacing.
- Keep screens compatible with light and dark themes using `useAppTheme`.
- Store Legis assets and design tokens in `@base/`; use `@neup/` only for shared Neup modules.
- Use lowercase `slug--uuid` route values when a record has both a slug and an id.
- Keep a loading skeleton beside each screen that loads remote content.

---
'@storybook-community/storybook-dark-mode': patch
---

Fix the toggle notifying observers twice per click.
When no story set the `darkMode` parameter, each toggle emitted the `DARK_MODE` event twice and wrote the light/dark class on the class target twice,
so `useDarkMode`, channel listeners, and `MutationObserver`s on the class all fired a second time.

# Dungeons and Helpers

**Dungeons and Helpers** is a helper app for Dungeons & Dragons Dungeon Masters (DMs).
It keeps sessions, notes, players, NPCs, encounters and dice rolls in one place.

Version: **0.0.1**

## Features

- **Sessions and Notes** with `@name` links to NPCs
- **Players** with draggable character cards
- **NPCs** in folders, including a permanent BigBad folder
- **Encounters** with your own monsters, initiative and HP tracking
- **Dice** from d4 to d20 with a 3D roll animation
- Warm, rustic theme with a calligraphic font; desktop and mobile layout

## Run it

Keep the folders together and open `index.html` in a browser. Data is saved in that browser only.

## Project structure

```
index.html        page markup
css/base.css      layout and components
css/theme.css     colors and fonts
css/mobile.css    phone layout
js/config.js      Supabase settings
js/core.js        helpers and saving
js/templates.js   dialogs and cards
js/dice.js        3D dice
js/views.js       tabs and rendering
js/mentions.js    @name links to NPCs
js/actions.js     button and form actions
js/dragdrop.js    drag and drop
js/ui.js          theme, layout, menu
js/auth.js        login and admin approval
```

## Accounts and hosting (optional)

To add login and admin approval, create a Supabase project and fill in `URL_` and `KEY` in `js/config.js`.
Use only the publishable (anon) key. **Never commit a `secret` or `service_role` key.**

## Built with

HTML, CSS and vanilla JavaScript, no build step. Supabase (optional).

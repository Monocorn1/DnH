# Dungeons and Helpers

**Dungeons and Helpers** is a helper app for Dungeons & Dragons Dungeon Masters (DMs).
It keeps sessions, notes, players, NPCs, encounters and dice rolls in one place.

Version: **0.0.2**

## Features

- **Sessions and Notes** with `@name` links to NPCs; notes can go in folders
- **Players** with draggable character cards
- **NPCs** in folders, including a permanent BigBad folder
- **Monster list** from Open5e, by challenge rating or name search, which fills in the card for you (needs internet)
- **Full monster stat blocks**: abilities, traits, actions, reactions and legendary actions, with click-to-roll attacks, damage and saving throws
- **Encounters** with your own monsters, HP tracking and a turn order sorted by initiative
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
css/statblock.css monster stat block
css/desktop.css   wide desktop layout
js/config.js      Supabase settings
js/core.js        helpers and saving
js/templates.js   dialogs and cards
js/statblock.js   monster stat block and editor
js/dice.js        3D dice
js/views.js       tabs and rendering
js/mentions.js    @name links to NPCs
js/bestiary.js    monster list (Open5e)
js/actions.js     button and form actions
js/dragdrop.js    drag and drop
js/ui.js          theme, layout, menu
js/auth.js        login and admin approval
```

## Accounts and hosting (optional)

To add login and admin approval, create a Supabase project and fill in `URL_` and `KEY` in `js/config.js`.
Use only the publishable (anon) key. **Never commit a `secret` or `service_role` key.**

## Monster data

The monster list uses the free [Open5e](https://open5e.com) API. It includes material from the System Reference
Documents 5.1 and 5.2 by Wizards of the Coast LLC, licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode) and reformatted for this app.
Under "All books", other publishers' monsters come under their own open licenses, listed on Open5e.
This project is not affiliated with Wizards of the Coast.

## Built with

HTML, CSS and vanilla JavaScript, no build step. Supabase (optional).

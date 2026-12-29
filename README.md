# Dungeons and Helpers

**Dungeons and Helpers** is a helper app for Dungeons & Dragons Dungeon Masters (DMs).
It keeps sessions, notes, players, NPCs, encounters and dice rolls in one place.

Version: **0.0.6.1**

Rules: **D&D 5e, 2024 edition**. Monsters from the 2014 rules can still be picked in the Monster list.

## Features

- **Campaigns**: run several side by side, each with its own sessions, notes, NPCs, monsters, battle and players
- **Sessions and Notes** with `@name` links to NPCs and players' characters; notes can go in folders
- **Players**: your players' characters, live through accounts or imported from files; add the party to a battle with one tap
- **Player page**: several characters each with a sheet, combat, spells and slots, items, notes and the NPCs they have met
- **NPCs** in folders, including a permanent BigBad folder
- **Monster list** from Open5e, by challenge rating or name search, which fills in the card for you (needs internet)
- **Full monster stat blocks**: abilities, traits, actions, reactions and legendary actions, with click-to-roll attacks, damage and saving throws
- **Encounters** with your own monsters, HP tracking and a turn order sorted by initiative
- **Compendium** to look up spells, items and conditions (needs internet), and to add custom items and spells that your players can find
- **Dice** from d4 to d20 with a 3D roll animation
- **Options** on both pages: text size, three fonts and four color themes, saved per device
- Desktop and mobile layout

## Run it

Unzip and keep the folders together. The DM opens `index.html`, players open `player.html`.
Without accounts everything is saved in that browser only. A player exports a character to a file on the
Characters screen; the DM imports it on the Players tab. Importing a newer file of the same character updates it.

## Install it as an app

On the hosted site, open the page and tap **Install the app** at the bottom. On Android and in Chrome or Edge on a computer
the browser asks and adds it to the home screen; on iPhone and in Firefox for Android the button shows the steps.
Installed apps update by themselves and open without internet; accounts, invites and searches still need it.
This needs the hosted site, not the unzipped files.

## Project structure

```
index.html        DM page
player.html       player page
*.webmanifest     app name and icons for installing
sw.js             lets the installed app open offline
icons/            app icon
js/install.js     Install the app button
css/base.css      layout and components
css/theme.css     colors and fonts
css/mobile.css    phone layout
css/statblock.css monster stat block
css/desktop.css   wide desktop layout
css/sheet.css     character sheet, phone first
css/panels.css    panels inside the tabs, matching the tab bar
css/options.css   Options tab
js/config.js      address used in invite links; no server details
js/core.js        helpers and saving
js/templates.js   dialogs and cards
js/statblock.js   monster stat block and editor
js/dice.js        3D dice
js/views.js       tabs and rendering
js/mentions.js    @name links to NPCs and characters
js/mates.js       the other characters in a player's campaign
js/look.js        applies the saved text size, font and theme
js/options.js     Options tab
js/bestiary.js    monster list (Open5e)
js/actions.js     button and form actions
js/dragdrop.js    drag and drop
js/layout.js      theme and desktop/mobile layout
js/ui.js          menu
js/sheet.js       character sheet
js/combat.js      player combat tab and spell slots
js/spells.js      player spells and slots
js/party.js       players' characters in the DM app
css/party.css
js/custom.js      DM's custom items and spells
js/campaigns.js   DM campaigns: switching, copying cards
css/campaigns.css
js/compendium.js  DM search for spells, items and conditions
css/compendium.css
js/lookup.js      spell and item search (Open5e)
js/items.js       player item list
js/gear.js        equipped weapons, armor and shields on the character sheet
js/feats.js       feats on the character sheet
js/levelup.js     level up window for players
js/rest.js        short rest for players
js/people.js      NPCs a player keeps track of
js/player.js      player page: characters and tabs
js/auth.js        login, invites, approval and offline use
```

For a new version, change `?v=` after the css and js files in both HTML pages, so browsers never mix old and new files.

## Accounts (optional)

Out of the box the app runs offline and knows no server. With your own [Supabase](https://supabase.com) project,
players log in from their own devices and the DM sees their characters live.

1. In a new Supabase project, run `supabase/setup.sql` once in the SQL Editor.
2. Under Authentication, add your own account and turn off "Confirm email". In the `profiles` table set
   `is_admin` and `approved` to true for it.
3. In the app, open the DM page, choose **Connect with a link**, then "I'm a DM with my own Supabase project",
   and enter the project URL and the publishable key. They stay in your browser.
4. Create a campaign, then on its **Users** tab create an invite for each player and send the link privately. A link
   works for one player, for that campaign, for 7 days; someone who already has an account just logs in with it. You
   still approve every player, separately for each campaign.

Coming from 0.0.3? Run `supabase/upgrade-0.0.4.sql` once instead of `setup.sql`. Your existing data and players become
the first campaign when you log in. Coming from 0.0.4 or 0.0.5, or right after that upgrade, run
`supabase/upgrade-0.0.6.sql` once so players can link each other.

Nobody can register without an invite; the database enforces it. Never use a secret key in the app, and never
commit a server address or key to this repository.

## Monster, spell and item data

Monsters, spells and items come from the free [Open5e](https://open5e.com) API, conditions from the [D&D 5e API](https://www.dnd5eapi.co). It includes material from the System Reference
Documents 5.1 and 5.2 by Wizards of the Coast LLC, licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode) and reformatted for this app.
Under "All books", other publishers' monsters come under their own open licenses, listed on Open5e.
This project is not affiliated with Wizards of the Coast.

## Built with

HTML, CSS and vanilla JavaScript, no build step. Supabase (optional).

# Changelog

## 0.0.4 - 2026-12-27

- Several campaigns: create, rename, open and delete them on the first screen; each keeps its own sessions, notes, NPCs, monsters, battle and players, with or without accounts
- Invites and approval belong to one campaign, and a player with an account can join another one with a new link
- Each character plays in one campaign, chosen by the player; the DM sees only that campaign's characters
- Custom items and spells: the DM makes them on the Compendium tab, and players find them in Find items and Find spells, only in that campaign
- Copy to campaign for NPCs, monsters, and custom items and spells
- Everything from 0.0.3 becomes the first campaign; servers need `supabase/upgrade-0.0.4.sql`

## 0.0.3 - 2026-12-26

- Private invites: the app holds no server details; the DM sends each player a single-use link, and nobody can register without one
- Offline use without an account, the default until a private link connects the app; players export characters to a file and the DM imports them
- The Players tab now shows the real characters of approved players, read only and refreshed live; hand-made player cards are gone
- Encounters: Add party brings those characters in, and their HP and AC follow the player's sheet
- Accounts: log in as a player or as the DM; the DM approves or denies players on the Users tab; data follows the account across devices
- Compendium tab for the DM: search spells, items and conditions
- Separate page for players, `player.html`: the same Notes as the DM, a Character sheet that works out modifiers, saves, skills, and AC. Combat has HP, attack and damage rolls, spellcasting, and spells listed with their slots; spells are found by class through the D&D 5e API, items through Open5e, and both can be edited; Items has an item list with weight, equipped and attunement, plus currency
- On phones the tab menu stays on screen while scrolling
- Players can keep several characters: create, open and delete them on the first screen; each has its own sheet, spells, items and notes
- Class and race are picked from lists, and number fields only take numbers
- Long rest on the Character sheet restores HP and spell slots
- Switching tabs starts at the top of the page
- Drag NPCs, monsters and notes with a finger on phones: hold, then drag; the page scrolls by itself near the top and bottom edge

## 0.0.2 - 2026-12-26

- Full stat blocks for monsters, in the same layout for viewing, editing, creating and combat; click an attack, damage or saving throw to roll it
- Monster list from Open5e: browse by challenge rating or search by name, and add monsters as ready-made cards
- Combatants line up by initiative on their own; "Sort by initiative" is gone
- Start battle: enter the players' initiative, then the battle starts in initiative order and Next turn appears; End battle clears the screen after asking
- Wider desktop layout; monsters and battle sit side by side on large screens
- Folders for notes, with drag and drop
- Clearer cards in the BigBad folder
- Removed the "Add minion" button; drag an NPC there or pick the folder in its card

## 0.0.1 - 2026-12-26

- First version

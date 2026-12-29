# Changelog

## 0.0.6.1 - 2026-12-29

- On phones and tablets, Enter in notes and other multi-line fields starts a new line; use the Save button to save. On computers nothing changes

## 0.0.6 - 2026-12-28

- Options tab on both pages: text size from 80% to 170%, three fonts (Fantasy, Book, Fountain pen) and four themes (Tavern, Red wine, Old forest, Night watch), saved per device
- Text is smaller by default; make it larger in Options
- On computers the tabs are a bar with icons, like on phones, spaced by groups, and everything inside the tabs now matches it
- On phones the player's bar has Sheet, Combat, Items and More, with the rest under More
- `@name` links now reach players' characters too, in Notes, Sessions and NPC descriptions: the DM opens the character sheet, a player sees a small card with name, level, species and class
- Death saves appear only at 0 HP and clear as soon as the character has HP again
- Short rest and Long rest side by side, New note and New folder in one row on phones, Edit buttons lined up, and a bin instead of the wide Delete button on the Players tab
- The link to the other page and Log out are only on the Characters and Campaigns screens
- Servers need `supabase/upgrade-0.0.6.sql` for players to link each other; it adds one function and changes no data, and without it everything else works

## 0.0.5 - 2026-12-28

- No database change: servers on 0.0.4 keep working as they are
- New header with the spellbook icon on both pages
- NPCs tab on the player page: keep track of the people your character meets, with attitude, notes and folders, and link them in Notes with `@name`; it is private and separate from the DM's NPCs
- Users is the last tab on the DM page
- On phones the tabs are a bar across the bottom of the screen, with More for the rest on the DM page
- Install the app: an icon, a home screen shortcut on phones and computers, and opening without internet
- Find spells, Find items and the Compendium use the 2024 rules (SRD 5.2) from Open5e, with weapon mastery on weapons
- Spells and items added earlier under the 2014 rules stay as they are; Find spells and Find items offer "Update to 2024" for them
- The character sheet follows the 2024 rules: number of prepared spells by class table, spell slots for paladins and rangers from level 1, and a long rest that restores all hit dice
- Weapons have a Mastery field, explained on the Combat tab; Race is now Species with the 2024 list, and Inspiration is Heroic Inspiration
- Custom spells can be filled in by pasting the text from your book, grow with higher slots, and can be limited to chosen classes
- Equipped armor and shields count toward Armor class, and equipped weapons appear under Weapons and Attacks with their attack bonus and damage worked out
- Feats on the character sheet: find the 2024 ones from Open5e or add your own; Alert, Defense and Archery count toward Initiative, Armor class and ranged attacks
- Level up on the character sheet: roll or take the average for hit points, see what the class gives at that level, choose a subclass, ability scores or a feat, and add new spells; the whole level up can be undone before you leave it
- Level up with a subclass from a paid book: write its features yourself, also for later levels, and they show up when you reach them
- Find spells, Find items and Find feats remember the last list each character used, show the full description before you add something, and let you remove what you already have
- Short rest on the character sheet: spend hit dice, get Pact Magic slots back, and use Arcane Recovery or Natural Recovery
- Export a campaign to a file and import it as a new campaign, with or without accounts
- Conditions in the Compendium use the 2024 rules, and the Monster list opens on them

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

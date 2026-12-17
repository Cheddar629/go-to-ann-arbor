# NPC interactions design

## Goal

Let a player on foot approach a pedestrian, see a small dialogue marker above them, and press an interaction button to talk. Keep the first version lightweight: brief, non-branching dialogue with the pedestrian crowd already in the game. This does not add quests, voice, generated dialogue, or a persistent cast of named characters.

## Player flow

1. While walking, the game selects the nearest talkable pedestrian within a short range (about 3 m), preferably one the player is facing.
2. A small speech icon and an input hint such as **Talk · F** appear above that pedestrian. The hint follows the active input: keyboard, controller, or touch.
3. Pressing the interaction action opens the dialogue panel. The pedestrian pauses and faces the player for the exchange.
4. The player closes the panel with the same action, Escape, or by walking away. The pedestrian resumes their normal route.

Use the existing contextual action for the first version: **F** on keyboard, **X** on controller, and the current touch get-in/get-out button. When a talk target is selected on foot, this action starts the conversation; without one, its existing behavior (such as getting into a vehicle) remains available.

## Code and UI

- **`Web/js/npc-interactions.js`** — Provides pure target-selection and dialogue-selection helpers. Its current dialogue content is a flat line pool; the branching extension will add authored script data and node/choice helpers here.
- **`Web/js/npc-interaction-runtime.js`** — Owns the active conversation state and coordinates start, response selection, and end. Keep this state separate from pedestrian movement internals.
- **`Web/js/pedestrian-system.js`** — Provides the public API to pause, face, and resume a pedestrian. Keep movement-state changes inside this system rather than having the interaction module edit pedestrian internals.
- **`Web/js/main.js`** — Updates target/runtime state and routes keyboard, controller, and touch actions. Preserve the current get-in behavior when there is no talk target.
- **`Web/index.html` and `Web/css/style.css`** — Provide the initially hidden, accessible HUD dialogue panel. For branching conversations, extend it to show the NPC's current line and the available response buttons. Set dialogue text as text, not HTML.
- **Dialogue content** — The current prototype uses a small flat pool of generic lines. Branching conversations will use small authored script graphs; move them under `Web/data/` only if the content grows enough to warrant a separate data file. `Assets/Tools/` is only needed if that data must be generated from source material.

### Dialogue expansion plan

For the next dialogue-content increment:

1. Add more short, broadly appropriate Ann Arbor lines to `DEFAULT_DIALOGUE_LINES` in `Web/js/npc-interactions.js`.
2. Keep the existing random selection behavior and avoid repeating the immediately previous line when alternatives exist.
3. Extend `Web/js/npc-interactions.test.mjs` to cover selection from the expanded pool and the no-immediate-repeat behavior.
4. Run the JavaScript syntax check and NPC interaction tests, then record the change in `NPC-INTERACTIONS-PROGRESS.md`.

Keep the current flat string array for this increment; it requires no `main.js`, pedestrian-system, or dialogue-panel changes. If lines later need to vary by location, weather, or character identity, switch to grouped dialogue data, potentially in `Web/data/`.

## Branching conversation extension plan

### Goal and scope

Replace the one-line exchange with a short, authored conversation in which a player response selects the NPC's next line. Keep conversations brief and generic for the existing procedural pedestrians. Do not add persistent NPC identities, quests, generated replies, or saved dialogue state in this increment.

### Dialogue structure

Represent each conversation as a script with an ID, a start-node ID, and a map of nodes. Each node contains one NPC line and zero to four player choices. A choice contains its displayed text and either a `next` node ID or an `end` marker. A final NPC node can have no choices and be marked as ended; the existing close action then dismisses the panel. Seed the first scripts with the existing generic lines so the current dialogue content is retained.

Example shape:

```js
{
  id: 'walk-chat',
  start: 'greeting',
  nodes: {
    greeting: {
      npc: 'Nice day for a walk.',
      choices: [
        { text: 'Yeah, it is.', next: 'weather-reply' },
        { text: 'Know a good place for coffee?', next: 'coffee-reply' },
        { text: 'I should get going.', end: true }
      ]
    },
    'weather-reply': { npc: 'It’s a great day to explore town.', choices: [], end: true },
    'coffee-reply': { npc: 'There are so many good places downtown.', choices: [], end: true }
  }
}
```

### Runtime and controls

1. On interaction, select one script for the encounter, avoiding the immediately previous script when alternatives exist, and start at its declared node.
2. Show that node's NPC line and its choices. Selecting a choice moves to its `next` node and displays the NPC's reply and next choices. A final node leaves the panel open for the player to close.
3. Keep the pedestrian paused and facing the player across every node. End the whole conversation—not just the current node—when the player uses the existing interaction action, presses Escape, clicks Close, walks away, or becomes unable to talk.
4. Do not use `1`–`5` for responses: those keys already switch travel modes. Use `U`, `I`, `O`, and `P` for up to four responses; these keys do not overlap movement or existing global shortcuts. Capture them only while the dialogue is active and show each binding beside its choice. Render each choice as a button for touch users. For a controller, let the D-pad move a highlight between choices and A select; keep X as the existing start/close action. Enter and Space activate a focused response button, with Space kept out of the player's jump/brake input while a choice button has focus.

### Helpers, validation, and tests

- Add pure helpers in `npc-interactions.js` to choose a script, retrieve a node, and resolve a response into the next node or an end result.
- Extend `npc-interaction-runtime.js` to hold the selected script and current node and expose a response-selection method. Keep pedestrian pause/resume behavior in `pedestrian-system.js` unchanged.
- Validate scripts before use: unique IDs, an existing start node, one to four choices per interactive node, valid next-node references, and reachable ending nodes with no accidental cycles in the first version.
- Test random script selection/no immediate repeat, each response transition, terminal choices, invalid choice indexes, and script validation. Test that response keys are handled only during a conversation and do not trigger mode changes.

### Implementation increments

1. Define the script schema and add a few small scripts using existing dialogue content; add and run helper/data tests.
2. Add script/node state and response handling to the runtime, with transition tests.
3. Extend the dialogue panel with response buttons, keyboard bindings, touch selection, and controller choice navigation; retain Escape, Close, same-action exit, and walk-away cleanup. (Implemented in the 2026-12-17 input/UI increment; in-game verification remains.)
4. Verify in-game that multiple branches and endings work, the pedestrian resumes walking, and the get-in behavior still works when no talk target exists.

## Scope and constraints

The current pedestrians are procedural crowd agents: they already walk, sit, and sometimes converse with each other, but they do not have stable identities. The prototype should therefore offer short ambient exchanges and avoid promises of persistent character state. It should only start conversations while the player is on foot, release the pedestrian cleanly when the panel closes, and avoid interfering with the crowd's existing conversations or route logic. A named, persistent NPC cast can be designed later with authored locations and dialogue data.

## First-version completion check

Approach a pedestrian and confirm the marker and input hint appear; start and close a conversation; confirm the pedestrian resumes walking; then approach a vehicle with no talk target and confirm the existing get-in action still works. Check the same flow with keyboard, controller, and touch input.

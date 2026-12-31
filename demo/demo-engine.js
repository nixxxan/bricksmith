// Bricksmith Interactive Browser Preview Engine
// 100% client-side local simulation — ZERO AI API keys, ZERO network calls, ZERO cost.
// Implements the exact window.bs IPC contract used by the real Bricksmith desktop renderer.
(function () {
  if (window.bs) return;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clone = (x) => structuredClone(x);
  const listeners = {};

  function emit(ch, payload) {
    (listeners[ch] || []).forEach((fn) => {
      try { fn(clone(payload)); } catch (e) { console.error(e); }
    });
  }

  // Real Bricksmith fixed interview questions (zero tokens in the real app too)
  const QUESTIONS = [
    { id: 'genre', q: 'What kind of game?', multi: false, options: ['Obby', 'Tycoon', 'Simulator', 'Tower defense', 'Horror', 'PvP / Fighting', 'Roleplay / Town', 'Survival', 'Racing', 'Puzzle / Escape'] },
    { id: 'vibe', q: 'What should it look and feel like?', multi: false, options: ['Bright & cartoony', 'Low-poly stylized', 'Cozy pastel', 'Neon sci-fi', 'Dark & spooky', 'Semi-realistic', 'Medieval fantasy'] },
    { id: 'players', q: 'Who plays together?', multi: false, options: ['Solo (others just around)', 'Co-op 2-4', 'Small server ~10', 'Big server 20+ / competitive'] },
    { id: 'session', q: 'How long is a typical session?', multi: false, options: ['Quick rounds (3-5 min)', '15-30 minutes', 'Endless progression / idle'] },
    { id: 'progression', q: 'What keeps players coming back?', multi: true, options: ['Levels / XP', 'Currency & upgrades', 'Rebirth / prestige', 'Unlockable areas', 'Pets / collectibles', 'Leaderboards', 'Daily rewards', 'Quests'] },
    { id: 'camera', q: 'Camera and controls?', multi: false, options: ['Default third person', 'First person', 'Top-down', 'Side view (2.5D)'] },
    { id: 'devices', q: 'Which devices matter most?', multi: false, options: ['Everything, mobile first', 'PC first', 'Console friendly too'] },
    { id: 'monetization', q: 'Money features?', multi: true, options: ['None for now', 'Game passes', 'Developer products', 'Cosmetics shop'] },
    { id: 'scope', q: 'How big should the first version be?', multi: false, options: ['Small prototype (cheapest, fastest)', 'Medium first release', 'Large & ambitious (uses the most AI)'] },
    { id: 'map', q: 'Who makes the map?', multi: false, options: ['Bricksmith builds it', 'Bricksmith builds it + AI-generated props', 'I will build the map myself'] },
  ];

  // Inline SVG generator for simulated thumbnails, icons, and QR code (zero external requests)
  function svgDataUrl(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.trim());
  }

  function makeGameArt(title, subtitle, c1, c2, accent) {
    const safeT = String(title || 'Bricksmith Game').replace(/[<>&"]/g, '').slice(0, 26);
    const safeS = String(subtitle || '').replace(/[<>&"]/g, '').slice(0, 38);
    return svgDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${c1}"/>
            <stop offset="100%" stop-color="${c2}"/>
          </linearGradient>
        </defs>
        <rect width="640" height="360" fill="url(#g)"/>
        <polygon points="0,360 170,170 340,360" fill="rgba(0,0,0,0.28)"/>
        <polygon points="220,360 440,120 640,360" fill="rgba(0,0,0,0.35)"/>
        <circle cx="460" cy="110" r="46" fill="${accent}" opacity="0.88"/>
        <rect x="28" y="28" width="166" height="28" fill="#0e0c0a" opacity="0.72"/>
        <text x="40" y="47" font-family="monospace" font-size="13" font-weight="700" fill="${accent}">SIMULATED SHOT</text>
        <rect x="28" y="246" width="584" height="86" fill="rgba(14,12,10,0.78)" stroke="${accent}" stroke-width="3"/>
        <text x="46" y="286" font-family="sans-serif" font-size="30" font-weight="900" fill="#f2ebdd">${safeT}</text>
        <text x="46" y="314" font-family="monospace" font-size="14" fill="#d8cfbf">${safeS}</text>
      </svg>
    `);
  }

  const DEMO_QR = svgDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 21 21" shape-rendering="crispEdges">
      <rect width="21" height="21" fill="#f2ebdd"/>
      <path fill="#161411" d="M1,1h7v7h-7zM2,2v5h5v-5zM3,3h3v3h-3zM13,1h7v7h-7zM14,2v5h5v-5zM15,3h3v3h-3zM1,13h7v7h-7zM2,14v5h5v-5zM3,15h3v3h-3zM9,2h1v2h-1zM11,3h1v3h-1zM9,6h3v1h-3zM2,9h3v1h-3zM6,9h2v2h-2zM9,9h3v3h-3zM13,9h2v1h-2zM16,9h4v1h-4zM9,13h2v2h-2zM12,12h2v3h-2zM15,12h2v2h-2zM18,12h2v4h-2zM10,16h3v2h-3zM14,16h2v4h-2zM17,17h3v3h-3zM9,19h4v1h-4z"/>
    </svg>
  `);

  // Realistic Luau code snippets streamed during the simulated build
  const LUAU_SNIPPETS = {
    script: `-- ServerScriptService.Services.PlotService
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local CollectionService = game:GetService("CollectionService")

local Config = require(ReplicatedStorage.Shared.Config)
local DataService = require(script.Parent.DataService)

local PlotService = {}
local activePlots = {}

function PlotService.AssignPlot(player: Player)
\tfor _, plot in CollectionService:GetTagged("TycoonPlot") do
\t\tif not plot:GetAttribute("OwnerUserId") then
\t\t\tplot:SetAttribute("OwnerUserId", player.UserId)
\t\t\tactivePlots[player.UserId] = plot
\t\t\tPlotService.SpawnStarterDropper(plot, player)
\t\t\treturn plot
\t\tend
\tend
\treturn nil
end

function PlotService.TriggerEruption(intensity: number)
\tfor userId, plot in pairs(activePlots) do
\t\tlocal shielded = plot:GetAttribute("HeatShieldActive") == true
\t\tif shielded then
\t\t\t-- Boost lava output 2.5x during eruption!
\t\t\tplot:SetAttribute("OutputMultiplier", 2.5)
\t\telse
\t\t\tPlotService.DamageUnprotectedDroppers(plot, intensity)
\t\tend
\tend
end

return PlotService`,

    ui: `-- ReplicatedStorage.Client.HudController
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local player = Players.LocalPlayer
local Remotes = ReplicatedStorage:WaitForChild("Remotes")

local HudController = {}

function HudController.CreateShopButton(root: ScreenGui)
\tlocal btn = Instance.new("TextButton")
\tbtn.Name = "ShopToggle"
\tbtn.Size = UDim2.fromOffset(148, 52) -- 52px minimum touch target for phones
\tbtn.Position = UDim2.new(1, -168, 0.5, -26)
\tbtn.BackgroundColor3 = Color3.fromRGB(255, 106, 19)
\tbtn.Font = Enum.Font.FredokaOne
\tbtn.TextSize = 22
\tbtn.Text = "UPGRADES"
\tbtn.Parent = root

\tlocal corner = Instance.new("UICorner")
\tcorner.CornerRadius = UDim.new(0, 12)
\tcorner.Parent = btn

\tbtn.Activated:Connect(function()
\t\tHudController.ToggleShopPanel()
\tend)
end

return HudController`,

    world: `-- World Builder · Executing Studio MCP layout pass
local Workspace = game:GetService("Workspace")
local Lighting = game:GetService("Lighting")
local CollectionService = game:GetService("CollectionService")

-- Configure warm volcanic late-afternoon atmosphere
Lighting.ClockTime = 16.4
Lighting.Brightness = 2.4
Lighting.Ambient = Color3.fromRGB(72, 48, 38)
Lighting.OutdoorAmbient = Color3.fromRGB(115, 76, 54)

local atmo = Lighting:FindFirstChildOfClass("Atmosphere") or Instance.new("Atmosphere", Lighting)
atmo.Density = 0.28
atmo.Color = Color3.fromRGB(255, 178, 122)
atmo.Decay = Color3.fromRGB(140, 62, 34)

-- Place 8 radial factory pads facing the central caldera
for i = 1, 8 do
\tlocal angle = math.rad((i - 1) * 45)
\tlocal pos = Vector3.new(math.cos(angle) * 140, 12, math.sin(angle) * 140)
\tlocal pad = createFactoryPlot("Plot_" .. i, CFrame.lookAt(pos, Vector3.new(0, 18, 0)))
\tCollectionService:AddTag(pad, "TycoonPlot")
end`,

    model: `-- Blender MCP · Modeling hero prop: Magma Press Mk.II
import bpy, math

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()

# Heavy beveled basalt housing (2.4m x 2.0m x 2.4m -> 8.5 x 7.1 x 8.5 studs)
bpy.ops.mesh.primitive_cube_add(size=2.2, location=(0, 0, 1.1))
body = bpy.context.active_object
body.name = "MagmaPress_Body"
bpy.ops.object.modifier_add(type='BEVEL')
body.modifiers['Bevel'].width = 0.14
body.modifiers['Bevel'].segments = 2

# Glowing molten core window + export FBX to Roblox Studio
bpy.ops.export_scene.fbx(filepath="assets/magma_press.fbx", use_selection=False)`,
  };

  // ---------------- initial showcase state ----------------
  function createInitialState() {
    const now = Date.now();

    const lavaTasks = [
      {
        id: 'T1', title: 'Config + player data', kind: 'script', complexity: 'low', milestone: 1, status: 'done',
        summary: 'Created Config module with 12 machines, eruption timers, and DataService saving Lava, Gems, and Rebirths safely.',
        instructions: 'Create ReplicatedStorage.Shared.Config and ServerScriptService.Services.DataService with session locking and leaderstats.',
        files: ['ReplicatedStorage.Shared.Config', 'ServerScriptService.Services.DataService'],
        acceptance: 'leaderstats show Lava & Gems; data persists on rejoin.',
      },
      {
        id: 'T2', title: 'Volcano island map + caldera vents', kind: 'world', complexity: 'medium', milestone: 1, status: 'done',
        summary: 'Built volcanic ring island with 8 radial factory plots, central lava caldera, glowing vent emitters, and warm late-afternoon lighting.',
        instructions: 'Construct the central volcano island, tag 8 plots with TycoonPlot, and place 4 eruption vent emitters.',
        files: ['Workspace.VolcanoIsland', 'Lighting.Atmosphere'],
        acceptance: 'All 8 plots aligned to ground, clear sightline to caldera.',
      },
      {
        id: 'T3', title: 'Plot, dropper & heat shield system', kind: 'script', complexity: 'high', milestone: 2, status: 'pending',
        summary: '',
        instructions: 'Implement PlotService with pad claiming, conveyor droppers, collector pads, and 5-minute eruption waves that boost shielded machines 2.5x.',
        files: ['ServerScriptService.Services.PlotService', 'ServerScriptService.Services.EruptionService'],
        acceptance: 'Droppers spawn ore, collector credits Lava, shields block eruption damage and apply 2.5x multiplier.',
      },
      {
        id: 'T4', title: 'Blender hero prop: Magma Press Mk.II', kind: 'model', complexity: 'medium', milestone: 2, status: 'pending',
        summary: '',
        instructions: 'Model the centerpiece Magma Press machine in Blender with glowing vents and import into ReplicatedStorage.Assets at 8-stud scale.',
        files: ['ReplicatedStorage.Assets.MagmaPress'],
        acceptance: 'Clean low-poly mesh (< 3,500 tris), anchored, proper pivot.',
      },
      {
        id: 'T5', title: 'HUD, upgrade shop & eruption warning UI', kind: 'ui', complexity: 'medium', milestone: 2, status: 'pending',
        summary: '',
        instructions: 'Build chunky Fredoka-styled HUD with Lava/Gems counters, 48px+ mobile-friendly shop drawer, and 15-second eruption countdown banner.',
        files: ['ReplicatedStorage.Client.HudController', 'StarterGui.MainHud'],
        acceptance: 'Zero overlapping elements on 16:9 desktop and mobile portrait.',
      },
    ];

    const skyrailTasks = [
      {
        id: 'T1', title: 'Grind-rail spline movement controller', kind: 'script', complexity: 'high', milestone: 1, status: 'pending',
        summary: '',
        instructions: 'Build smooth client-predicted rail attachment, momentum preservation, coyote-time jumps, and speed boost pads.',
        files: ['ReplicatedStorage.Client.RailController', 'ReplicatedStorage.Shared.SplineMath'],
        acceptance: 'Snaps cleanly onto any Rail-tagged beam at 60 FPS with jump-off impulse.',
      },
      {
        id: 'T2', title: 'Cloud District stages 1–12', kind: 'world', complexity: 'medium', milestone: 1, status: 'pending',
        summary: '',
        instructions: 'Assemble 12 floating brass-and-glass sky islands connected by glowing cyan grind rails, checkpoints, and wind turbines.',
        files: ['Workspace.Stages.Stage01..Stage12'],
        acceptance: 'Every jump distance verified < 24 studs; checkpoints register on touch.',
      },
      {
        id: 'T3', title: 'Timer, ghost replays & stage HUD', kind: 'ui', complexity: 'medium', milestone: 2, status: 'pending',
        summary: '',
        instructions: 'Add speedrun split timer, stage progress bar, respawn button (R / touch), and personal-best celebration banner.',
        files: ['ReplicatedStorage.Client.TimerHud', 'ServerScriptService.Services.StageService'],
        acceptance: 'Timer starts on gate exit and saves personal best to DataStore.',
      },
    ];

    const projects = {
      'lava-works': {
        id: 'lava-works',
        name: 'Lava Works Tycoon',
        genre: 'Tycoon',
        stage: 'build',
        updatedAt: now - 1000 * 60 * 4,
        spark: { idea: 'Run a lava factory on an active volcano where eruptions can wreck unprotected machines—or supercharge shielded ones.', pitches: [], chosenPitch: { title: 'Lava Works Tycoon' } },
        answers: {
          genre: { value: ['Tycoon'] },
          vibe: { value: ['Bright & cartoony'] },
          players: { value: ['Small server ~10'] },
          session: { value: ['15-30 minutes'] },
          progression: { value: ['Currency & upgrades', 'Rebirth / prestige', 'Leaderboards'] },
          camera: { value: ['Default third person'] },
          devices: { value: ['Everything, mobile first'] },
          monetization: { value: ['Game passes', 'Cosmetics shop'] },
          scope: { value: ['Medium first release'] },
          map: { value: ['Bricksmith builds it + AI-generated props'] },
        },
        followups: [
          { id: 'eruptions', question: 'How punishing should volcanic eruptions be?', options: ['Cosmetic screen shake', 'Disable unprotected machines for 20s', 'Boost shielded machines 2.5x + damage unshielded'], multi: false },
          { id: 'rebirth', question: 'What unlocks on Rebirth?', options: ['2x Lava multiplier + Volcanic Gems', 'New magma tier droppers', 'Exclusive volcano crown cosmetic'], multi: true },
          { id: 'coop', question: 'Can players visit or help friends?', options: ['Visit & tour plots', 'Shared global eruption meter', 'Solo plots only'], multi: false },
        ],
        followupAnswers: {
          eruptions: { value: ['Boost shielded machines 2.5x + damage unshielded'] },
          rebirth: { value: ['2x Lava multiplier + Volcanic Gems', 'New magma tier droppers'] },
          coop: { value: ['Shared global eruption meter'] },
        },
        design: {
          title: 'Lava Works Tycoon',
          pitch: 'Build a roaring magma factory on an active volcano. Time your Heat Shields to turn deadly 5-minute eruptions into 2.5× profit surges.',
          brief: 'Volcanic risk-reward tycoon for 8-player servers.',
          gdd_markdown: `# Lava Works Tycoon\n\n## Core Hook\nEvery **5 minutes**, the central caldera erupts. Unprotected droppers jam and smoke — but players who built **Heat Shields** turn the eruption into a **2.5× Overdrive Surge**!\n\n## First 5 Minutes\n1. Spawn facing your claimed factory pad with a bright arrow pointing to the **Free Basalt Dropper**.\n2. First molten chunk hits the collector within **4 seconds** (+15 Lava, satisfying pop & coin chime).\n3. At 50 Lava, unlock the **Conveyor Upgrader**; at 120 Lava, unlock your first **Heat Shield** just before the first mini-eruption.\n\n## Machines & Economy\n| Machine | Cost | Output / sec | Special |\n|---|---:|---:|---|\n| Basalt Dropper | Free | 8 Lava | Starter |\n| Obsidian Smelter | 75 Lava | 22 Lava | Glows on surge |\n| Heat Shield Dome | 120 Lava | — | Blocks eruption + 2.5× boost |\n| Magma Press Mk.II | 450 Lava | 85 Lava | Hero Blender model |\n| Caldera Core | 2,500 Lava | 320 Lava | Triggers Rebirth quest |\n\n## Out of Scope (v1)\n- Trading between players\n- Multiple islands (saved for Update 1)`,
          art: {
            palette: ['#2b1d16', '#ff5a1f', '#ffb347', '#3c6e47', '#f5e6c8'],
            materials: ['Basalt', 'Slate', 'Neon', 'CorrodedMetal'],
            lighting: 'Late afternoon, warm volcanic glow, soft ember particles',
            ui_style: 'Fredoka One, chunky dark-outlined cards with warm lava highlights',
          },
        },
        plan: {
          contracts_markdown: `## Architecture Contracts\n- \`ReplicatedStorage.Shared.Config\` — single source of truth for prices, multipliers, eruption timings\n- \`ServerScriptService.Services.DataService\` — profile loading, leaderstats, autosave every 60s\n- \`ServerScriptService.Services.PlotService\` — plot ownership, dropper loops, shield state\n- \`ServerScriptService.Services.EruptionService\` — global countdown, warning remote, surge bonus\n- \`ReplicatedStorage.Remotes\` — \`PurchasePad\`, \`EruptionState\`, \`RequestRebirth\` (all validated server-side)`,
          milestones: [
            { id: 1, name: 'Foundations', goal: 'Player data, config & volcano island map' },
            { id: 2, name: 'Core loop & polish', goal: 'Droppers, eruptions, Blender hero prop & HUD' },
          ],
          tasks: lavaTasks,
        },
        build: {
          status: 'paused',
          foundation: true,
          reviewed: false,
          polished: false,
          milestoneChecks: { 1: { ok: true } },
          log: [
            { kind: 'status', text: 'Foundation installed (Remotes folder, Bootstrap, Knit-lite loader).' },
            { kind: 'agent', label: 'T1 Config + player data', text: 'Bricksmith AI / claude-haiku · fast · effort low' },
            { kind: 'tool', name: 'write_script', detail: 'ReplicatedStorage.Shared.Config' },
            { kind: 'tool', name: 'write_script', detail: 'ServerScriptService.Services.DataService' },
            { kind: 'task', id: 'T1', state: 'done', text: 'Config + player data' },
            { kind: 'agent', label: 'T2 Volcano island map + caldera vents', text: 'Bricksmith AI / claude-sonnet · smart · effort medium' },
            { kind: 'tool', name: 'execute_luau', detail: 'Generated volcanic ring terrain + 8 radial pads' },
            { kind: 'tool', name: 'execute_luau', detail: 'Configured warm Lighting + caldera ember emitters' },
            { kind: 'task', id: 'T2', state: 'done', text: 'Volcano island map + caldera vents' },
            { kind: 'playtest', ok: true, text: 'Milestone 1 playtest ran 10s in Studio.\nErrors/warnings: 0 · 8/8 plots grounded · leaderstats verified.' },
          ],
        },
        brainstorm: [
          { role: 'user', text: 'I want a tycoon on a volcano where eruptions are a threat' },
          { role: 'agent', text: 'Love that hook! Tycoons with a live world-event twist are climbing fast in Top Trending right now.\n\n**Lava Works Tycoon** could play with two fun angles:\n1. **High-stakes survival:** Eruptions every 5 min jam unprotected machines until repaired.\n2. **Risk-reward overdrive:** Build **Heat Shields** so eruptions *supercharge* your factory 2.5× instead of damaging it!\n\nWant to combine both so players race to shield their best machines before the siren hits?' },
          { role: 'user', text: 'Yes! Combine both, make it bright cartoony and mobile-friendly.' },
          { role: 'agent', text: 'Awesome — here is our **Plan so far**:\n- **Title:** Lava Works Tycoon\n- **Core loop:** Claim volcano pad → place droppers → buy Heat Shields → ride 2.5× eruption surges → Rebirth for Volcanic Gems\n- **Style:** Bright & cartoony basalt + glowing orange magma, mobile-first chunky UI\n- **Scope:** Medium first release (8-player servers, 5 core machines + Blender hero Magma Press)\n\nWhenever you\'re ready, press **Build now** and the crew will get straight to work in Roblox Studio!' },
        ],
        tweaks: [
          { role: 'user', mode: 'ask', text: 'How does the eruption boost calculate profit?' },
          { role: 'agent', text: 'In `ServerScriptService.Services.PlotService`, `TriggerEruption()` checks each plot\'s `HeatShieldActive` attribute. Shielded plots get `OutputMultiplier = 2.5` for 25 seconds, which `DropperLoop` multiplies against each machine\'s base value from `Config.Machines`.' },
          { role: 'user', text: 'Make eruptions feel way more dramatic with rumble audio and camera shake' },
          { role: 'agent', text: 'Done! Added a 3-second low-frequency volcano rumble sound, escalating screen-shake impulse in `EruptionClient`, and orange rim-flash on the caldera right before lava plumes fire. Playtest passed with 0 errors.' },
        ],
        launch: {
          playtests: [{
            at: now - 1000 * 60 * 18,
            report: 'BLOCKERS: none\nBUGS: Upgrade shop close button needs a debounce when double-tapped quickly\nCONFUSING: First-time players took ~9s to spot the Heat Shield pad — add a pulsing beam\nDEVICE: Mobile portrait layout looks crisp (all buttons >= 50px); gamepad D-pad navigation verified\nPRAISE: The 15-second eruption siren and 2.5x surge counter feel awesome!',
          }],
        },
        live: {
          stats: { name: 'Lava Works Tycoon', playing: 342, visits: 28410, favorites: 1620, approval: 91, up: 618, down: 61, updated: 'Today (simulated)' },
          history: [
            { playing: 120, visits: 12400, favorites: 640 },
            { playing: 185, visits: 16900, favorites: 910 },
            { playing: 240, visits: 21500, favorites: 1180 },
            { playing: 295, visits: 25100, favorites: 1410 },
            { playing: 342, visits: 28410, favorites: 1620 },
          ],
          attention: {
            headline: 'Strong 91% approval and rising CCU — boost Day-1 retention & favorites next.',
            items: [
              { title: 'Add a glowing arrow & favorite prompt after first Rebirth', why: 'Fav/visit is 5.7%; prompting right after a big win typically lifts it to 9%+.', priority: 'high', agent: 'change', request: 'Add a celebratory Rebirth modal with a non-intrusive favorite reminder and glowing arrow to the new Volcanic Gem machine.' },
              { title: 'Test a high-contrast eruption thumbnail', why: 'Action shots of the volcano surging 2.5x outperform calm factory shots on mobile browse.', priority: 'medium', agent: 'splash', request: 'Shoot a dramatic eruption thumbnail showing glowing lava jets and a giant 2.5x shield dome.' },
              { title: 'Add a 2x Lava weekend pass', why: 'Average session length hit 19 min — high-engagement players are ready for a fair game pass.', priority: 'low', agent: 'merchant', request: 'Add a balanced 2x Lava weekend boost and VIP Golden Hardhat pass.' },
            ],
          },
        },
        roblox: {
          placeId: '18492031442',
          universeId: '639201844',
          name: 'Lava Works Tycoon',
          autoSave: true,
          agentsPublish: false,
          history: [
            { at: now - 1000 * 60 * 42, kind: 'save', version: 11, by: 'Bricksmith', notes: 'Milestone 1 island + DataService' },
            { at: now - 1000 * 60 * 15, kind: 'publish', version: 12, by: 'you', notes: 'Eruption rumble & camera shake' },
          ],
        },
        usage: {
          total: { input: 64200, output: 18400, cacheRead: 295000, cacheWrite: 21000, cost: 0.0, subscription: true },
          byRole: {
            designer: { input: 12400, output: 4200, cacheRead: 38000, cacheWrite: 6000, cost: 0 },
            architect: { input: 16800, output: 5100, cacheRead: 62000, cacheWrite: 5000, cost: 0 },
            builder: { input: 35000, output: 9100, cacheRead: 195000, cacheWrite: 10000, cost: 0 },
          },
        },
      },

      'skyrail-obby': {
        id: 'skyrail-obby',
        name: 'Skyrail Obby',
        genre: 'Obby',
        stage: 'blueprint',
        updatedAt: now - 1000 * 60 * 55,
        spark: { idea: 'High-speed grind-rail parkour across floating brass & cloud islands with ghost speedrun replays.', pitches: [], chosenPitch: { title: 'Skyrail Obby' } },
        answers: {
          genre: { value: ['Obby'] },
          vibe: { value: ['Low-poly stylized'] },
          players: { value: ['Small server ~10'] },
          session: { value: ['Quick rounds (3-5 min)'] },
          progression: { value: ['Leaderboards', 'Unlockable areas', 'Daily rewards'] },
          devices: { value: ['Everything, mobile first'] },
          scope: { value: ['Small prototype (cheapest, fastest)'] },
        },
        followups: [
          { id: 'rails', question: 'How forgiving should rail jumps be?', options: ['Snappy auto-magnet (chill)', 'Timed boost hops (skill-based)'], multi: false },
        ],
        followupAnswers: { rails: { value: ['Snappy auto-magnet (chill)'] } },
        design: {
          title: 'Skyrail Obby',
          pitch: 'Grind glowing sky-rails between floating cloud towers at breakneck speed, chasing server split records.',
          brief: 'Fast, tactile speedrun obby built around rail-grinding.',
          gdd_markdown: `# Skyrail Obby\n\n## Core Loop\n1. Leap onto any cyan **Skyrail** — magnetic snap locks your boots on with sparks and rising wind audio.\n2. Jump at the end of a rail within the **0.18s boost window** for a +30% speed burst.\n3. Chain 12 Cloud District stages without falling to set a **Server Split Record**.\n\n## Stage Pacing\n| Stages | Theme | New Mechanic |\n|---|---|---|\n| 1–4 | Sunlit Pier | Basic rail snap + jump boosts |\n| 5–8 | Windmill Spires | Moving fan updrafts + parallel rail swaps |\n| 9–12 | Brass Citadel | Steep drop rails + golden finish arch |\n\n## Out of Scope (v1)\n- Custom level editor`,
          art: {
            palette: ['#1d3557', '#457b9d', '#48cae4', '#f4a261', '#f1faee'],
            materials: ['SmoothPlastic', 'Metal', 'Neon', 'Glass'],
            lighting: 'Crisp high-altitude morning sky, bright volumetric clouds',
            ui_style: 'Clean angled speedrun HUD with neon cyan split deltas',
          },
        },
        plan: {
          contracts_markdown: `## Technical Contracts\n- \`ReplicatedStorage.Shared.SplineMath\` — Catmull-Rom rail interpolation\n- \`ReplicatedStorage.Client.RailController\` — local movement + spark trail VFX\n- \`ServerScriptService.Services.StageService\` — checkpoint validation & leaderboard splits`,
          milestones: [
            { id: 1, name: 'Rail feel & world', goal: 'Grind controller + 12 cloud stages' },
            { id: 2, name: 'Speedrun loop', goal: 'Split timer, HUD & leaderboards' },
          ],
          tasks: skyrailTasks,
        },
        build: { status: 'idle', foundation: false, reviewed: false, polished: false, milestoneChecks: {}, log: [] },
        brainstorm: [
          { role: 'user', text: 'I want an obby where you grind on floating rails in the clouds' },
          { role: 'agent', text: 'Ooh, **Skyrail Obby**! Fast movement obbies with magnetic rail grinding feel incredible on both PC and phone. Ready to inspect the Blueprint or approve & build!' },
        ],
        tweaks: [],
        launch: { playtests: [] },
        live: {},
        usage: { total: { input: 22000, output: 6400, cacheRead: 45000, cacheWrite: 8000, cost: 0, subscription: true }, byRole: {} },
      },

      'midnight-diner': {
        id: 'midnight-diner',
        name: 'Midnight Diner Horror',
        genre: 'Horror',
        stage: 'spark',
        updatedAt: now - 1000 * 60 * 140,
        spark: { idea: '', pitches: [], chosenPitch: null },
        answers: {
          genre: { value: ['Horror'] },
          vibe: { value: ['Dark & spooky'] },
          players: { value: ['Co-op 2-4'] },
        },
        followups: [],
        followupAnswers: {},
        design: null,
        plan: null,
        build: { status: 'idle', foundation: false, reviewed: false, polished: false, milestoneChecks: {}, log: [] },
        brainstorm: [
          { role: 'user', text: 'A co-op horror game where 4 friends run a roadside diner at 3 AM and some customers are mimics' },
          { role: 'agent', text: 'Whoa — **Midnight Diner** has serious viral clip potential! Co-op job-sim + anomaly spotting is huge on Roblox right now.\n\nBefore I draft the full blueprint, pick how the **Mimic tells** should work:\n1. **Subtle anomalies:** Wrong shadow, repeats their order word-for-word, or orders food that isn\'t on the menu.\n2. **CCTV & Grill tension:** One player checks the parking-lot camera while another cooks — leave the fryer unattended and the lights flicker.\n3. **Escalating shift:** Survive 12:00 AM → 6:00 AM; every mistake raises the Diner Dread meter.\n\nType any reply below, or press **Make the plan first** / **Build now ▶** to watch the agents turn this into a full blueprint!' },
        ],
        tweaks: [],
        launch: { playtests: [] },
        live: {},
        usage: { total: { input: 3400, output: 1100, cacheRead: 0, cacheWrite: 0, cost: 0, subscription: true }, byRole: {} },
      },
    };

    const settings = {
      activeProvider: 'bricksmithAi',
      profile: 'balanced',
      reviewPass: true,
      polishPass: true,
      playtesterPass: true,
      maxFixAttempts: 2,
      autoLaunchStudio: true,
      blenderEnabled: true,
      autoLaunchBlender: true,
      projectsDir: 'C:\\Users\\demo\\Documents\\Bricksmith Projects',
      studioMcpPath: '',
      blenderPath: '',
      imageModel: 'gpt-image-1',
      hasRobloxKey: true,
      vault: { enabled: true },
      phone: { enabled: true, internet: false },
      providers: {
        bricksmithAi: { label: 'Bricksmith AI', smartModel: 'bricksmith-smart', fastModel: 'bricksmith-fast', hasKey: true },
        claudeCli: { label: 'Claude subscription', smartModel: 'opus', fastModel: 'sonnet' },
        anthropic: { label: 'Anthropic API', smartModel: 'claude-opus-5-6', fastModel: 'claude-sonnet-5-6', hasKey: false },
        geminiCli: { label: 'Google One / Gemini', smartModel: 'gemini-4-neon-high', fastModel: 'gemini-3.8-flash-medium' },
        codexCli: { label: 'ChatGPT', smartModel: '', fastModel: '' },
        opencodeCli: { label: 'OpenCode CLI', smartModel: '', fastModel: '' },
        openai: { label: 'OpenAI API', smartModel: 'gpt-5', fastModel: 'gpt-5-mini', hasKey: false },
        gemini: { label: 'Gemini', smartModel: 'gemini-2.5-pro', fastModel: 'gemini-2.5-flash', hasKey: false },
        openrouter: { label: 'OpenRouter', smartModel: '', fastModel: '', hasKey: false },
        localAi: { label: 'Local AI (Ollama / LM Studio)', smartModel: 'qwen2.5-coder:14b', fastModel: 'qwen2.5-coder:7b', baseUrl: 'http://127.0.0.1:11434/v1', hasKey: false },
      },
    };

    const skills = {
      enabled: true,
      userDir: 'C:\\Users\\demo\\AppData\\Roaming\\Bricksmith\\skills',
      skills: [
        ...['combat', 'economy-retention', 'first-five-minutes', 'game-feel', 'level-design', 'ui-quality', 'vfx-recipes'].map((n) => ({
          id: 'bricksmith-' + n, source: 'bricksmith', description: 'Bricksmith built-in guide for ' + n.replace(/-/g, ' '), on: true,
        })),
        ...['roblox-animation', 'roblox-audio', 'roblox-core', 'roblox-datastores', 'roblox-gamepasses', 'roblox-networking', 'roblox-npcs', 'roblox-user-interfaces', 'roblox-vfx'].map((id) => ({
          id, source: 'roblox-suite', description: 'Community best practices for ' + id, on: true,
        })),
        ...['roblox-architecture', 'roblox-luau-core', 'roblox-gui', 'roblox-game-design', 'roblox-growth-design', 'roblox-security'].map((id) => ({
          id, source: 'roblox-brain', description: 'Community Roblox architecture guide: ' + id, on: true,
        })),
      ],
    };

    const mk = (n, g, p, a = 90) => ({ id: n.length * 131 + p, name: n, players: p, approval: a, genre: g });
    const market = {
      at: now,
      sorts: {
        'top-trending': {
          name: 'Top Trending',
          games: [
            mk('Grow a Garden', 'Simulation', 248300, 94),
            mk('Dead Rails [Alpha]', 'Survival', 164900, 92),
            mk('Volcano Factory Tycoon', 'Tycoon', 58400, 91),
            mk('Rivals', 'PvP / Fighting', 112600, 89),
            mk('Fisch', 'Simulation', 88200, 93),
            mk('99 Nights in the Forest', 'Horror', 74500, 90),
            mk('Sky Grind Obby', 'Obby', 31200, 88),
            mk('Dandy\'s World', 'Horror', 96400, 91),
          ],
        },
        'up-and-coming': {
          name: 'Up-and-Coming',
          games: [
            mk('Midnight Diner Co-op', 'Horror', 14800, 93),
            mk('Magma Press Tycoon', 'Tycoon', 9200, 92),
            mk('Cloudrail Sprint', 'Obby', 6400, 89),
            mk('Mech Salvage Crew', 'Survival', 11500, 90),
            mk('Pet Bakery Rush', 'Simulation', 8100, 94),
          ],
        },
        'top-playing-now': {
          name: 'Top Playing Now',
          games: [
            mk('Brookhaven RP', 'Roleplay', 412000, 87),
            mk('Blox Fruits', 'Adventure', 368000, 91),
            mk('Grow a Garden', 'Simulation', 248300, 94),
            mk('Dress To Impress', 'Roleplay', 184000, 92),
            mk('Pet Simulator 99', 'Simulation', 98000, 90),
          ],
        },
      },
      genres: [
        { genre: 'Simulation', players: 940000, trending: 22, rising: 11 },
        { genre: 'Roleplay', players: 710000, trending: 9, rising: 4 },
        { genre: 'Horror', players: 390000, trending: 14, rising: 16 },
        { genre: 'Tycoon', players: 345000, trending: 11, rising: 13 },
        { genre: 'Obby', players: 295000, trending: 8, rising: 12 },
        { genre: 'Survival', players: 260000, trending: 10, rising: 9 },
        { genre: 'PvP / Fighting', players: 230000, trending: 7, rising: 5 },
      ],
    };

    const marketHistory = [
      { genres: [{ genre: 'Simulation', players: 780000 }] },
      { genres: [{ genre: 'Simulation', players: 825000 }] },
      { genres: [{ genre: 'Simulation', players: 860000 }] },
      { genres: [{ genre: 'Simulation', players: 910000 }] },
      { genres: [{ genre: 'Simulation', players: 940000 }] },
    ];

    const shorts = {
      'short-1': {
        id: 'short-1',
        stage: 'script',
        updatedAt: now - 1000 * 60 * 90,
        opts: { voice: 'af_heart', speed: 1.15, music: 'auto', title: true, layout: 'full' },
        audio: [true, true, true, true],
        shotUrls: [
          makeGameArt('SHOT 01 · HOOK', 'Kid freezes at breakfast table', '#1e1b18', '#3c2a21', '#ff6a13'),
          makeGameArt('SHOT 02 · TWIST', 'Glowing bell rings above head', '#1a2433', '#2d4661', '#5aa9e6'),
          makeGameArt('SHOT 03 · ESCALATION', 'Classmate whispers a joke', '#24182e', '#462659', '#f2b705'),
          makeGameArt('SHOT 04 · CLIFFHANGER', 'Principal walks in holding a rubber chicken', '#2b1919', '#57221d', '#8bc34a'),
        ],
        log: [
          { t: now - 1000 * 60 * 92, kind: 'status', text: 'Story written: "In this world, you can only laugh 3 times a day" (4 lines).' },
          { t: now - 1000 * 60 * 90, kind: 'status', text: 'Scene previews framed in Roblox Studio Shorts set.' },
        ],
        job: null,
        script: {
          title: 'In this world, you can only laugh 3 times a day',
          mood: 'funny',
          caption: 'What would you save your last laugh for? 😭',
          hashtags: ['roblox', 'inthistown', 'robloxstory', 'bricksmith'],
          lines: [
            { text: 'In this world, you can only laugh three times a day.', beat: 'hook', shot: 'Avatar covering mouth at breakfast table', set: 'House', camera: 'medium' },
            { text: 'It is 7 a.m., and I have already used two.', beat: 'hook', shot: 'Close-up holding up two fingers, panicked', set: 'House', camera: 'close' },
            { text: 'Every laugh rings a glowing bell above your head so everyone knows.', beat: 'rule', shot: 'Neighbor walking past with glowing golden bell', set: 'Street', camera: 'wide' },
            { text: 'Then my best friend sat next to me in math class and drew our teacher as a potato.', beat: 'twist', shot: 'Classroom desk reveal, avatar trying not to laugh', set: 'School', camera: 'close' },
          ],
        },
      },
      'short-2': {
        id: 'short-2',
        stage: 'script',
        updatedAt: now - 1000 * 60 * 60 * 5,
        opts: { voice: 'am_puck', speed: 1.2, music: 'auto', title: true, layout: 'full' },
        audio: [],
        shotUrls: [
          makeGameArt('SHOT 01 · HOOK', 'Shadow steps out from under streetlights', '#12151f', '#242b40', '#5aa9e6'),
          null,
          null,
        ],
        log: [{ t: now - 1000 * 60 * 60 * 5, kind: 'status', text: 'Story written: "In this town, your shadow keeps one secret…"' }],
        job: null,
        script: {
          title: 'In this town, your shadow keeps one secret…',
          mood: 'mysterious',
          caption: 'Would you look behind you? 👀',
          hashtags: ['roblox', 'inthistown', 'mystery'],
          lines: [
            { text: 'In this town, your shadow moves one second before you do.', beat: 'hook', shot: 'Avatar walking under flickering streetlight', set: 'Street', camera: 'wide' },
            { text: 'Everyone thinks it is just a glitch in the sun.', beat: 'rule', shot: 'Town square avatars waving with delayed shadows', set: 'Plaza', camera: 'medium' },
            { text: 'Until tonight, when my shadow turned around and started running.', beat: 'twist', shot: 'Shadow sprinting away while avatar stands frozen', set: 'Alley', camera: 'close' },
          ],
        },
      },
    };

    const media = {
      'lava-works': [
        { kind: 'image', name: 'icon_lava_works.svg', dataUrl: makeGameArt('LAVA WORKS', 'GAME ICON · 512×512', '#3a170c', '#1a0e0a', '#ff6a13') },
        { kind: 'image', name: 'thumb_01_eruption.svg', dataUrl: makeGameArt('2.5× SURGE!', 'THUMBNAIL 1 · CALDERA ERUPTION', '#5e1d0d', '#1e1410', '#ffb347') },
        { kind: 'image', name: 'thumb_02_factory.svg', dataUrl: makeGameArt('MAGMA PRESS MK.II', 'THUMBNAIL 2 · BLENDER HERO PROP', '#1d2b22', '#161411', '#8bc34a') },
      ],
    };

    return {
      projects,
      runs: {}, // pid -> { running, paused, stopReq }
      settings,
      skills,
      market,
      marketHistory,
      shorts,
      media,
      studio: { connected: true, studios: [{ id: 's1', name: 'LavaWorks.rbxl' }], selected: 's1', error: '' },
      blender: { connected: true, launching: false, version: '4.3.2', bridge: 'bricksmith-sim', exe: 'C:\\Program Files\\Blender Foundation\\Blender 4.3\\blender.exe' },
      phone: { url: 'http://192.168.1.42:7777/?t=demo-preview', qr: DEMO_QR, internetUrl: '', internetQr: '', internet: {} },
      lessons: '- Create every RemoteEvent inside Init() before client scripts yield.\n- Keep mobile UI buttons at least 48x48px with UICorner and UIScale.\n- Validate all purchase & currency math exclusively on the server.\n- Anchor every decorative world part after procedural placement.',
    };
  }

  let DB = createInitialState();

  // ---------------- smart local text helpers (zero AI APIs) ----------------
  function detectGenre(text = '', answers = {}) {
    const t = String(text).toLowerCase();
    const ansGenre = answers?.genre?.value?.[0];
    if (/tycoon|factory|shop|restaurant|diner|pizza|cafe|bakery|mine|empire/.test(t)) return 'Tycoon';
    if (/obby|parkour|climb|jump|rail|tower|speedrun/.test(t)) return 'Obby';
    if (/horror|scary|mimic|monster|night|ghost|haunt|backroom|creepy/.test(t)) return 'Horror';
    if (/pet|sim|click|hatch|garden|fish|farm|dig|collect/.test(t)) return 'Simulator';
    if (/defense|td|wave|turret|zombie/.test(t)) return 'Tower defense';
    if (/race|car|drift|kart|track|grapple|bike/.test(t)) return 'Racing';
    if (/pvp|fight|sword|arena|battle|duel|combat/.test(t)) return 'PvP / Fighting';
    if (/survive|island|craft|disaster|storm|shelter/.test(t)) return 'Survival';
    return ansGenre || 'Tycoon';
  }

  function inferTitle(text = '', fallback = 'My Roblox Game') {
    const clean = String(text || '').replace(/[^a-zA-Z0-9\s'-]/g, ' ').trim();
    if (!clean) return fallback;
    const stop = new Set(['i', 'want', 'a', 'an', 'the', 'game', 'where', 'you', 'make', 'build', 'with', 'that', 'is', 'in', 'on', 'of', 'for', 'my', 'to', 'and', 'about', 'like', 'roblox', 'me', 'pitch', 'ideas']);
    const words = clean.split(/\s+/).filter((w) => w.length > 2 && !stop.has(w.toLowerCase())).slice(0, 3);
    if (!words.length) return fallback;
    return words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  }

  function addUsage(p, inTok, outTok, cacheTok = 0) {
    p.usage = p.usage || { total: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, cost: 0, subscription: true }, byRole: {} };
    p.usage.total.input += inTok;
    p.usage.total.output += outTok;
    p.usage.total.cacheRead += cacheTok;
    emit('bs:event', { pid: p.id, type: 'usage', usage: p.usage });
  }

  // Stream simulated thinking -> typing text into Bricksmith's real liveFeed() UI
  async function streamAgent(pid, label, tier, codeOrText, opts = {}) {
    const model = tier === 'fast' ? 'bricksmith-fast' : 'bricksmith-smart';
    const provider = DB.settings.providers[DB.settings.activeProvider]?.label || 'Bricksmith AI';
    emit('bs:event', {
      pid,
      type: 'agent_event',
      label,
      ev: { type: 'agent', provider, model, tier, effort: tier === 'fast' ? 'low' : 'high' },
    });

    // Brief thinking phase with live word counter
    const thinkSteps = opts.thinkSteps ?? 3;
    for (let i = 1; i <= thinkSteps; i++) {
      if (opts.checkCancel && opts.checkCancel()) return false;
      emit('bs:event', {
        pid,
        type: 'agent_event',
        label,
        ev: { type: 'progress', phase: 'thinking', pct: Math.round((i / (thinkSteps + 8)) * 100), thinkingWords: i * 140 + Math.floor(Math.random() * 60), etaSecs: Math.max(2, (thinkSteps + 6 - i)) },
      });
      await sleep(opts.thinkMs ?? 240);
    }

    // Stream text / code chunks into "What it's writing"
    const chunks = opts.chunks ?? 12;
    const str = String(codeOrText || '');
    const stepSize = Math.max(12, Math.ceil(str.length / chunks));
    let shown = '';
    for (let pos = 0; pos < str.length; pos += stepSize) {
      if (opts.checkCancel && opts.checkCancel()) return false;
      const slice = str.slice(pos, pos + stepSize);
      shown += slice;
      const ratio = Math.min(1, shown.length / Math.max(1, str.length));
      emit('bs:event', {
        pid,
        type: 'agent_event',
        label,
        ev: { type: 'text', delta: slice },
      });
      emit('bs:event', {
        pid,
        type: 'agent_event',
        label,
        ev: { type: 'progress', phase: 'writing', pct: Math.round(25 + ratio * 73), tail: shown.slice(-480), etaSecs: Math.max(1, Math.round((1 - ratio) * 6)) },
      });
      await sleep(opts.writeMs ?? 130);
    }
    return true;
  }

  function makeDesignFor(p, extraFeedback = '') {
    const rawIdea = p.spark?.chosenPitch?.title || p.spark?.idea || p.brainstorm?.find((m) => m.role === 'user')?.text || p.name;
    const genre = detectGenre(rawIdea + ' ' + extraFeedback, p.answers);
    const title = p.spark?.chosenPitch?.title || (p.name && p.name !== 'Untitled game' ? p.name : `${inferTitle(rawIdea, 'Starlight')} ${genre}`);
    const vibe = p.answers?.vibe?.value?.[0] || 'Bright & cartoony';
    const note = extraFeedback ? `\n\n## Revision Applied\n- Incorporated your note: **${extraFeedback}**` : '';

    return {
      title,
      pitch: `An original ${vibe.toLowerCase()} Roblox ${genre.toLowerCase()} built around "${rawIdea.slice(0, 110)}" with instant 30-second fun and deep replayability.`,
      brief: `${genre} (${vibe})`,
      gdd_markdown: `# ${title}\n\n## Overview\n${p.spark?.chosenPitch?.hook || `Players jump straight into **${title}** with zero walls of text — an unmistakable visual landmark pulls them into the core loop in under 5 seconds.`}\n\n## Core Loop\n1. **Action:** Start the signature ${genre.toLowerCase()} mechanic right at spawn.\n2. **Reward:** Instant visual & audio feedback (coin pop, level chime, progress bar).\n3. **Upgrade:** Spend earnings on tangible power-ups and unlockable zones.\n4. **Escalation:** Every 4 minutes a live server event spices up the whole map.\n\n## Economy & Tuning\n| Unlock | Cost | Benefit |\n|---|---:|---|\n| Starter Gear | Free | Instant onboarding |\n| Tier 2 Upgrade | 100 | +125% speed / output |\n| Event Shield / Boost | 350 | Turns world events into bonus payouts |\n| Prestige Unlock | 2,000 | Permanent 2× multiplier + badge |${note}\n\n## Out of Scope (v1)\n- Player-to-player trading (planned for Update 2)`,
      art: {
        palette: genre === 'Horror' ? ['#121016', '#2c2233', '#d94635', '#f2b705', '#e8dfd5']
          : genre === 'Obby' ? ['#1d3557', '#48cae4', '#ff6a13', '#8bc34a', '#f1faee']
          : ['#2b1d16', '#ff6a13', '#ffb347', '#5aa9e6', '#f2ebdd'],
        materials: ['SmoothPlastic', 'Metal', 'Neon', 'Cobblestone'],
        lighting: genre === 'Horror' ? 'Moody midnight fog with flickering warm practical lights' : 'Crisp stylized daylight with warm rim highlights',
        ui_style: 'Chunky rounded cards, 48px+ phone touch targets, clear hierarchy',
      },
    };
  }

  function makePlanFor(p, extraFeedback = '') {
    const title = p.design?.title || p.name || 'Game';
    const tasks = [
      {
        id: 'T1', title: 'Config + DataService setup', kind: 'script', complexity: 'low', milestone: 1, status: 'pending',
        summary: '', instructions: `Create Config tables and DataStore persistence for ${title}.`,
        files: ['ReplicatedStorage.Shared.Config', 'ServerScriptService.Services.DataService'],
        acceptance: 'leaderstats populate on join and save cleanly.',
      },
      {
        id: 'T2', title: `${title} map & lighting`, kind: 'world', complexity: 'medium', milestone: 1, status: 'pending',
        summary: '', instructions: `Build spawn plaza, main playable zones, landmarks, and stylized lighting for ${title}.`,
        files: ['Workspace.Map', 'Lighting.Atmosphere'],
        acceptance: 'All parts anchored, spawn sightline unobstructed.',
      },
      {
        id: 'T3', title: 'Core gameplay loop & server events', kind: 'script', complexity: 'high', milestone: 2, status: 'pending',
        summary: '', instructions: 'Implement core loop mechanics, server-validated rewards, and timed world events.',
        files: ['ServerScriptService.Services.GameLoopService', 'ReplicatedStorage.Remotes'],
        acceptance: 'Core loop works end-to-end with zero server errors.',
      },
      {
        id: 'T4', title: 'Hero 3D prop in Blender', kind: 'model', complexity: 'medium', milestone: 2, status: 'pending',
        summary: '', instructions: 'Model centerpiece prop in Blender and import into Studio at exact stud scale.',
        files: ['ReplicatedStorage.Assets.HeroProp'],
        acceptance: 'Low-poly mesh under 4k tris, clean UV materials.',
      },
      {
        id: 'T5', title: 'Mobile-first HUD & upgrade shop', kind: 'ui', complexity: 'medium', milestone: 2, status: 'pending',
        summary: '', instructions: 'Create responsive HUD, shop drawer, and celebration banners for PC, phone, and gamepad.',
        files: ['ReplicatedStorage.Client.HudController', 'StarterGui.MainHud'],
        acceptance: 'Zero overlapping text on phone portrait and desktop.',
      },
    ];
    if (extraFeedback) {
      tasks.push({
        id: 'T6', title: `Custom tweak: ${extraFeedback.slice(0, 42)}`, kind: 'script', complexity: 'medium', milestone: 2, status: 'pending',
        summary: '', instructions: `Implement user revision request: ${extraFeedback}`,
        files: ['ServerScriptService.Services.CustomFeatureService'],
        acceptance: 'Verified working during Milestone 2 playtest.',
      });
    }
    return {
      contracts_markdown: `## Module Contracts for ${title}\n- \`ReplicatedStorage.Shared.Config\` — tuning numbers, upgrade prices, event cadence\n- \`ServerScriptService.Services.DataService\` — player saves & leaderstats\n- \`ServerScriptService.Services.GameLoopService\` — authoritative gameplay state\n- \`ReplicatedStorage.Client.HudController\` — responsive UI bound to server remotes`,
      milestones: [
        { id: 1, name: 'Foundations', goal: 'Data, config & playable map' },
        { id: 2, name: 'Core loop & polish', goal: 'Gameplay systems, 3D prop & UI' },
      ],
      tasks,
    };
  }

  function estimateFor(p) {
    const tasks = p?.plan?.tasks || [];
    const smart = tasks.filter((t) => t.complexity !== 'low').length;
    const fast = tasks.length - smart;
    const extra = (DB.settings.reviewPass ? 1 : 0) + (DB.settings.polishPass ? 1 : 0);
    return {
      tasks: tasks.length,
      smart,
      fast,
      extra,
      milestones: (p?.plan?.milestones || []).length,
    };
  }

  // ---------------- live multi-agent build simulator ----------------
  async function runSimulatedBuild(pid) {
    const p = DB.projects[pid];
    if (!p || !p.plan) return;

    // If all tasks are already done, reset them so "Run again" replays smoothly
    if (p.plan.tasks.every((t) => t.status === 'done')) {
      p.plan.tasks.forEach((t) => { t.status = 'pending'; t.summary = ''; });
      p.build.reviewed = false;
      p.build.polished = false;
      p.build.milestoneChecks = {};
      p.build.log = [];
    }

    const run = (DB.runs[pid] = { running: true, paused: false, stopReq: false });
    p.stage = 'build';
    p.build.status = 'running';
    p.build.error = '';
    p.updatedAt = Date.now();
    emit('bs:event', { pid, type: 'run', state: { running: true, paused: false } });
    emit('bs:event', { pid, type: 'project', project: p });

    const pushLog = (entry) => {
      p.build.log.push(entry);
      emit('bs:event', { pid, type: 'log', entry });
    };

    if (!p.build.foundation) {
      pushLog({ kind: 'status', text: 'Opening Roblox Studio place & installing Bricksmith foundation…' });
      await sleep(550);
      p.build.foundation = true;
      pushLog({ kind: 'status', text: 'Foundation installed (Remotes, Services loader, syntax verifier).' });
      emit('bs:event', { pid, type: 'project', project: p });
    }

    const waitIfPaused = async () => {
      while (run.paused && !run.stopReq) await sleep(200);
      return !run.stopReq;
    };

    const milestonesDone = new Set(Object.keys(p.build.milestoneChecks || {}).map(Number));

    for (const t of p.plan.tasks) {
      if (t.status === 'done') continue;
      if (!(await waitIfPaused())) break;

      t.status = 'running';
      const tier = t.complexity === 'low' ? 'fast' : 'smart';
      const modelName = tier === 'fast' ? 'bricksmith-fast' : 'bricksmith-smart';
      pushLog({ kind: 'agent', label: `${t.id} ${t.title}`, text: `Bricksmith AI / ${modelName} · ${tier} · effort ${t.complexity}` });
      emit('bs:event', { pid, type: 'project', project: p });

      // Tool call 1: inspect / read context
      await sleep(280);
      pushLog({ kind: 'tool', name: t.kind === 'model' ? 'blender_connect' : 'read_file', detail: t.files?.[0] || 'ReplicatedStorage.Shared.Config' });

      // Live streaming thinking + code writing
      const snippet = LUAU_SNIPPETS[t.kind] || LUAU_SNIPPETS.script;
      const ok = await streamAgent(pid, `${t.id} ${t.title}`, tier, snippet, {
        thinkSteps: 2,
        thinkMs: 260,
        chunks: 10,
        writeMs: 140,
        checkCancel: () => run.stopReq,
      });

      if (!ok || run.stopReq) {
        t.status = 'pending';
        break;
      }

      // Tool call 2: write / build in Studio
      const toolName = t.kind === 'model' ? 'blender_export_to_studio' : t.kind === 'world' ? 'execute_luau' : 'write_script';
      pushLog({ kind: 'tool', name: toolName, detail: (t.files && t.files[0]) || t.title });
      await sleep(260);
      pushLog({ kind: 'tool', name: 'luau_syntax_check', detail: '0 syntax errors · passed strict checks' });
      await sleep(220);

      t.status = 'done';
      t.summary = `Implemented ${t.title} (${(t.files || []).join(', ') || 'Studio workspace'}) and verified acceptance criteria.`;
      pushLog({ kind: 'task', id: t.id, state: 'done', text: t.title });
      addUsage(p, 4200, 1350, 18500);
      emit('bs:event', { pid, type: 'project', project: p });

      // Check if this completed a milestone
      const mTasks = p.plan.tasks.filter((x) => x.milestone === t.milestone);
      if (mTasks.every((x) => x.status === 'done') && !milestonesDone.has(t.milestone)) {
        milestonesDone.add(t.milestone);
        pushLog({ kind: 'status', text: `Running Milestone ${t.milestone} automated playtest in Roblox Studio…` });
        await sleep(700);
        p.build.milestoneChecks = { ...(p.build.milestoneChecks || {}), [t.milestone]: { ok: true } };
        pushLog({ kind: 'playtest', ok: true, text: `Milestone ${t.milestone} playtest ran 12s.\nErrors/warnings: 0 · Core loop verified.` });
        emit('bs:event', { pid, type: 'project', project: p });
      }
    }

    if (run.stopReq) {
      p.build.status = 'stopped';
      run.running = false;
      run.paused = false;
      pushLog({ kind: 'status', text: 'Build stopped by user. Completed tasks are saved.' });
      emit('bs:event', { pid, type: 'project', project: p });
      emit('bs:event', { pid, type: 'run', state: { running: false, paused: false } });
      return;
    }

    // Optional Code Review & Polish passes
    if (DB.settings.reviewPass && !p.build.reviewed) {
      pushLog({ kind: 'agent', label: 'Code Reviewer', text: 'Auditing server security, remote validation & memory leaks' });
      await sleep(650);
      p.build.reviewed = true;
      pushLog({ kind: 'playtest', ok: true, text: 'Code review passed: all remotes rate-limited & server-validated.' });
      emit('bs:event', { pid, type: 'project', project: p });
    }
    if (DB.settings.polishPass && !p.build.polished) {
      pushLog({ kind: 'agent', label: 'Polish Pass', text: 'Adding button hover tweens, particle bursts & onboarding arrow' });
      await sleep(650);
      p.build.polished = true;
      pushLog({ kind: 'playtest', ok: true, text: 'Polish pass complete: SFX, VFX & first-minute guidance installed.' });
      emit('bs:event', { pid, type: 'project', project: p });
    }

    p.build.status = 'done';
    p.stage = 'tweak';
    p.updatedAt = Date.now();
    run.running = false;
    run.paused = false;
    pushLog({ kind: 'status', text: `Build complete! "${p.name}" is ready in Roblox Studio — explore Launch kit, Live, or Lead tabs.` });
    emit('bs:event', { pid, type: 'project', project: p });
    emit('bs:event', { pid, type: 'run', state: { running: false, paused: false } });
    emit('bs:event', { pid, type: 'toast', text: `Simulated build finished for ${p.name}! Try Launch kit or Ask the Lead next.` });
  }

  // ---------------- IPC router ----------------
  async function invoke(ch, ...args) {
    switch (ch) {
      // Account & updates (unlocked showcase mode — no sign-in wall)
      case 'account:state':
        return {
          enforced: false,
          status: 'active',
          unlocked: true,
          user: { username: 'demo_builder', displayName: 'Preview Mode', email: 'demo@bricksmith.dev' },
          plan: 'studio (preview)',
          entitlements: { active: true },
          error: '',
        };
      case 'account:logout':
        emit('bs:event', { pid: null, type: 'toast', text: 'Preview mode stays signed in so you can explore every screen freely.' });
        return invoke('account:state');
      case 'account:open-site':
        window.open('../pricing.html', '_blank');
        return true;
      case 'update:state':
      case 'update:check':
        return { version: '0.1.5', from: 'release', status: 'current', isSource: false, repo: '' };

      // Core data
      case 'app:questions':
        return QUESTIONS;
      case 'settings:get':
        return DB.settings;
      case 'settings:set': {
        const patch = args[0] || {};
        if (patch.providers) {
          for (const [id, pv] of Object.entries(patch.providers)) {
            DB.settings.providers[id] = { ...(DB.settings.providers[id] || {}), ...pv };
            if ('key' in pv) {
              // Never store or send real API keys in the browser preview
              DB.settings.providers[id].hasKey = Boolean(pv.key);
              delete DB.settings.providers[id].key;
            }
          }
          delete patch.providers;
        }
        if (patch.vault) {
          DB.settings.vault = { ...(DB.settings.vault || {}), ...patch.vault };
          delete patch.vault;
        }
        Object.assign(DB.settings, patch);
        return DB.settings;
      }

      // Providers (100% local mock — zero network calls)
      case 'provider:detect':
        return { claude: '2.1.330 (Simulated)', codex: '0.14.0 (Simulated)', gemini: '1.8.0 (Simulated)', opencode: null, local: { ok: true, kind: 'Ollama', baseUrl: 'http://127.0.0.1:11434/v1', models: ['qwen2.5-coder:14b', 'qwen2.5-coder:7b', 'qwen3:14b'], label: 'Ollama (3 models)' } };
      case 'provider:detect-local':
        return { ok: true, kind: 'Ollama', baseUrl: 'http://127.0.0.1:11434/v1', models: ['qwen2.5-coder:14b', 'qwen2.5-coder:7b', 'qwen3:14b'], label: 'Ollama (3 models)' };
      case 'provider:test':
        await sleep(350);
        return 'Preview OK (simulated — no real AI tokens spent!)';
      case 'provider:models':
        await sleep(300);
        return ['bricksmith-smart', 'bricksmith-fast', 'claude-opus-5-6', 'claude-sonnet-5-6', 'gemini-4-neon-high'];

      // Studio & Blender
      case 'studio:refresh':
        return DB.studio;
      case 'studio:launch':
        await sleep(450);
        DB.studio.connected = true;
        DB.studio.selected = DB.studio.studios[0].id;
        return DB.studio;
      case 'studio:select':
        DB.studio.selected = args[0];
        return DB.studio;
      case 'studio:save':
        await sleep(250);
        return 'Place saved in Roblox Studio (simulated preview).';
      case 'studio:mcp-check':
        return { mcpEnabled: true, uploadsApproved: true };
      case 'studio:pick-file': {
        const p = DB.projects[args[0]];
        if (p) p.place = { kind: 'file', path: `C:\\Users\\demo\\Documents\\${p.id}.rbxl` };
        return p;
      }
      case 'studio:set-cloud': {
        const p = DB.projects[args[0]];
        const raw = String(args[1] || '').match(/\d{6,}/)?.[0] || '18492031442';
        if (p) p.place = { kind: 'cloud', placeId: raw };
        return p;
      }
      case 'studio:reset-place': {
        const p = DB.projects[args[0]];
        if (p) p.place = null;
        return p;
      }
      case 'blender:status':
        return DB.blender;
      case 'blender:launch':
        await sleep(350);
        DB.blender.connected = true;
        DB.blender.launching = false;
        return DB.blender;
      case 'blender:log':
        return '[10:14:02] Bricksmith Blender MCP bridge listening on 127.0.0.1:9876 (simulated preview)\n[10:14:04] Ready for 3D artist agent requests.';

      // Skills, Vault, Phone, Lessons
      case 'skills:list':
      case 'skills:reload':
        return DB.skills;
      case 'skills:set': {
        const patch = args[0] || {};
        if ('enabled' in patch) DB.skills.enabled = !!patch.enabled;
        if (patch.id) {
          const sk = DB.skills.skills.find((x) => x.id === patch.id);
          if (sk) sk.on = !!patch.on;
        }
        return DB.skills;
      }
      case 'skills:open-folder':
        throw new Error('In the desktop app, this opens your local Roblox skills folder.');
      case 'vault:open':
        return { manual: true, dir: `C:\\Users\\demo\\Documents\\Bricksmith Projects\\${args[0] || 'game'}\\Obsidian Vault (Desktop app feature)` };
      case 'vault:folder':
      case 'vault:get-obsidian':
      case 'project:open-folder':
        throw new Error('Desktop app opens this folder directly in Windows Explorer / macOS Finder.');
      case 'lessons:get':
        return DB.lessons;
      case 'phone:get':
        return DB.phone;
      case 'phone:set':
        DB.settings.phone = { ...(DB.settings.phone || {}), enabled: !!args[0] };
        DB.phone.url = args[0] ? 'http://192.168.1.42:7777/?t=demo-preview' : '';
        DB.phone.qr = args[0] ? DEMO_QR : '';
        return DB.phone;
      case 'phone:internet':
        DB.settings.phone = { ...(DB.settings.phone || {}), internet: !!args[0] };
        DB.phone.internetUrl = args[0] ? 'https://demo-preview.trycloudflare.com/?t=demo-token' : '';
        DB.phone.internetQr = args[0] ? DEMO_QR : '';
        return DB.phone;
      case 'phone:new-link':
        DB.phone.url = `http://192.168.1.42:7777/?t=demo-${Math.floor(1000 + Math.random() * 9000)}`;
        return DB.phone;
      case 'remote:open':
        await sleep(300);
        DB.settings.lastRemote = args[0];
        return true;

      // Projects CRUD
      case 'projects:list':
        return Object.values(DB.projects)
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
          .map((p) => ({ id: p.id, name: p.name, stage: p.stage, genre: p.genre, updatedAt: p.updatedAt }));
      case 'project:get': {
        const p = DB.projects[args[0]];
        if (!p) throw new Error('Project not found');
        const run = DB.runs[p.id] || { running: false, paused: false };
        return { project: p, run: { running: !!run.running, paused: !!run.paused }, estimate: p.plan ? estimateFor(p) : null, job: null };
      }
      case 'project:estimate': {
        const p = DB.projects[args[0]];
        return p?.plan ? estimateFor(p) : null;
      }
      case 'project:create': {
        const id = 'game-' + Date.now().toString(36);
        const p = {
          id,
          name: args[0] || 'Untitled game',
          genre: 'new',
          stage: 'spark',
          updatedAt: Date.now(),
          spark: { idea: '', pitches: [], chosenPitch: null },
          answers: {},
          followups: [],
          followupAnswers: {},
          design: null,
          plan: null,
          build: { status: 'idle', foundation: false, reviewed: false, polished: false, milestoneChecks: {}, log: [] },
          brainstorm: [],
          tweaks: [],
          launch: { playtests: [] },
          live: {},
          usage: { total: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, cost: 0, subscription: true }, byRole: {} },
        };
        DB.projects[id] = p;
        return p;
      }
      case 'project:update': {
        const p = DB.projects[args[0]];
        if (!p) throw new Error('Project not found');
        Object.assign(p, args[1] || {});
        if (p.answers?.genre?.value?.[0]) p.genre = p.answers.genre.value[0];
        p.updatedAt = Date.now();
        return p;
      }
      case 'project:delete':
        delete DB.projects[args[0]];
        return true;
      case 'project:import': {
        await sleep(800);
        const id = 'imported-' + Date.now().toString(36);
        const p = {
          id,
          name: 'Imported Studio Place',
          genre: 'Imported',
          stage: 'tweak',
          imported: true,
          updatedAt: Date.now(),
          build: { status: 'done', foundation: true, log: [] },
          tweaks: [
            { role: 'agent', text: 'Imported 14 scripts from your open Roblox Studio place (read-only scan). I mapped `CoinService`, `ShopGui`, and `MapLoader`. Ask me anything or request a change below!' },
          ],
          launch: { playtests: [] },
          live: {},
          usage: { total: { input: 9200, output: 2400, cacheRead: 0, cacheWrite: 0, cost: 0, subscription: true }, byRole: {} },
        };
        DB.projects[id] = p;
        return p;
      }
      case 'project:media':
        return DB.media[args[0]] || [];
      case 'media:open':
        emit('bs:event', { pid: args[0], type: 'toast', text: `In the desktop app, "${args[1]}" opens in your system image/video viewer.` });
        return true;

      // Brainstorm & Build Now
      case 'brainstorm:send': {
        const [pid, msg] = args;
        const p = DB.projects[pid];
        if (!p) throw new Error('Project not found');
        const genre = detectGenre(msg, p.answers);
        const title = p.name === 'Untitled game' ? `${inferTitle(msg, 'Neon')} ${genre}` : p.name;
        if (p.name === 'Untitled game') { p.name = title; p.genre = genre; }

        let reply = '';
        if (/recap/i.test(msg)) {
          reply = `Here's our **Plan so far** for **${p.name}**:\n- **Genre:** ${genre}\n- **Core hook:** Instant 5-second onboarding with a live world-event twist every 4 minutes\n- **Progression:** Currency, visible world upgrades, and prestige unlocks\n- **Devices:** Mobile-first chunky UI + PC & gamepad support\n\nEverything looks super buildable — press **Build now ▶** or **Make the plan first** whenever you're ready!`;
        } else if (/pitch|trend|chance|new developer/i.test(msg)) {
          reply = `Looking at today's Roblox charts, **${genre}** and **co-op job sims** have the strongest climb for solo devs right now. Here are 3 fresh twists:\n\n1. **Volcano Pizza Express** — deliver orders before lava cracks the road\n2. **Cloudrail Courier** — grind floating rails between sky islands on a 3-minute timer\n3. **3 AM Arcade Shift** — fix broken cabinets while spotting mimic customers\n\nPick a number or describe your own twist — then hit **Build now ▶**!`;
        } else {
          reply = `Love the direction for **${title}**! A **${genre}** built around *"${msg.slice(0, 90)}"* fits right into what's rising on Roblox discovery.\n\nTo lock in the feel, pick one:\n1. **Fast & chaotic** — 3-minute rounds with dramatic server-wide events\n2. **Chill & addictive** — endless upgrades, pets/unlocks, and prestige milestones\n3. **Co-op with friends** — shared base + team bonuses when 2–4 players work together\n\nReply with your pick (or press **Build now ▶** / **Make the plan first** to see the full Blueprint & live build!).`;
        }

        p.brainstorm = [...(p.brainstorm || []), { role: 'user', text: msg }];
        await streamAgent(pid, 'Brainstorm Partner', 'fast', reply, { thinkSteps: 2, thinkMs: 180, chunks: 9, writeMs: 90 });
        p.brainstorm = [...p.brainstorm, { role: 'agent', text: reply }];
        p.updatedAt = Date.now();
        addUsage(p, 1800, 420, 4200);
        return p;
      }

      case 'build:now': {
        const [pid, startImmediately] = args;
        const p = DB.projects[pid];
        if (!p) throw new Error('Project not found');
        await streamAgent(pid, 'Lead Designer', 'smart', '# Writing Game Design Document\n- Locking core loop, economy & art direction…', { thinkSteps: 2, thinkMs: 200, chunks: 6, writeMs: 90 });
        p.design = makeDesignFor(p);
        p.name = p.design.title;
        p.genre = detectGenre(p.design.title, p.answers);
        await streamAgent(pid, 'Architect', 'smart', '## Creating module contracts & ordered task list\n- Milestone 1: Foundations\n- Milestone 2: Core loop & UI', { thinkSteps: 2, thinkMs: 180, chunks: 6, writeMs: 90 });
        p.plan = makePlanFor(p);
        p.stage = startImmediately ? 'build' : 'blueprint';
        p.updatedAt = Date.now();
        addUsage(p, 8400, 2900, 12000);
        if (startImmediately) {
          setTimeout(() => runSimulatedBuild(pid), 250);
        }
        return p;
      }

      // Guided Idea -> Details -> Blueprint flow
      case 'ai:pitches': {
        const [pid, extra] = args;
        const p = DB.projects[pid];
        const genre = detectGenre((extra || '') + ' ' + (p.spark?.idea || ''), p.answers);
        await streamAgent(pid, 'Idea Scout', 'fast', `Scanning live ${genre} trends and drafting 5 original concepts…`, { thinkSteps: 2, thinkMs: 200, chunks: 5, writeMs: 100 });
        const vibe = p.answers?.vibe?.value?.[0] || 'Stylized';
        p.spark = p.spark || {};
        p.spark.pitches = [
          {
            title: 'Meteor Forge Tycoon',
            hook: 'Harvest falling sky-shards to power a glowing anvil factory before rival collectors snag them.',
            core_loop: 'Catch shards → smelt alloys → upgrade cranes → unlock orbital magnets',
            twist: 'Every 4 minutes a meteor shower shifts where the rarest ore lands.',
            why_it_works: 'Combines classic tycoon comfort with live shared map events.',
            scope: 'Small-to-medium v1 (6 machines, 1 island, 8 players).',
          },
          {
            title: 'Cloudrail Sprint',
            hook: 'High-speed magnetic rail parkour across floating brass islands.',
            core_loop: 'Grind rails → hit boost hops → beat server split records',
            twist: 'Live translucent ghost of the server #1 run races beside you.',
            why_it_works: 'Zero downtime between retries makes it super replayable.',
            scope: 'Compact 12-stage prototype with global timer.',
          },
          {
            title: 'Night Shift Aquarium',
            hook: 'Keep a deep-sea glass tunnel running until 6 AM while strange silhouettes swim past.',
            core_loop: 'Feed tanks → seal cracks → watch sonar → survive the midnight tide',
            twist: 'Co-op roles: one player watches sonar while friends patch leaks.',
            why_it_works: 'Co-op horror + job tasks is one of Roblox\'s fastest rising niches.',
            scope: 'Focused 1-building map with 4 anomalies.',
          },
          {
            title: 'Pocket Dragon Bakery',
            hook: 'Tiny elemental dragons bake pastries with fire, frost, and lightning ovens.',
            core_loop: 'Hatch dragons → assign to ovens → serve rush orders → expand café',
            twist: 'Matching dragon elements to recipes creates glowing combo desserts.',
            why_it_works: `${vibe} visuals + cute pets drive massive favorite rates.`,
            scope: 'Cozy single-street café with 8 dragon species.',
          },
          {
            title: 'Grapple Canyon Racers',
            hook: 'Swing, drift, and slingshot across canyon checkpoints with grappling hooks.',
            core_loop: 'Launch → hook corners for speed → unlock wild grapple trails',
            twist: 'Momentum carries from swings straight into wall-slides.',
            why_it_works: 'Tactile physics movement creates instant shareable clips.',
            scope: '3 canyon tracks + 8-player race queue.',
          },
        ];
        addUsage(p, 2600, 1100, 4000);
        return p;
      }

      case 'ai:score': {
        const p = DB.projects[args[0]];
        const idea = p.spark?.chosenPitch?.title || p.spark?.idea || p.name;
        await streamAgent(p.id, 'Market Critic', 'fast', `Comparing "${idea}" against live Roblox discovery charts…`, { thinkSteps: 2, thinkMs: 200, chunks: 5, writeMs: 90 });
        p.spark = p.spark || {};
        p.spark.score = {
          score: 86,
          verdict: `"${idea}" has a crisp 5-second hook and a strong twist that stands out from generic clones.`,
          strengths: ['Immediately readable goal in the first 30 seconds', 'Built-in recurring world event encourages 15+ minute sessions', 'Works cleanly on mobile touch screens and PC'],
          competitors: ['Classic single-loop tycoons', 'Static stage obbies without live events'],
          risks: ['Early pacing can drag if the first upgrade costs too much', 'Thumbnails must show the twist clearly in one frame'],
          improvements: ['Give players their first big win within 20 seconds', 'Add a visual server countdown timer to build hype before each event'],
        };
        addUsage(p, 1900, 620, 6000);
        return p;
      }

      case 'ai:followups': {
        const p = DB.projects[args[0]];
        await streamAgent(p.id, 'Producer', 'fast', 'Preparing 3 targeted design questions for your game…', { thinkSteps: 1, thinkMs: 220, chunks: 4, writeMs: 80 });
        p.followups = [
          { id: 'twist', question: 'How often should the main world event trigger?', options: ['Every 3 minutes (fast pace)', 'Every 5 minutes (balanced)', 'Triggered by player milestones'], multi: false },
          { id: 'first_min', question: 'How should new players be guided in the first 30 seconds?', options: ['Glowing floor beam to first action', 'Short 3-step checklist HUD', 'Friendly NPC waving at spawn'], multi: false },
          { id: 'social', question: 'What makes playing with friends extra fun?', options: ['Friend boost (+15% earnings)', 'Co-op bonus during world events', 'Global server leaderboard at spawn'], multi: true },
        ];
        return p;
      }

      case 'ai:design': {
        const [pid, feedback] = args;
        const p = DB.projects[pid];
        await streamAgent(pid, 'Lead Designer', 'smart', `Drafting game design document${feedback ? ' with your revisions' : ''}…`, { thinkSteps: 2, thinkMs: 220, chunks: 6, writeMs: 100 });
        p.design = makeDesignFor(p, feedback);
        p.name = p.design.title;
        p.genre = detectGenre(p.design.title, p.answers);
        p.stage = 'blueprint';
        if (feedback) p.plan = null;
        addUsage(p, 5200, 2100, 9000);
        return p;
      }

      case 'ai:plan': {
        const [pid, feedback] = args;
        const p = DB.projects[pid];
        await streamAgent(pid, 'Architect', 'smart', `Breaking "${p.design?.title || p.name}" into module contracts and builder tasks…`, { thinkSteps: 2, thinkMs: 220, chunks: 6, writeMs: 100 });
        p.plan = makePlanFor(p, feedback);
        p.stage = 'blueprint';
        addUsage(p, 4900, 1850, 14000);
        return p;
      }

      // Build controls
      case 'build:start': {
        const pid = args[0];
        if (!DB.runs[pid]?.running) {
          setTimeout(() => runSimulatedBuild(pid), 100);
        }
        return { running: true, paused: false };
      }
      case 'build:pause': {
        const [pid, paused] = args;
        if (DB.runs[pid]) {
          DB.runs[pid].paused = !!paused;
          emit('bs:event', { pid, type: 'run', state: { running: DB.runs[pid].running, paused: DB.runs[pid].paused } });
          return { running: DB.runs[pid].running, paused: DB.runs[pid].paused };
        }
        return { running: false, paused: false };
      }
      case 'build:stop': {
        const pid = args[0];
        if (DB.runs[pid]) DB.runs[pid].stopReq = true;
        return { running: false, paused: false };
      }
      case 'build:reset-task': {
        const [pid, tid] = args;
        const p = DB.projects[pid];
        const t = p?.plan?.tasks?.find((x) => x.id === tid);
        if (t) { t.status = 'pending'; t.summary = ''; p.build.status = 'paused'; }
        return p;
      }
      case 'job:cancel':
        return true;

      // Launch Kit agents
      case 'launch:playtest': {
        const [pid, focus] = args;
        const p = DB.projects[pid];
        DB.runs[pid] = { running: true, paused: false };
        emit('bs:event', { pid, type: 'run', state: { running: true, paused: false } });
        await streamAgent(pid, 'Playtester Agent', 'smart', `Launching Studio playtest${focus ? ` focusing on "${focus}"` : ''}…\n- Walking core loop (PC 1920x1080)\n- Auditing touch targets (iPhone portrait)\n- Testing gamepad navigation\n- Checking output console: 0 errors`, { thinkSteps: 2, thinkMs: 200, chunks: 7, writeMs: 120 });
        p.launch = p.launch || {};
        p.launch.playtests = [{
          at: Date.now(),
          report: `FOCUS: ${focus || 'Full core loop + PC/Phone/Gamepad audit'}\nBLOCKERS: none\nBUGS: Minor z-index overlap when opening Settings over Shop on tiny phones\nCONFUSING: Add a 2-second highlight pulse on the first affordable upgrade\nDEVICE: Mobile touch targets average 54px (great); gamepad A-button confirmed\nPRAISE: Smooth 60 FPS, punchy SFX, and instant first reward loop!`,
        }, ...(p.launch.playtests || [])];
        DB.runs[pid] = { running: false, paused: false };
        emit('bs:event', { pid, type: 'project', project: p });
        emit('bs:event', { pid, type: 'run', state: { running: false, paused: false } });
        emit('bs:event', { pid, type: 'toast', text: 'Simulated playtest complete! Review the report below.' });
        return p;
      }

      case 'launch:fix': {
        const pid = args[0];
        const p = DB.projects[pid];
        DB.runs[pid] = { running: true, paused: false };
        emit('bs:event', { pid, type: 'run', state: { running: true, paused: false } });
        await streamAgent(pid, 'Fixer Agent', 'smart', 'Patching ZIndex layering on ShopGui and adding first-upgrade highlight beam…\nRe-running playtest: 0 errors.', { thinkSteps: 1, thinkMs: 220, chunks: 6, writeMs: 110 });
        p.launch.playtests[0].report += '\n\n[FIXED BY BRICKSMITH] ZIndex layering resolved & pulsing starter beam added. Verification playtest passed with 0 errors.';
        DB.runs[pid] = { running: false, paused: false };
        emit('bs:event', { pid, type: 'project', project: p });
        emit('bs:event', { pid, type: 'run', state: { running: false, paused: false } });
        emit('bs:event', { pid, type: 'toast', text: 'Fixer resolved the playtest items and verified 0 errors!' });
        return p;
      }

      case 'launch:splash': {
        const [pid, extra] = args;
        const p = DB.projects[pid];
        DB.runs[pid] = { running: true, paused: false };
        emit('bs:event', { pid, type: 'run', state: { running: true, paused: false } });
        await streamAgent(pid, 'Splash Artist', 'smart', `Framing camera shots in Studio${extra ? ` (${extra})` : ''} and writing Roblox store copy…`, { thinkSteps: 2, thinkMs: 180, chunks: 5, writeMs: 110 });
        p.launch = p.launch || {};
        p.launch.splash = {
          text: `TITLE: ${p.name} 🔥 [NEW UPDATE]\nTAGLINE: Build fast. Shield up. Survive the surge!\nKEYWORDS: tycoon, volcano, factory, multiplayer, upgrades, rebirth\n\nShot 1 icon & 3 widescreen thumbnails saved to the Media gallery below.`,
        };
        DB.media[pid] = [
          { kind: 'image', name: `icon_${pid}.svg`, dataUrl: makeGameArt(p.name.toUpperCase(), 'GAME ICON · 512×512', '#3a170c', '#1a0e0a', '#ff6a13') },
          { kind: 'image', name: `thumb_01_${pid}.svg`, dataUrl: makeGameArt(extra ? extra.toUpperCase().slice(0, 22) : 'ACTION SHOT', 'THUMBNAIL 1 · 1920×1080', '#5e1d0d', '#1e1410', '#ffb347') },
          { kind: 'image', name: `thumb_02_${pid}.svg`, dataUrl: makeGameArt('UPGRADE & SURGE', 'THUMBNAIL 2 · 1920×1080', '#1d3557', '#161411', '#48cae4') },
        ];
        DB.runs[pid] = { running: false, paused: false };
        emit('bs:event', { pid, type: 'project', project: p });
        emit('bs:event', { pid, type: 'agent_event', label: 'Splash', ev: { type: 'media' } });
        emit('bs:event', { pid, type: 'run', state: { running: false, paused: false } });
        return p;
      }

      case 'launch:merchant': {
        const pid = args[0];
        const p = DB.projects[pid];
        DB.runs[pid] = { running: true, paused: false };
        emit('bs:event', { pid, type: 'run', state: { running: true, paused: false } });
        await streamAgent(pid, 'Merchant Agent', 'smart', 'Designing fair passes, building Shop UI, and wiring MarketplaceService.ProcessReceipt…', { thinkSteps: 2, thinkMs: 180, chunks: 6, writeMs: 100 });
        p.launch = p.launch || {};
        p.launch.merchant = {
          text: `FAIR SHOP INSTALLED (Server-validated ProcessReceipt):\n• 2× Earnings Pass — 149 Robux (convenience, never pay-to-win)\n• Auto-Collect Pass — 99 Robux\n• VIP Golden Trail & Tag — 199 Robux\n• Trigger Server Surge (Dev Product) — 49 Robux (benefits the whole server!)`,
        };
        DB.runs[pid] = { running: false, paused: false };
        emit('bs:event', { pid, type: 'project', project: p });
        emit('bs:event', { pid, type: 'run', state: { running: false, paused: false } });
        return p;
      }

      case 'launch:promo': {
        const pid = args[0];
        const p = DB.projects[pid];
        DB.runs[pid] = { running: true, paused: false };
        emit('bs:event', { pid, type: 'run', state: { running: true, paused: false } });
        await streamAgent(pid, 'Promo Director', 'fast', 'Recording 4 short vertical gameplay hooks and writing TikTok / Shorts scripts…', { thinkSteps: 1, thinkMs: 200, chunks: 5, writeMs: 100 });
        p.launch = p.launch || {};
        p.launch.promo = {
          text: `### 1. Game Explainer (18s)\n- **Hook (0–2s):** "I built a factory on an active volcano—and forgot to turn on the shield."\n- **Visual:** Wide shot of eruption siren → molten rocks hitting factory → switching shield ON for 2.5× cash rain.\n- **Caption:** Would you risk it for 2.5× profit? 🔥 #roblox #robloxdev\n\n### 2. Sound-Off Visual Hook (12s)\n- Giant caption: **"WAIT FOR THE 0:05 ERUPTION"** over escalating progress bar.`,
        };
        DB.runs[pid] = { running: false, paused: false };
        emit('bs:event', { pid, type: 'project', project: p });
        emit('bs:event', { pid, type: 'run', state: { running: false, paused: false } });
        return p;
      }

      // Live Ops
      case 'live:refresh': {
        const p = DB.projects[args[0]];
        await sleep(450);
        const prev = p.live?.stats || { name: p.name, playing: 128, visits: 9400, favorites: 520, approval: 89, up: 240, down: 29 };
        const nextPlaying = prev.playing + Math.floor(8 + Math.random() * 28);
        const nextVisits = prev.visits + Math.floor(140 + Math.random() * 380);
        const nextFavs = prev.favorites + Math.floor(12 + Math.random() * 30);
        p.live = p.live || {};
        p.live.stats = { ...prev, name: p.name, playing: nextPlaying, visits: nextVisits, favorites: nextFavs, updated: 'Just now (simulated)' };
        p.live.history = [...(p.live.history || []), { playing: nextPlaying, visits: nextVisits, favorites: nextFavs }].slice(-8);
        return p;
      }
      case 'live:attention': {
        const p = DB.projects[args[0]];
        await streamAgent(p.id, 'Liveops Analyst', 'fast', 'Analyzing player retention, approval ratio, and favorite conversion…', { thinkSteps: 1, thinkMs: 200, chunks: 5, writeMs: 90 });
        p.live = p.live || {};
        p.live.attention = {
          headline: `Healthy player momentum on ${p.name} — here are the 3 highest-impact next moves.`,
          items: [
            { title: 'Add a 5-minute Welcome Chest right by spawn', why: 'Boosts Day-1 return rate by rewarding players who stay past their first event.', priority: 'high', agent: 'change', request: 'Add a glowing 5-minute Welcome Chest near spawn.' },
            { title: 'A/B test an action-packed thumbnail', why: 'High-contrast orange + character reaction shots lift browse CTR.', priority: 'medium', agent: 'splash', request: 'Generate an action-packed thumbnail.' },
            { title: 'Schedule a weekend 2× event banner', why: 'Gives returning players a reason to invite friends on Saturday.', priority: 'low', agent: 'none', request: '' },
          ],
        };
        return p;
      }
      case 'live:act': {
        const [pid, idx] = args;
        const p = DB.projects[pid];
        const item = p.live?.attention?.items?.[idx];
        if (!item) return p;
        item.started = true;
        emit('bs:event', { pid, type: 'project', project: p });
        if (item.agent === 'splash') return invoke('launch:splash', pid, item.title);
        if (item.agent === 'merchant') return invoke('launch:merchant', pid, false);
        emit('bs:event', { pid, type: 'toast', text: `Handed "${item.title}" to Lead Dev! Check Step 08 · Lead.` });
        return invoke('tweak:send', pid, item.request || item.title);
      }

      // Lead (Ask / Change)
      case 'lead:ask': {
        const [pid, q] = args;
        const p = DB.projects[pid];
        p.tweaks = [...(p.tweaks || []), { role: 'user', mode: 'ask', text: q }];
        const answer = `I inspected the project scripts for **${p.name}**:\n• Data saving runs in \`ServerScriptService.Services.DataService\` using profile session locking and autosaves every 60 seconds plus on \`PlayerRemoving\`.\n• Regarding "${q.slice(0, 70)}": all client requests go through \`ReplicatedStorage.Remotes\` and are validated server-side before modifying currency or world state.\n• Switch to **Change** mode if you'd like me to edit this directly in Roblox Studio!`;
        await streamAgent(pid, 'Lead Dev (Read-only)', 'fast', answer, { thinkSteps: 1, thinkMs: 200, chunks: 7, writeMs: 90 });
        p.tweaks = [...p.tweaks, { role: 'agent', text: answer }];
        addUsage(p, 1400, 340, 9000);
        return p;
      }

      case 'tweak:send': {
        const [pid, req] = args;
        const p = DB.projects[pid];
        p.tweaks = [...(p.tweaks || []), { role: 'user', text: req }];
        DB.runs[pid] = { running: true, paused: false };
        emit('bs:event', { pid, type: 'run', state: { running: true, paused: false } });
        const snippet = `-- Lead Developer applying change: ${req.slice(0, 60)}\n-- 1. Editing target Luau modules in Studio\n-- 2. Running syntax check (0 errors)\n-- 3. Running quick 8s playtest verification\n-- Result: Verified working cleanly!`;
        await streamAgent(pid, 'Lead Developer', 'smart', snippet, { thinkSteps: 2, thinkMs: 200, chunks: 7, writeMs: 110 });
        p.tweaks = [...p.tweaks, { role: 'agent', text: `Done! I applied "${req}" inside Roblox Studio, verified Luau syntax (0 errors), and ran a quick playtest to confirm everything works on PC and phone.` }];
        DB.runs[pid] = { running: false, paused: false };
        addUsage(p, 3800, 1200, 16000);
        emit('bs:event', { pid, type: 'project', project: p });
        emit('bs:event', { pid, type: 'run', state: { running: false, paused: false } });
        return p;
      }

      // Roblox publish / save
      case 'roblox:link': {
        const [pid, link] = args;
        const p = DB.projects[pid];
        const placeId = String(link).match(/\d{6,}/)?.[0] || '18492031442';
        p.roblox = { placeId, universeId: '639201844', name: p.name, autoSave: true, agentsPublish: false, history: [] };
        return p;
      }
      case 'roblox:settings': {
        const [pid, patch] = args;
        const p = DB.projects[pid];
        if (patch.unlink) p.roblox = {};
        else p.roblox = { ...(p.roblox || {}), ...patch };
        return p;
      }
      case 'roblox:send': {
        const [pid, publish, notes] = args;
        const p = DB.projects[pid];
        await sleep(550);
        p.roblox = p.roblox || { placeId: '18492031442', universeId: '639201844', name: p.name, autoSave: true, history: [] };
        const nextVer = ((p.roblox.history || [])[p.roblox.history.length - 1]?.version || 12) + 1;
        p.roblox.history = [...(p.roblox.history || []), { at: Date.now(), kind: publish ? 'publish' : 'save', version: nextVer, by: 'you', notes: notes || (publish ? 'Live release' : 'Checkpoint') }];
        return {
          text: publish
            ? `Simulated publish: "${p.name}" is now live as v${nextVer}!`
            : `Simulated save: "${p.name}" saved to Roblox as v${nextVer} (not live yet).`,
          project: p,
        };
      }
      case 'roblox:key':
        DB.settings.hasRobloxKey = Boolean(args[0]);
        return DB.settings;
      case 'roblox:key-test':
        return { canSave: true, canPublish: true, name: 'Demo Open Cloud Key' };
      case 'roblox:key-help':
        throw new Error('In the desktop app, this opens create.roblox.com/dashboard/credentials.');

      // Market
      case 'market:get':
        if (args[0]) await sleep(350);
        return DB.market;
      case 'market:history':
        return DB.marketHistory;
      case 'market:review': {
        const url = String(args[0] || '');
        await sleep(750);
        const slug = url.split('/').filter(Boolean).pop()?.replace(/-/g, ' ') || 'Roblox Experience';
        return {
          stats: {
            name: /^\d+$/.test(slug) ? `Place #${slug}` : slug.slice(0, 32),
            playing: 1840,
            visits: 420500,
            approval: 88,
            icon: makeGameArt('GAME', 'ICON', '#2b1d16', '#161411', '#ff6a13'),
          },
          review: {
            score: 82,
            summary: 'Strong core premise with healthy session times, held back slightly by a slow first 45 seconds and dark mobile thumbnails.',
            scores: { concept: 88, store_page: 74, onboarding: 76, retention: 85, monetization: 86 },
            wins: ['Clear progression goals keep mid-game players engaged', 'High like-to-dislike ratio (88%) signals good game feel'],
            fixes: ['Brighten thumbnails with clearer foreground silhouette', 'Guide new players to their first reward in under 15 seconds'],
          },
        };
      }

      // Shorts
      case 'shorts:meta':
        return {
          voices: [
            { id: 'af_heart', name: 'Heart', note: 'US female, warm (best quality)', speed: 1.15 },
            { id: 'af_jessica', name: 'Jessica', note: 'US female, punchy story cadence', speed: 1.25 },
            { id: 'am_puck', name: 'Puck', note: 'US male, playful & upbeat', speed: 1.2 },
            { id: 'bm_george', name: 'George', note: 'UK male, mysterious narrator', speed: 1.1 },
          ],
          lengths: { 30: '≈30 seconds', 60: '≈60 seconds', 90: '≈90 seconds', 120: '≈2 minutes' },
        };
      case 'shorts:list':
        return Object.values(DB.shorts)
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
          .map((x) => ({
            id: x.id,
            title: x.script?.title || 'Untitled Short',
            stage: x.stage,
            secs: x.video?.secs,
            updatedAt: x.updatedAt,
            thumb: x.shotUrls?.[0] || '',
            job: x.job,
          }));
      case 'shorts:get':
        return DB.shorts[args[0]];
      case 'shorts:create': {
        const opts = args[0] || {};
        const id = 'short-' + Date.now().toString(36);
        const s = {
          id,
          stage: 'script',
          updatedAt: Date.now(),
          opts: { voice: opts.voice || 'af_heart', speed: opts.speed || 1.2, music: opts.music || 'auto', title: true, layout: 'full' },
          idea: opts.idea || '',
          format: opts.format || 'town',
          audio: [],
          shotUrls: [],
          log: [],
          job: null,
          script: null,
        };
        DB.shorts[id] = s;
        return s;
      }
      case 'shorts:write': {
        const [id, note] = args;
        const s = DB.shorts[id];
        if (!s) throw new Error('Short not found');
        s.job = 'Writing story…';
        emit('bs:shorts', { id, type: 'short', short: s });
        emit('bs:shorts', { id, type: 'progress', pct: 35, text: 'Drafting hook, rule, and twist…' });
        await sleep(550);
        const opener = s.format === 'world' ? 'In this world' : 'In this town';
        const topic = s.idea || 'your pet can talk for one minute a year';
        s.script = {
          title: `${opener}, ${topic}`,
          mood: note && /scary|dark|horror/i.test(note) ? 'mysterious' : 'funny',
          caption: `Wait for the ending 😭${note ? ' (' + note + ')' : ''}`,
          hashtags: ['roblox', 'inthistown', 'robloxshorts', 'bricksmith'],
          lines: [
            { text: `${opener}, ${topic}.`, beat: 'hook', shot: 'Avatar staring in shock inside bright Roblox room', set: 'House', camera: 'medium' },
            { text: 'Every year my dog wastes his whole minute asking for cheese.', beat: 'rule', shot: 'Blocky golden dog holding a giant cheese wedge', set: 'Kitchen', camera: 'close' },
            { text: 'Except today, he looked straight at the locked basement door and whispered: do not open it.', beat: 'twist', shot: 'Dramatic zoom on basement door with flickering hallway light', set: 'Hallway', camera: 'close' },
          ],
        };
        s.shotUrls = s.script.lines.map((l, idx) => makeGameArt(`SHOT 0${idx + 1} · ${l.beat.toUpperCase()}`, l.shot, '#1e1b18', '#2f2923', '#ff6a13'));
        s.job = null;
        s.updatedAt = Date.now();
        s.log.push({ t: Date.now(), kind: 'status', text: `Story written: "${s.script.title}" (${s.script.lines.length} lines).` });
        emit('bs:shorts', { id, type: 'short', short: s });
        return s;
      }
      case 'shorts:make': {
        const id = args[0];
        const s = DB.shorts[id];
        if (!s) throw new Error('Short not found');
        s.job = 'Making Short (simulated)…';
        emit('bs:shorts', { id, type: 'short', short: s });
        const steps = [
          [25, 'Recording local narration voice lines…'],
          [55, 'Building scene sets in Roblox Studio Shorts place…'],
          [85, 'Recording animated Roblox avatars & camera moves…'],
          [100, 'Compositing 1080×1920 MP4 + animated captions…'],
        ];
        for (const [pct, text] of steps) {
          emit('bs:shorts', { id, type: 'progress', pct, text });
          await sleep(500);
        }
        s.audio = (s.script?.lines || []).map(() => true);
        s.job = null;
        s.stage = 'done';
        s.log.push({ t: Date.now(), kind: 'status', text: 'Simulated Short pipeline complete! In the desktop app, a full 1080×1920 MP4 with voice & captions is saved to your Videos folder.' });
        emit('bs:shorts', { id, type: 'short', short: s });
        emit('bs:event', { pid: null, type: 'toast', text: 'Simulated Short built! Desktop Bricksmith exports a real 1080×1920 MP4.' });
        return s;
      }
      case 'shorts:update': {
        const [id, patch] = args;
        const s = DB.shorts[id];
        if (!s) return null;
        if (patch.opts) s.opts = { ...(s.opts || {}), ...patch.opts };
        if (patch.lines && s.script) s.script.lines = patch.lines;
        return s;
      }
      case 'shorts:cancel': {
        const s = DB.shorts[args[0]];
        if (s) s.job = null;
        emit('bs:shorts', { id: args[0], type: 'short', short: s });
        return true;
      }
      case 'shorts:delete':
        delete DB.shorts[args[0]];
        return true;
      case 'shorts:preview-voice': {
        // Use browser speechSynthesis if available so voice preview actually speaks at zero cost!
        if ('speechSynthesis' in window) {
          try {
            window.speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance('In this town, your Roblox game builds itself.');
            u.rate = Number(args[1]) || 1.1;
            window.speechSynthesis.speak(u);
          } catch {}
        }
        // Return a tiny silent WAV data URI so new Audio(src).play() succeeds cleanly
        return 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      }
      case 'shorts:folder':
      case 'shorts:pick-music':
        throw new Error('Desktop app opens your local music/videos folder.');

      default:
        return null;
    }
  }

  window.bs = {
    invoke: async (ch, ...args) => clone(await invoke(ch, ...args)),
    on: (ch, fn) => {
      (listeners[ch] = listeners[ch] || []).push(fn);
      return () => { listeners[ch] = (listeners[ch] || []).filter((x) => x !== fn); };
    },
  };

  // Helper hooks for demo banner & parent website iframe communication
  window.__bsDemo = {
    db: () => DB, // for the newer parts in app.js
    startLiveBuild: (pid = 'lava-works') => {
      if (!DB.runs[pid]?.running) runSimulatedBuild(pid);
    },
    reset: () => {
      Object.values(DB.runs).forEach((r) => { r.stopReq = true; });
      DB = createInitialState();
      window.location.reload();
    },
  };
})();

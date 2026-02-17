import * as THREE from 'three';

// ============================================================
// GLUCORELIX STUDY EXPLORER - 3D Immersive Learning Game
// ============================================================

// --- Game State ---
const state = {
    score: 0,
    zonesCompleted: new Set(),
    terminalInteractions: new Set(),
    currentZone: 'atrium',
    panelOpen: false,
    quizOpen: false,
    gameStarted: false,
    pointerLocked: false,
};

// --- DOM Elements ---
const dom = {
    loadingScreen: document.getElementById('loading-screen'),
    loadingBar: document.getElementById('loading-bar'),
    loadingText: document.getElementById('loading-text'),
    startScreen: document.getElementById('start-screen'),
    startBtn: document.getElementById('start-btn'),
    hud: document.getElementById('hud'),
    zoneName: document.getElementById('zone-name'),
    zoneDesc: document.getElementById('zone-desc'),
    scoreDisplay: document.getElementById('score-display'),
    progressDisplay: document.getElementById('progress-display'),
    progressBarContainer: document.getElementById('progress-bar-container'),
    progressBarFill: document.getElementById('progress-bar-fill'),
    crosshair: document.getElementById('crosshair'),
    interactPrompt: document.getElementById('interact-prompt'),
    infoPanel: document.getElementById('info-panel'),
    infoTitle: document.getElementById('info-title'),
    infoContent: document.getElementById('info-content'),
    closePanelBtn: document.getElementById('close-panel-btn'),
    quizPanel: document.getElementById('quiz-panel'),
    quizZoneLabel: document.getElementById('quiz-zone-label'),
    quizQuestion: document.getElementById('quiz-question'),
    quizOptions: document.getElementById('quiz-options'),
    quizFeedback: document.getElementById('quiz-feedback'),
    quizNextBtn: document.getElementById('quiz-next-btn'),
    minimap: document.getElementById('minimap'),
    minimapCanvas: document.getElementById('minimap-canvas'),
    notification: document.getElementById('notification'),
    completionScreen: document.getElementById('completion-screen'),
    finalScore: document.getElementById('final-score'),
    finalSummary: document.getElementById('final-summary'),
    restartBtn: document.getElementById('restart-btn'),
};

// --- Three.js Setup ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1628);
scene.fog = new THREE.FogExp2(0x0a1628, 0.012);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 1.7, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
document.body.insertBefore(renderer.domElement, document.body.firstChild);

// --- Lighting ---
const ambientLight = new THREE.AmbientLight(0x1a2a4a, 0.6);
scene.add(ambientLight);

const mainLight = new THREE.DirectionalLight(0xffffff, 0.4);
mainLight.position.set(10, 20, 10);
scene.add(mainLight);

// Hemisphere light for better color variation
const hemiLight = new THREE.HemisphereLight(0x00b0ff, 0x0a1628, 0.3);
scene.add(hemiLight);

// --- Materials Library ---
const materials = {
    floor: new THREE.MeshStandardMaterial({ color: 0x0d1f3c, roughness: 0.8, metalness: 0.2 }),
    wall: new THREE.MeshStandardMaterial({ color: 0x152238, roughness: 0.7, metalness: 0.3 }),
    ceiling: new THREE.MeshStandardMaterial({ color: 0x0a1628, roughness: 0.9 }),
    terminal: new THREE.MeshStandardMaterial({ color: 0x1a3a5c, roughness: 0.3, metalness: 0.7 }),
    terminalScreen: new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 0.5, roughness: 0.1 }),
    terminalActive: new THREE.MeshStandardMaterial({ color: 0x00ff88, emissive: 0x00ff88, emissiveIntensity: 0.8, roughness: 0.1 }),
    terminalDone: new THREE.MeshStandardMaterial({ color: 0x546e7a, emissive: 0x546e7a, emissiveIntensity: 0.2, roughness: 0.4 }),
    glowBlue: new THREE.MeshStandardMaterial({ color: 0x00b0ff, emissive: 0x00b0ff, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }),
    glowGreen: new THREE.MeshStandardMaterial({ color: 0x66bb6a, emissive: 0x66bb6a, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }),
    glowOrange: new THREE.MeshStandardMaterial({ color: 0xff9800, emissive: 0xff9800, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }),
    glowPurple: new THREE.MeshStandardMaterial({ color: 0xce93d8, emissive: 0xce93d8, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }),
    glowTeal: new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }),
    glowGold: new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xffd54f, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }),
    pillar: new THREE.MeshStandardMaterial({ color: 0x1a2a4a, roughness: 0.5, metalness: 0.5 }),
};

// --- Collision System ---
const colliders = []; // Array of Box3 for wall collisions
const interactables = []; // Array of { mesh, id, zone, type, terminalIndex }

function addCollider(mesh) {
    const box = new THREE.Box3().setFromObject(mesh);
    colliders.push(box);
}

// --- World Building ---
function buildWorld() {
    // Ground plane
    const groundGeo = new THREE.PlaneGeometry(200, 200);
    const ground = new THREE.Mesh(groundGeo, materials.floor);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Grid lines on floor
    const gridHelper = new THREE.GridHelper(200, 100, 0x0d2847, 0x0d2847);
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    // Build central atrium
    buildAtrium();

    // Build 6 zones
    buildZone1_Awareness();
    buildZone2_Drivers();
    buildZone3_Barriers();
    buildZone4_Segmentation();
    buildZone5_Messages();
    buildZone6_Adoption();

    // Decorative elements
    buildDecorations();
}

function createWall(width, height, depth, x, y, z, material = materials.wall) {
    const geo = new THREE.BoxGeometry(width, height, depth);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    addCollider(mesh);
    return mesh;
}

function createTerminal(x, y, z, rotY, id, zone, terminalIndex) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotY;

    // Base pedestal
    const baseGeo = new THREE.BoxGeometry(0.6, 1.0, 0.4);
    const base = new THREE.Mesh(baseGeo, materials.terminal);
    base.position.y = 0.5;
    base.castShadow = true;
    group.add(base);

    // Screen
    const screenGeo = new THREE.BoxGeometry(0.5, 0.4, 0.05);
    const screen = new THREE.Mesh(screenGeo, materials.terminalScreen);
    screen.position.set(0, 1.15, 0.18);
    screen.rotation.x = -0.2;
    group.add(screen);

    // Glow point light
    const glow = new THREE.PointLight(0x00e5ff, 0.5, 3);
    glow.position.set(0, 1.3, 0.3);
    group.add(glow);

    scene.add(group);

    // Add screen as interactable
    const worldPos = new THREE.Vector3();
    screen.getWorldPosition(worldPos);

    interactables.push({
        mesh: screen,
        group: group,
        id: id,
        zone: zone,
        type: 'terminal',
        terminalIndex: terminalIndex,
        light: glow,
    });

    addCollider(base);
    return group;
}

function createGlowStrip(x1, z1, x2, z2, color, height = 0.05) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const length = Math.sqrt(dx * dx + dz * dz);
    const angle = Math.atan2(dx, dz);

    const geo = new THREE.BoxGeometry(0.1, height, length);
    const mat = new THREE.MeshStandardMaterial({
        color: color, emissive: color, emissiveIntensity: 0.8,
        transparent: true, opacity: 0.7
    });
    const strip = new THREE.Mesh(geo, mat);
    strip.position.set((x1 + x2) / 2, height / 2, (z1 + z2) / 2);
    strip.rotation.y = angle;
    scene.add(strip);

    // Add point light along strip
    const light = new THREE.PointLight(color, 0.3, 5);
    light.position.set((x1 + x2) / 2, 0.5, (z1 + z2) / 2);
    scene.add(light);
}

function createZoneSign(text, x, y, z, rotY, color) {
    // Create a canvas texture for the sign
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0a1628';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#' + color.toString(16).padStart(6, '0');
    ctx.lineWidth = 3;
    ctx.strokeRect(5, 5, 502, 118);
    ctx.font = 'bold 36px Segoe UI, sans-serif';
    ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 64);

    const texture = new THREE.CanvasTexture(canvas);
    const geo = new THREE.PlaneGeometry(3, 0.75);
    const mat = new THREE.MeshStandardMaterial({
        map: texture, emissive: new THREE.Color(color), emissiveIntensity: 0.3,
        transparent: true, side: THREE.DoubleSide
    });
    const sign = new THREE.Mesh(geo, mat);
    sign.position.set(x, y, z);
    sign.rotation.y = rotY;
    scene.add(sign);
}

function buildAtrium() {
    const R = 10; // Atrium radius
    const wallH = 4;
    const wallThick = 0.3;

    // Create hexagonal walls with openings for corridors
    const angles = [0, Math.PI / 3, 2 * Math.PI / 3, Math.PI, 4 * Math.PI / 3, 5 * Math.PI / 3];
    const corridorWidth = 3;

    for (let i = 0; i < 6; i++) {
        const a = angles[i];
        const nextA = angles[(i + 1) % 6];
        const midA = (a + nextA) / 2;

        // Wall segment - left of corridor
        const leftStart = a;
        const leftEnd = midA - 0.15;
        createCurvedWallSegment(R, wallH, wallThick, leftStart, leftEnd, 8);

        // Wall segment - right of corridor
        const rightStart = midA + 0.15;
        const rightEnd = nextA;
        createCurvedWallSegment(R, wallH, wallThick, rightStart, rightEnd, 8);
    }

    // Central pillar
    const pillarGeo = new THREE.CylinderGeometry(0.8, 0.8, wallH, 6);
    const pillar = new THREE.Mesh(pillarGeo, materials.pillar);
    pillar.position.set(0, wallH / 2, 0);
    scene.add(pillar);
    addCollider(pillar);

    // Glowing ring around pillar
    const ringGeo = new THREE.TorusGeometry(1.2, 0.05, 8, 32);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 1 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(0, 2.5, 0);
    ring.rotation.x = Math.PI / 2;
    scene.add(ring);

    const ring2 = ring.clone();
    ring2.position.y = 1.5;
    scene.add(ring2);

    // Central light
    const centralLight = new THREE.PointLight(0x00e5ff, 1, 15);
    centralLight.position.set(0, 3, 0);
    scene.add(centralLight);

    // Welcome terminal
    createTerminal(0, 0, -3, 0, 'welcome', 'atrium', 0);
}

function createCurvedWallSegment(radius, height, thickness, startAngle, endAngle, segments) {
    const angleStep = (endAngle - startAngle) / segments;
    for (let i = 0; i < segments; i++) {
        const a1 = startAngle + i * angleStep;
        const a2 = startAngle + (i + 1) * angleStep;
        const midA = (a1 + a2) / 2;

        const x = Math.sin(midA) * radius;
        const z = Math.cos(midA) * radius;
        const segLen = 2 * radius * Math.sin(angleStep / 2) + 0.1;

        const geo = new THREE.BoxGeometry(segLen, height, thickness);
        const wall = new THREE.Mesh(geo, materials.wall);
        wall.position.set(x, height / 2, z);
        wall.rotation.y = midA;
        wall.castShadow = true;
        scene.add(wall);
        addCollider(wall);
    }
}

// --- Zone Builders ---
// Each zone is positioned at a hex vertex direction from center, with a corridor leading to a room

const ZONE_DISTANCE = 22;
const ZONE_ROOM_SIZE = 8;

function getZoneCenter(index) {
    const angle = (index * Math.PI / 3) + Math.PI / 6;
    return {
        x: Math.sin(angle) * ZONE_DISTANCE,
        z: Math.cos(angle) * ZONE_DISTANCE,
        angle: angle
    };
}

function buildCorridor(fromX, fromZ, toX, toZ, color) {
    const dx = toX - fromX;
    const dz = toZ - fromZ;
    const length = Math.sqrt(dx * dx + dz * dz);
    const angle = Math.atan2(dx, dz);

    // Corridor floor highlight
    createGlowStrip(fromX - 0.5, fromZ, toX - 0.5, toZ, color);
    createGlowStrip(fromX + 0.5, fromZ, toX + 0.5, toZ, color);

    // Corridor walls
    const wallOffset = 1.8;
    for (let t = 0.2; t < 0.8; t += 0.15) {
        const cx = fromX + dx * t;
        const cz = fromZ + dz * t;
        const perpX = -Math.cos(angle) * wallOffset;
        const perpZ = Math.sin(angle) * wallOffset;

        createWall(0.2, 3.5, 1.5, cx + perpX, 1.75, cz + perpZ);
        createWall(0.2, 3.5, 1.5, cx - perpX, 1.75, cz - perpZ);
    }
}

function buildZoneRoom(center, color, glowMat, zoneName, zoneDesc, zoneId, terminals) {
    const { x, z, angle } = center;
    const S = ZONE_ROOM_SIZE;

    // Room walls
    const wallH = 4;
    createWall(S, wallH, 0.3, x, wallH / 2, z + S / 2);      // back
    createWall(S, wallH, 0.3, x, wallH / 2, z - S / 2);      // front
    createWall(0.3, wallH, S, x + S / 2, wallH / 2, z);      // right
    createWall(0.3, wallH, S, x - S / 2, wallH / 2, z);      // left

    // Remove front wall section for entrance (create gap)
    // Actually let's just make the front wall shorter with a gap
    // We'll rebuild front as two halves
    // Remove the full front wall - let's adjust: skip front wall and build two sides
    scene.remove(scene.children[scene.children.length - 3]); // remove the front wall we just added
    colliders.pop(); // remove its collider too

    // Front wall - left half
    createWall(S / 2 - 1.5, wallH, 0.3, x - S / 4 - 0.75, wallH / 2, z - S / 2);
    // Front wall - right half
    createWall(S / 2 - 1.5, wallH, 0.3, x + S / 4 + 0.75, wallH / 2, z - S / 2);

    // Zone color accent strips
    const stripH = 0.15;
    const stripGeo = new THREE.BoxGeometry(S - 0.5, stripH, 0.05);
    const strip = new THREE.Mesh(stripGeo, glowMat);
    strip.position.set(x, 2.5, z + S / 2 - 0.1);
    scene.add(strip);

    // Zone light
    const light = new THREE.PointLight(color, 0.8, 12);
    light.position.set(x, 3.5, z);
    scene.add(light);

    // Sign above entrance
    createZoneSign(zoneName, x, 3.2, z - S / 2 + 0.2, 0, color);

    // Build corridor from atrium
    const corridorStart = {
        x: Math.sin(angle) * 11,
        z: Math.cos(angle) * 11
    };
    buildCorridor(corridorStart.x, corridorStart.z, x, z - S / 2 + 1, color);

    // Add terminals
    terminals.forEach((t, i) => {
        createTerminal(x + t.ox, 0, z + t.oz, t.rot, `${zoneId}_t${i}`, zoneId, i);
    });
}

function buildZone1_Awareness() {
    const center = getZoneCenter(0);
    buildZoneRoom(center, 0x00b0ff, materials.glowBlue, 'AWARENESS HUB', 'Awareness and perception findings', 'awareness', [
        { ox: -2.5, oz: 0, rot: Math.PI / 2 },
        { ox: 2.5, oz: 0, rot: -Math.PI / 2 },
        { ox: 0, oz: 2.5, rot: Math.PI },
    ]);
}

function buildZone2_Drivers() {
    const center = getZoneCenter(1);
    buildZoneRoom(center, 0x66bb6a, materials.glowGreen, 'DRIVER DISCOVERY', 'Value drivers and motivators', 'drivers', [
        { ox: -2.5, oz: 0, rot: Math.PI / 2 },
        { ox: 2.5, oz: 0, rot: -Math.PI / 2 },
        { ox: 0, oz: 2.5, rot: Math.PI },
    ]);
}

function buildZone3_Barriers() {
    const center = getZoneCenter(2);
    buildZoneRoom(center, 0xff9800, materials.glowOrange, 'BARRIER ARENA', 'Barriers to adoption', 'barriers', [
        { ox: -2.5, oz: 0, rot: Math.PI / 2 },
        { ox: 2.5, oz: 0, rot: -Math.PI / 2 },
        { ox: 0, oz: 2.5, rot: Math.PI },
    ]);
}

function buildZone4_Segmentation() {
    const center = getZoneCenter(3);
    buildZoneRoom(center, 0xce93d8, materials.glowPurple, 'SEGMENTATION', 'Audience segments', 'segmentation', [
        { ox: -2.5, oz: 0, rot: Math.PI / 2 },
        { ox: 2.5, oz: 0, rot: -Math.PI / 2 },
        { ox: 0, oz: 2.5, rot: Math.PI },
    ]);
}

function buildZone5_Messages() {
    const center = getZoneCenter(4);
    buildZoneRoom(center, 0x00e5ff, materials.glowTeal, 'MESSAGE CENTER', 'Message and concept testing', 'messages', [
        { ox: -2.5, oz: 0, rot: Math.PI / 2 },
        { ox: 2.5, oz: 0, rot: -Math.PI / 2 },
        { ox: 0, oz: 2.5, rot: Math.PI },
    ]);
}

function buildZone6_Adoption() {
    const center = getZoneCenter(5);
    buildZoneRoom(center, 0xffd54f, materials.glowGold, 'ADOPTION PATH', 'Adoption and switching data', 'adoption', [
        { ox: -2.5, oz: 0, rot: Math.PI / 2 },
        { ox: 2.5, oz: 0, rot: -Math.PI / 2 },
        { ox: 0, oz: 2.5, rot: Math.PI },
    ]);
}

function buildDecorations() {
    // Floating particles
    const particleCount = 500;
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 100;
        positions[i * 3 + 1] = Math.random() * 8 + 0.5;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 100;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({ color: 0x00e5ff, size: 0.05, transparent: true, opacity: 0.5 });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Outer boundary pillars
    for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r = 40;
        const pillarGeo = new THREE.CylinderGeometry(0.3, 0.3, 6, 6);
        const pillar = new THREE.Mesh(pillarGeo, materials.pillar);
        pillar.position.set(Math.sin(a) * r, 3, Math.cos(a) * r);
        scene.add(pillar);

        const topLight = new THREE.PointLight(0x00b0ff, 0.2, 8);
        topLight.position.set(Math.sin(a) * r, 5, Math.cos(a) * r);
        scene.add(topLight);
    }
}

// --- Content Data ---
const terminalContent = {
    // Welcome
    welcome: [
        {
            title: 'Welcome to the GlucoRelix Study Facility',
            content: `
                <p>Welcome, researcher. You are about to explore the findings of the <strong>GlucoRelix Market Understanding Study</strong>.</p>
                <p><strong>GlucoRelix</strong> is a once-daily oral GLP-1 receptor agonist being developed by <strong>NovaThera Pharmaceuticals</strong> for Type 2 Diabetes Mellitus (T2DM).</p>
                <p>This study surveyed <span class="stat-highlight">300 HCPs</span> and <span class="stat-highlight">300 patients</span> across the <strong>US, UK, and Germany</strong>.</p>
                <p>Explore 6 zones to discover key findings:</p>
                <ul style="list-style:none; padding:0; margin:10px 0;">
                    <li style="margin:5px 0;"><span class="stat-highlight" style="background:rgba(0,176,255,0.2);">Zone 1</span> Awareness Hub</li>
                    <li style="margin:5px 0;"><span class="stat-highlight" style="background:rgba(102,187,106,0.2);">Zone 2</span> Driver Discovery</li>
                    <li style="margin:5px 0;"><span class="stat-highlight" style="background:rgba(255,152,0,0.2);">Zone 3</span> Barrier Arena</li>
                    <li style="margin:5px 0;"><span class="stat-highlight" style="background:rgba(206,147,216,0.2);">Zone 4</span> Segmentation</li>
                    <li style="margin:5px 0;"><span class="stat-highlight" style="background:rgba(0,229,255,0.2);">Zone 5</span> Message Center</li>
                    <li style="margin:5px 0;"><span class="stat-highlight" style="background:rgba(255,213,79,0.2);">Zone 6</span> Adoption Path</li>
                </ul>
                <p>Walk through the corridors and interact with terminals to learn. Complete quizzes to earn points!</p>
            `
        }
    ],

    // Zone 1: Awareness
    awareness: [
        {
            title: 'Awareness Levels - The Starting Point',
            content: `
                <p>The study found <strong>significant awareness gaps</strong> for oral GLP-1 options:</p>
                <div class="bar-chart">
                    <div class="bar-row"><div class="bar-label">HCP Unaided Awareness</div><div class="bar-track"><div class="bar-fill blue" style="width:11%">11%</div></div></div>
                    <div class="bar-row"><div class="bar-label">HCP Aided Awareness</div><div class="bar-track"><div class="bar-fill blue" style="width:69%">69%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Patient Unaided Awareness</div><div class="bar-track"><div class="bar-fill cyan" style="width:3%">3%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Patient Aided Awareness</div><div class="bar-track"><div class="bar-fill cyan" style="width:41%">41%</div></div></div>
                </div>
                <p>Unaided awareness is <span class="stat-highlight">11%</span> among HCPs and just <span class="stat-highlight">3%</span> among patients - a major education opportunity.</p>
            `
        },
        {
            title: 'Perception and Appeal',
            content: `
                <p>After reading a one-page overview, both audiences showed strong baseline appeal:</p>
                <div class="bar-chart">
                    <div class="bar-row"><div class="bar-label">HCP Overall Appeal</div><div class="bar-track"><div class="bar-fill blue" style="width:67%">6.7/10</div></div></div>
                    <div class="bar-row"><div class="bar-label">Patient Overall Appeal</div><div class="bar-track"><div class="bar-fill cyan" style="width:74%">7.4/10</div></div></div>
                </div>
                <p>The baseline perception was: <em>"Promising if tolerability is managed."</em></p>
                <div class="quote">"If it truly delivers GLP-1 level outcomes orally, that changes my first intensification step for injection-refusers." - Endocrinologist</div>
                <p>Post-detail prescribing intent: <span class="stat-highlight">54% HCPs</span> within 6 months. Patient interest: <span class="stat-highlight">62%</span> if covered like DPP-4s or SGLT2s.</p>
            `
        },
        {
            title: 'Key Quantitative Results',
            content: `
                <p>Selected metrics from the quantitative survey (n=600):</p>
                <div class="bar-chart">
                    <div class="bar-row"><div class="bar-label">Post-detail intent (HCPs)</div><div class="bar-track"><div class="bar-fill blue" style="width:54%">54%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Post-detail interest (Patients)</div><div class="bar-track"><div class="bar-fill cyan" style="width:62%">62%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Perceived diff vs DPP-4 (HCPs)</div><div class="bar-track"><div class="bar-fill blue" style="width:71%">71%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Perceived diff vs DPP-4 (Patients)</div><div class="bar-track"><div class="bar-fill cyan" style="width:49%">49%</div></div></div>
                </div>
                <div class="quote">"If I can avoid injections and still lose some weight, that is exactly what I have been waiting for." - Patient</div>
                <p><strong>Key insight:</strong> Patients perceive less differentiation from DPP-4s than HCPs do - clear education is needed.</p>
            `
        }
    ],

    // Zone 2: Drivers
    drivers: [
        {
            title: 'Top Drivers of Interest - HCPs',
            content: `
                <p>Max-Diff analysis identified the <strong>top 5 HCP drivers</strong> (normalized utility scores):</p>
                <div class="bar-chart">
                    <div class="bar-row"><div class="bar-label">A1C reduction close to injectables</div><div class="bar-track"><div class="bar-fill green" style="width:100%">+100</div></div></div>
                    <div class="bar-row"><div class="bar-label">Weight loss superior to DPP-4s</div><div class="bar-track"><div class="bar-fill green" style="width:82%">+82</div></div></div>
                    <div class="bar-row"><div class="bar-label">Oral route of administration</div><div class="bar-track"><div class="bar-fill green" style="width:74%">+74</div></div></div>
                    <div class="bar-row"><div class="bar-label">Simple titration guidance</div><div class="bar-track"><div class="bar-fill green" style="width:41%">+41</div></div></div>
                    <div class="bar-row"><div class="bar-label">Low hypoglycemia risk</div><div class="bar-track"><div class="bar-fill green" style="width:35%">+35</div></div></div>
                </div>
                <p><strong>A1C reduction comparable to injectables</strong> is the single strongest driver for HCPs.</p>
            `
        },
        {
            title: 'Top Drivers of Interest - Patients',
            content: `
                <p>Patient drivers are more <strong>emotionally anchored</strong> than HCP drivers:</p>
                <div class="bar-chart">
                    <div class="bar-row"><div class="bar-label">Weight loss</div><div class="bar-track"><div class="bar-fill cyan" style="width:95%">Top</div></div></div>
                    <div class="bar-row"><div class="bar-label">No injections needed</div><div class="bar-track"><div class="bar-fill cyan" style="width:90%">Top</div></div></div>
                    <div class="bar-row"><div class="bar-label">Simple once-daily routine</div><div class="bar-track"><div class="bar-fill cyan" style="width:75%">High</div></div></div>
                    <div class="bar-row"><div class="bar-label">"Feels like a pill, not a last resort"</div><div class="bar-track"><div class="bar-fill cyan" style="width:60%">Moderate</div></div></div>
                </div>
                <p><span class="stat-highlight">58%</span> of patients self-identified as <strong>injection-averse</strong>.</p>
                <div class="quote">"I delayed starting an injectable for a year. A pill feels manageable." - Patient</div>
                <p>Patients want weight loss AND injection avoidance - these two must be front and center.</p>
            `
        },
        {
            title: 'Discrete Choice Experiment Insights',
            content: `
                <p>The DCE revealed critical trade-off preferences:</p>
                <p><span class="stat-highlight">68%</span> of HCPs preferred the profile: <em>"oral, moderate GI risk, strong A1C and weight"</em> over <em>"injectable, low GI risk, stronger weight"</em> - especially when prior auth burden increased for the injectable.</p>
                <p>Patients accepted a <span class="stat-highlight">10-15% increase</span> in monthly out-of-pocket for an oral option if anticipated weight loss exceeded <strong>4 kg at 6 months</strong>.</p>
                <p><strong>Implication:</strong> The oral route is a powerful differentiator - HCPs will accept moderate GI trade-offs if the efficacy signal is strong and access is manageable.</p>
            `
        }
    ],

    // Zone 3: Barriers
    barriers: [
        {
            title: 'Top Barriers to Adoption',
            content: `
                <p>Three major barriers emerged from the research:</p>
                <div class="bar-chart">
                    <div class="bar-row"><div class="bar-label">Payer/Access Uncertainty</div><div class="bar-track"><div class="bar-fill orange" style="width:61%">61%</div></div></div>
                    <div class="bar-row"><div class="bar-label">GI Tolerability Concerns</div><div class="bar-track"><div class="bar-fill orange" style="width:48%">48%</div></div></div>
                    <div class="bar-row"><div class="bar-label">GI Concern (Patients)</div><div class="bar-track"><div class="bar-fill orange" style="width:39%">39%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Class Confusion - HCPs</div><div class="bar-track"><div class="bar-fill orange" style="width:28%">28%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Class Confusion - Patients</div><div class="bar-track"><div class="bar-fill orange" style="width:44%">44%</div></div></div>
                </div>
                <p><span class="stat-highlight">61%</span> of HCPs fear higher tier or prior authorization vs SGLT2s.</p>
            `
        },
        {
            title: 'GI Tolerability - The Solvable Barrier',
            content: `
                <p><span class="stat-highlight">48%</span> of HCPs cite GI concerns, and <span class="stat-highlight">36%</span> request clear titration algorithms and mitigation tips.</p>
                <p><strong>The strategic recommendation:</strong> Publish a 3-step GI mitigation playbook:</p>
                <ol style="color:#80deea; margin:10px 0 10px 20px; line-height:2;">
                    <li><strong>Start-low titration schedule</strong> - gradual dose escalation</li>
                    <li><strong>Food-first dosing</strong> - take with meals</li>
                    <li><strong>Escalation pauses</strong> - hold dose when symptoms appear</li>
                </ol>
                <div class="quote">"If I had a simple handout that shows how to slow down titration when nausea hits, I would try this in more patients." - PCP</div>
                <p>Claim that tested well: <em>"Stepwise titration and food-first guidance to reduce GI effects"</em> - barrier buster for both audiences.</p>
            `
        },
        {
            title: 'Class Confusion - GLP-1 vs DPP-4',
            content: `
                <p>A significant education challenge: <span class="stat-highlight">28%</span> of HCPs and <span class="stat-highlight">44%</span> of patients initially confuse GLP-1 with DPP-4.</p>
                <p><strong>Recommended solution:</strong></p>
                <ul style="color:#80deea; margin:10px 0 10px 20px; line-height:2;">
                    <li>Use MOA clarity and head-to-head style visuals to show GLP-1 class effects vs DPP-4</li>
                    <li>Include a "What GlucoRelix Is and Is Not" one-slide for PCP calls</li>
                    <li>Avoid jargon that blurs the lines between classes</li>
                </ul>
                <div class="quote">"Seeing data that this is truly GLP-1 and not just a 'strong DPP-4' would make me comfortable moving earlier." - Endocrinologist</div>
            `
        }
    ],

    // Zone 4: Segmentation
    segmentation: [
        {
            title: 'HCP Segments - Three Distinct Groups',
            content: `
                <p>Latent class clustering identified <strong>three HCP segments</strong>:</p>
                <div class="bar-chart">
                    <div class="bar-row"><div class="bar-label">Pragmatic Intensifiers</div><div class="bar-track"><div class="bar-fill purple" style="width:38%">38%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Outcome-First Endos</div><div class="bar-track"><div class="bar-fill purple" style="width:34%">34%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Conservative PCPs</div><div class="bar-track"><div class="bar-fill purple" style="width:28%">28%</div></div></div>
                </div>
                <p><strong>Pragmatic Intensifiers (38%)</strong> - Early adopters if given clear GI playbook and payer parity. High monthly T2DM patient load.</p>
                <p><strong>Outcome-First Endos (34%)</strong> - Demand robust A1C and weight evidence vs SGLT2s and injectables; expect real-world data.</p>
                <p><strong>Conservative PCPs (28%)</strong> - Prefer familiar classes and low administrative burden; need simple claims and formulary clarity.</p>
            `
        },
        {
            title: 'Patient Segments - Three Attitudinal Groups',
            content: `
                <p>Patient attitudinal segments:</p>
                <div class="bar-chart">
                    <div class="bar-row"><div class="bar-label">Weight-Motivated Avoiders</div><div class="bar-track"><div class="bar-fill cyan" style="width:42%">42%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Cautious Managers</div><div class="bar-track"><div class="bar-fill cyan" style="width:36%">36%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Skeptical Minimalists</div><div class="bar-track"><div class="bar-fill cyan" style="width:22%">22%</div></div></div>
                </div>
                <p><strong>Weight-Motivated Avoiders (42%)</strong> - Strong interest if weight benefit is prominent and no injections. <em>Primary target.</em></p>
                <p><strong>Cautious Managers (36%)</strong> - Concerned about side effects and interactions - want clear plain-language guidance.</p>
                <p><strong>Skeptical Minimalists (22%)</strong> - Low interest without strong physician recommendation and cost certainty.</p>
            `
        },
        {
            title: 'Sample Profile Overview',
            content: `
                <p>Study sample demographics:</p>
                <p><strong>HCPs (n=300):</strong></p>
                <div class="bar-chart">
                    <div class="bar-row"><div class="bar-label">Endocrinologists</div><div class="bar-track"><div class="bar-fill purple" style="width:47%">47%</div></div></div>
                    <div class="bar-row"><div class="bar-label">PCPs</div><div class="bar-track"><div class="bar-fill purple" style="width:43%">43%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Diabetes Specialist Nurses</div><div class="bar-track"><div class="bar-fill purple" style="width:10%">10%</div></div></div>
                </div>
                <p>Mean years in practice: <span class="stat-highlight">13</span> | Avg T2DM patients/month: <span class="stat-highlight">165</span></p>
                <p><strong>Patients (n=300):</strong></p>
                <p>Mean age: <span class="stat-highlight">56</span> | BMI >=30: <span class="stat-highlight">52%</span> | Injection-averse: <span class="stat-highlight">58%</span></p>
                <p>Markets: <span class="stat-highlight">US</span> <span class="stat-highlight">UK</span> <span class="stat-highlight">Germany</span></p>
            `
        }
    ],

    // Zone 5: Messages
    messages: [
        {
            title: 'Three Message Territories Tested',
            content: `
                <p>Three distinct messaging territories were evaluated:</p>
                <p style="margin:10px 0; padding:10px; border-left:3px solid #00b0ff; background:rgba(0,176,255,0.05);">
                    <strong>Territory 1: "Oral Power of GLP-1"</strong><br>Efficacy and weight first, oral convenience second.
                </p>
                <p style="margin:10px 0; padding:10px; border-left:3px solid #00e5ff; background:rgba(0,229,255,0.05);">
                    <strong>Territory 2: "No Needles on the Path to Control"</strong><br>Emotional relief from injections, supported by efficacy.
                </p>
                <p style="margin:10px 0; padding:10px; border-left:3px solid #66bb6a; background:rgba(102,187,106,0.05);">
                    <strong>Territory 3: "Steady Control, Simple Routine"</strong><br>Simplicity, adherence, daily habit focus.
                </p>
            `
        },
        {
            title: 'Message Performance Results',
            content: `
                <p><strong>HCP Preference Share:</strong></p>
                <div class="bar-chart">
                    <div class="bar-row"><div class="bar-label">T1: Oral Power of GLP-1</div><div class="bar-track"><div class="bar-fill blue" style="width:44%">44%</div></div></div>
                    <div class="bar-row"><div class="bar-label">T3: Steady Control</div><div class="bar-track"><div class="bar-fill blue" style="width:33%">33%</div></div></div>
                    <div class="bar-row"><div class="bar-label">T2: No Needles</div><div class="bar-track"><div class="bar-fill blue" style="width:23%">23%</div></div></div>
                </div>
                <p><strong>Patient Preference Share:</strong></p>
                <div class="bar-chart">
                    <div class="bar-row"><div class="bar-label">T2: No Needles</div><div class="bar-track"><div class="bar-fill cyan" style="width:46%">46%</div></div></div>
                    <div class="bar-row"><div class="bar-label">T1: Oral Power of GLP-1</div><div class="bar-track"><div class="bar-fill cyan" style="width:34%">34%</div></div></div>
                    <div class="bar-row"><div class="bar-label">T3: Steady Control</div><div class="bar-track"><div class="bar-fill cyan" style="width:20%">20%</div></div></div>
                </div>
                <p><strong>Key insight:</strong> HCPs prefer efficacy-led messaging; patients prefer needle-free emotional relief.</p>
            `
        },
        {
            title: 'Winning Composite Narrative',
            content: `
                <p><strong>The optimal strategy:</strong> Lead with oral GLP-1 efficacy and weight for HCPs, anchor in injection-free relief and lifestyle fit for patients. Use mirrored proof points.</p>
                <p><strong>Top-performing claims:</strong></p>
                <div class="quote">"Oral GLP-1 efficacy for A1C and weight in a once-daily tablet" - High credibility with HCPs; high motivation for patients.</div>
                <div class="quote">"Stepwise titration and food-first guidance to reduce GI effects" - Barrier buster for both audiences.</div>
                <div class="quote">"Proven adherence vs weekly injections among injection-averse patients" - Conceptually compelling; needs supportive data.</div>
                <p><strong>Recommended messaging:</strong></p>
                <p>HCP header: <em>"Oral GLP-1 strength - for patients not ready for needles."</em></p>
                <p>Patient headline: <em>"Powerful control without injections."</em></p>
            `
        }
    ],

    // Zone 6: Adoption
    adoption: [
        {
            title: 'HCP Adoption Curve',
            content: `
                <p>Stated adoption timeline among HCPs:</p>
                <div class="bar-chart">
                    <div class="bar-row"><div class="bar-label">Immediate trialists (launch)</div><div class="bar-track"><div class="bar-fill green" style="width:12%">12%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Within 6 months</div><div class="bar-track"><div class="bar-fill green" style="width:42%">42%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Within 12 months</div><div class="bar-track"><div class="bar-fill green" style="width:71%">71%</div></div></div>
                </div>
                <p><span class="stat-highlight">71%</span> of HCPs plan to adopt within 12 months - <strong>contingent on parity access</strong>.</p>
                <p>The <span class="stat-highlight">12%</span> immediate trialists align with the <strong>Pragmatic Intensifiers</strong> segment.</p>
            `
        },
        {
            title: 'Source of Volume',
            content: `
                <p>Where will GlucoRelix prescriptions come from?</p>
                <div class="bar-chart">
                    <div class="bar-row"><div class="bar-label">Switching from DPP-4s</div><div class="bar-track"><div class="bar-fill green" style="width:41%">41%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Earlier intensification</div><div class="bar-track"><div class="bar-fill green" style="width:33%">33%</div></div></div>
                    <div class="bar-row"><div class="bar-label">Shift from SGLT2s</div><div class="bar-track"><div class="bar-fill green" style="width:17%">17%</div></div></div>
                    <div class="bar-row"><div class="bar-label">From injectable GLP-1s</div><div class="bar-track"><div class="bar-fill green" style="width:9%">9%</div></div></div>
                </div>
                <p>The largest source is <span class="stat-highlight">DPP-4 switching (41%)</span>, followed by <span class="stat-highlight">earlier intensification (33%)</span> replacing "watchful waiting."</p>
                <p><strong>This confirms the need to differentiate clearly from DPP-4s.</strong></p>
            `
        },
        {
            title: 'Payer and Access Strategy',
            content: `
                <p><strong>Payer expectations:</strong></p>
                <ul style="color:#80deea; margin:10px 0 10px 20px; line-height:2;">
                    <li>US: Tier 3 with prior auth initially - needs strong copay support</li>
                    <li>UK & DE: Local variation expected; conservative until guidelines recognize oral GLP-1 equivalence</li>
                </ul>
                <p><strong>Access strategy recommendations:</strong></p>
                <ul style="color:#80deea; margin:10px 0 10px 20px; line-height:2;">
                    <li>Target large IDNs with outcomes-based proposals</li>
                    <li>Focus on reduced progression to injectables and weight-related cost savings</li>
                    <li>Copay support and starter packs to de-risk first 30-60 days</li>
                    <li>Early payer pilots in Q2 for adherence and outcomes data</li>
                </ul>
                <p>A clear <strong>health-economic narrative</strong> on delayed progression to injectables is essential for payer discussions.</p>
            `
        }
    ]
};

// --- Quiz Data ---
const quizData = {
    awareness: {
        question: 'What is the unaided awareness level of oral GLP-1 options among HCPs?',
        options: ['3%', '11%', '41%', '69%'],
        correct: 1,
        explanation: 'Unaided awareness among HCPs is 11%. It rises to 69% with aided recall. Patient unaided awareness is even lower at just 3%.'
    },
    drivers: {
        question: 'What is the top-ranked driver for HCPs in the Max-Diff analysis?',
        options: ['Oral route of administration', 'Low hypoglycemia risk', 'A1C reduction close to injectables', 'Simple titration guidance'],
        correct: 2,
        explanation: 'A1C reduction close to injectables scored +100 (highest utility). Weight loss superior to DPP-4s was second at +82, and oral route was third at +74.'
    },
    barriers: {
        question: 'What percentage of HCPs cite payer/access uncertainty as a barrier?',
        options: ['28%', '36%', '48%', '61%'],
        correct: 3,
        explanation: '61% of HCPs fear higher tier or prior authorization vs SGLT2s. GI tolerability is the second largest barrier at 48%.'
    },
    segmentation: {
        question: 'Which HCP segment is the largest and most likely to adopt early?',
        options: ['Conservative PCPs (28%)', 'Outcome-First Endos (34%)', 'Pragmatic Intensifiers (38%)', 'Diabetes Specialist Nurses'],
        correct: 2,
        explanation: 'Pragmatic Intensifiers (38%) are the largest segment and earliest adopters, provided they get a clear GI playbook and payer parity.'
    },
    messages: {
        question: 'Which message territory did patients prefer most?',
        options: ['Territory 1: Oral Power of GLP-1', 'Territory 2: No Needles on the Path to Control', 'Territory 3: Steady Control, Simple Routine', 'All territories performed equally'],
        correct: 1,
        explanation: 'Patients preferred Territory 2 "No Needles" (46%), while HCPs preferred Territory 1 "Oral Power of GLP-1" (44%). This highlights the need for audience-tailored messaging.'
    },
    adoption: {
        question: 'What is the largest expected source of GlucoRelix prescriptions?',
        options: ['Shifting from SGLT2s', 'Switching from DPP-4s', 'From injectable GLP-1s', 'Earlier intensification'],
        correct: 1,
        explanation: 'DPP-4 switching accounts for 41% of expected volume, followed by earlier intensification (33%), limited SGLT2 shift (17%), and injectable GLP-1 switch (9%).'
    }
};

// --- Zone Detection ---
const zoneDefinitions = [
    { id: 'awareness', name: 'Awareness Hub', desc: 'Awareness and perception findings', center: getZoneCenter(0), color: '#00b0ff' },
    { id: 'drivers', name: 'Driver Discovery', desc: 'Value drivers and motivators', center: getZoneCenter(1), color: '#66bb6a' },
    { id: 'barriers', name: 'Barrier Arena', desc: 'Barriers to adoption', center: getZoneCenter(2), color: '#ff9800' },
    { id: 'segmentation', name: 'Segmentation Station', desc: 'Audience segments', center: getZoneCenter(3), color: '#ce93d8' },
    { id: 'messages', name: 'Message Center', desc: 'Message and concept testing', center: getZoneCenter(4), color: '#00e5ff' },
    { id: 'adoption', name: 'Adoption Path', desc: 'Adoption and switching data', center: getZoneCenter(5), color: '#ffd54f' },
];

function detectCurrentZone(px, pz) {
    for (const zone of zoneDefinitions) {
        const dx = px - zone.center.x;
        const dz = pz - zone.center.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < ZONE_ROOM_SIZE) {
            return zone;
        }
    }
    return { id: 'atrium', name: 'Central Atrium', desc: 'Explore the facility to discover study findings', color: '#00e5ff' };
}

// --- Player Controls ---
const moveState = { forward: false, backward: false, left: false, right: false };
const euler = new THREE.Euler(0, 0, 0, 'YXZ');
const MOVE_SPEED = 6;
const MOUSE_SENSITIVITY = 0.002;
const playerRadius = 0.4;

function initControls() {
    document.addEventListener('keydown', (e) => {
        if (!state.gameStarted || state.panelOpen || state.quizOpen) return;
        switch (e.code) {
            case 'KeyW': case 'ArrowUp': moveState.forward = true; break;
            case 'KeyS': case 'ArrowDown': moveState.backward = true; break;
            case 'KeyA': case 'ArrowLeft': moveState.left = true; break;
            case 'KeyD': case 'ArrowRight': moveState.right = true; break;
            case 'KeyE': handleInteract(); break;
        }
    });

    document.addEventListener('keyup', (e) => {
        switch (e.code) {
            case 'KeyW': case 'ArrowUp': moveState.forward = false; break;
            case 'KeyS': case 'ArrowDown': moveState.backward = false; break;
            case 'KeyA': case 'ArrowLeft': moveState.left = false; break;
            case 'KeyD': case 'ArrowRight': moveState.right = false; break;
        }
    });

    document.addEventListener('mousemove', (e) => {
        if (!state.pointerLocked || state.panelOpen || state.quizOpen) return;
        euler.setFromQuaternion(camera.quaternion);
        euler.y -= e.movementX * MOUSE_SENSITIVITY;
        euler.x -= e.movementY * MOUSE_SENSITIVITY;
        euler.x = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, euler.x));
        camera.quaternion.setFromEuler(euler);
    });

    document.addEventListener('pointerlockchange', () => {
        state.pointerLocked = document.pointerLockElement === renderer.domElement;
    });

    renderer.domElement.addEventListener('click', () => {
        if (state.gameStarted && !state.panelOpen && !state.quizOpen) {
            renderer.domElement.requestPointerLock();
        }
    });
}

function updateMovement(delta) {
    if (!state.gameStarted || state.panelOpen || state.quizOpen) return;

    const direction = new THREE.Vector3();
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3();
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    if (moveState.forward) direction.add(forward);
    if (moveState.backward) direction.sub(forward);
    if (moveState.right) direction.add(right);
    if (moveState.left) direction.sub(right);

    if (direction.length() > 0) {
        direction.normalize();
        const speed = MOVE_SPEED * delta;
        const newPos = camera.position.clone().add(direction.clone().multiplyScalar(speed));
        newPos.y = 1.7;

        // Simple collision check
        if (!checkCollision(newPos)) {
            camera.position.copy(newPos);
        } else {
            // Try sliding along axes
            const slideX = camera.position.clone();
            slideX.x = newPos.x;
            if (!checkCollision(slideX)) {
                camera.position.x = newPos.x;
            }
            const slideZ = camera.position.clone();
            slideZ.z = newPos.z;
            if (!checkCollision(slideZ)) {
                camera.position.z = newPos.z;
            }
        }
    }
}

function checkCollision(pos) {
    const playerBox = new THREE.Box3(
        new THREE.Vector3(pos.x - playerRadius, pos.y - 1.7, pos.z - playerRadius),
        new THREE.Vector3(pos.x + playerRadius, pos.y + 0.3, pos.z + playerRadius)
    );

    for (const collider of colliders) {
        if (playerBox.intersectsBox(collider)) {
            return true;
        }
    }
    return false;
}

// --- Interaction System ---
let hoveredInteractable = null;

function updateInteractionCheck() {
    if (!state.gameStarted || state.panelOpen || state.quizOpen) {
        dom.interactPrompt.style.display = 'none';
        return;
    }

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    raycaster.far = 4;

    let closest = null;
    let closestDist = Infinity;

    for (const item of interactables) {
        const worldPos = new THREE.Vector3();
        item.mesh.getWorldPosition(worldPos);
        const dist = camera.position.distanceTo(worldPos);
        if (dist < 4 && dist < closestDist) {
            // Check if roughly facing it
            const dir = worldPos.clone().sub(camera.position).normalize();
            const cameraDir = new THREE.Vector3();
            camera.getWorldDirection(cameraDir);
            const dot = dir.dot(cameraDir);
            if (dot > 0.5) {
                closest = item;
                closestDist = dist;
            }
        }
    }

    hoveredInteractable = closest;

    if (closest) {
        const isDone = state.terminalInteractions.has(closest.id);
        if (isDone) {
            dom.interactPrompt.innerHTML = '<span style="color:#546e7a;">Already viewed</span>';
        } else {
            dom.interactPrompt.innerHTML = 'Press <span>E</span> to interact';
        }
        dom.interactPrompt.style.display = 'block';
    } else {
        dom.interactPrompt.style.display = 'none';
    }
}

function handleInteract() {
    if (!hoveredInteractable) return;
    const item = hoveredInteractable;

    if (item.zone === 'atrium') {
        showInfoPanel(terminalContent.welcome[0].title, terminalContent.welcome[0].content);
        return;
    }

    if (state.terminalInteractions.has(item.id)) {
        // Re-show info for already viewed terminal
        const content = terminalContent[item.zone];
        if (content && content[item.terminalIndex]) {
            showInfoPanel(content[item.terminalIndex].title, content[item.terminalIndex].content);
        }
        return;
    }

    // Show terminal content
    const content = terminalContent[item.zone];
    if (content && content[item.terminalIndex]) {
        showInfoPanel(content[item.terminalIndex].title, content[item.terminalIndex].content);
        state.terminalInteractions.add(item.id);

        // Update terminal visuals
        item.mesh.material = materials.terminalDone;
        if (item.light) item.light.color.set(0x546e7a);

        // Award points for reading
        addScore(25);
        showNotification('+25 pts - Data terminal accessed');

        // Check if all terminals in zone are read
        checkZoneCompletion(item.zone);
    }
}

function checkZoneCompletion(zoneId) {
    if (state.zonesCompleted.has(zoneId)) return;

    const zoneTerminals = interactables.filter(i => i.zone === zoneId);
    const allRead = zoneTerminals.every(t => state.terminalInteractions.has(t.id));

    if (allRead) {
        // Show quiz for this zone
        setTimeout(() => {
            showQuiz(zoneId);
        }, 500);
    }
}

// --- UI Functions ---
function showInfoPanel(title, content) {
    state.panelOpen = true;
    dom.infoTitle.textContent = title;
    dom.infoContent.innerHTML = content;
    dom.infoPanel.style.display = 'block';
    document.exitPointerLock();

    // Animate bars after a tick
    setTimeout(() => {
        dom.infoPanel.querySelectorAll('.bar-fill').forEach(bar => {
            const width = bar.style.width;
            bar.style.width = '0%';
            requestAnimationFrame(() => {
                bar.style.width = width;
            });
        });
    }, 100);
}

function hideInfoPanel() {
    state.panelOpen = false;
    dom.infoPanel.style.display = 'none';
    if (state.gameStarted) {
        renderer.domElement.requestPointerLock();
    }
}

function showQuiz(zoneId) {
    const quiz = quizData[zoneId];
    if (!quiz) return;

    state.quizOpen = true;
    document.exitPointerLock();

    const zoneDef = zoneDefinitions.find(z => z.id === zoneId);
    dom.quizZoneLabel.textContent = `${zoneDef ? zoneDef.name : zoneId} - Knowledge Check`;
    dom.quizQuestion.textContent = quiz.question;
    dom.quizOptions.innerHTML = '';
    dom.quizFeedback.style.display = 'none';
    dom.quizFeedback.className = '';
    dom.quizNextBtn.style.display = 'none';

    quiz.options.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.className = 'quiz-option';
        btn.textContent = opt;
        btn.addEventListener('click', () => handleQuizAnswer(zoneId, i));
        dom.quizOptions.appendChild(btn);
    });

    dom.quizPanel.style.display = 'block';
}

function handleQuizAnswer(zoneId, selectedIndex) {
    const quiz = quizData[zoneId];
    const options = dom.quizOptions.querySelectorAll('.quiz-option');

    // Disable all options
    options.forEach((opt, i) => {
        opt.style.pointerEvents = 'none';
        if (i === quiz.correct) {
            opt.classList.add('correct');
        } else if (i === selectedIndex && i !== quiz.correct) {
            opt.classList.add('wrong');
        }
    });

    const isCorrect = selectedIndex === quiz.correct;

    dom.quizFeedback.style.display = 'block';
    if (isCorrect) {
        dom.quizFeedback.className = 'correct-fb';
        dom.quizFeedback.innerHTML = `<strong>Correct!</strong> ${quiz.explanation}`;
        addScore(100);
        showNotification('+100 pts - Quiz answered correctly!');
    } else {
        dom.quizFeedback.className = 'wrong-fb';
        dom.quizFeedback.innerHTML = `<strong>Not quite.</strong> ${quiz.explanation}`;
        addScore(50);
        showNotification('+50 pts - Good attempt!');
    }

    dom.quizNextBtn.style.display = 'block';
    dom.quizNextBtn.onclick = () => {
        dom.quizPanel.style.display = 'none';
        state.quizOpen = false;
        state.zonesCompleted.add(zoneId);
        updateProgress();

        if (state.zonesCompleted.size === 6) {
            setTimeout(showCompletion, 1000);
        } else {
            renderer.domElement.requestPointerLock();
            showNotification(`Zone complete! ${6 - state.zonesCompleted.size} zones remaining.`);
        }
    };
}

function addScore(points) {
    state.score += points;
    dom.scoreDisplay.textContent = `${state.score} pts`;
}

function updateProgress() {
    const count = state.zonesCompleted.size;
    dom.progressDisplay.textContent = `${count} / 6 zones completed`;
    dom.progressBarFill.style.width = `${(count / 6) * 100}%`;
}

function showNotification(text) {
    dom.notification.textContent = text;
    dom.notification.classList.add('show');
    setTimeout(() => dom.notification.classList.remove('show'), 3000);
}

function showCompletion() {
    state.panelOpen = true;
    document.exitPointerLock();

    dom.completionScreen.style.display = 'flex';
    dom.finalScore.textContent = `${state.score} points`;

    const maxScore = 6 * 75 + 6 * 100; // 75 per zone terminals (3*25) + 100 per quiz
    const percent = Math.round((state.score / maxScore) * 100);

    dom.finalSummary.innerHTML = `
        You explored all 6 zones of the GlucoRelix Market Understanding Study.<br><br>
        <strong>Key takeaways:</strong><br>
        - Awareness is low (11% HCP, 3% patient) - major education opportunity<br>
        - A1C reduction and weight loss are the top drivers<br>
        - Payer uncertainty (61%) and GI concerns (48%) are the top barriers<br>
        - "Oral Power of GLP-1" resonates with HCPs; "No Needles" resonates with patients<br>
        - 71% of HCPs plan to adopt within 12 months with payer parity<br>
        - DPP-4 switching (41%) is the largest expected source of volume<br><br>
        Score efficiency: ${percent}%
    `;
}

// --- Minimap ---
function updateMinimap() {
    const ctx = dom.minimapCanvas.getContext('2d');
    const w = 160, h = 160;
    ctx.clearRect(0, 0, w, h);

    // Background
    ctx.fillStyle = 'rgba(10, 22, 40, 0.9)';
    ctx.fillRect(0, 0, w, h);

    const scale = 2.5;
    const cx = w / 2;
    const cy = h / 2;
    const px = camera.position.x;
    const pz = camera.position.z;

    // Draw zones
    zoneDefinitions.forEach(zone => {
        const sx = cx + (zone.center.x - px) * scale;
        const sy = cy + (zone.center.z - pz) * scale;

        if (sx < -10 || sx > w + 10 || sy < -10 || sy > h + 10) return;

        ctx.beginPath();
        ctx.arc(sx, sy, 8, 0, Math.PI * 2);
        ctx.fillStyle = state.zonesCompleted.has(zone.id)
            ? 'rgba(76, 175, 80, 0.5)'
            : zone.color + '44';
        ctx.fill();
        ctx.strokeStyle = zone.color;
        ctx.lineWidth = 1;
        ctx.stroke();
    });

    // Draw atrium center
    const asx = cx + (0 - px) * scale;
    const asy = cy + (0 - pz) * scale;
    ctx.beginPath();
    ctx.arc(asx, asy, 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 229, 255, 0.3)';
    ctx.fill();
    ctx.strokeStyle = '#00e5ff';
    ctx.stroke();

    // Draw player
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();

    // Draw direction indicator
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + dir.x * 10, cy + dir.z * 10);
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2;
    ctx.stroke();
}

// --- Loading and Game Start ---
async function initGame() {
    // Simulate loading
    const loadSteps = [
        'Building research facility...',
        'Configuring data terminals...',
        'Loading study findings...',
        'Calibrating 3D environment...',
        'Initializing interaction systems...',
        'Ready!'
    ];

    for (let i = 0; i < loadSteps.length; i++) {
        dom.loadingText.textContent = loadSteps[i];
        dom.loadingBar.style.width = `${((i + 1) / loadSteps.length) * 100}%`;
        await sleep(400);
    }

    buildWorld();
    initControls();

    await sleep(500);
    dom.loadingScreen.classList.add('hidden');
    await sleep(800);
    dom.loadingScreen.style.display = 'none';
    dom.startScreen.style.display = 'flex';
}

function startGame() {
    dom.startScreen.style.display = 'none';
    dom.hud.style.display = 'block';
    dom.crosshair.style.display = 'block';
    dom.progressBarContainer.style.display = 'block';
    dom.minimap.style.display = 'block';
    state.gameStarted = true;

    renderer.domElement.requestPointerLock();
    showNotification('Welcome! Explore the corridors to find 6 research zones.');
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// --- Event Listeners ---
dom.startBtn.addEventListener('click', startGame);
dom.closePanelBtn.addEventListener('click', hideInfoPanel);
dom.restartBtn.addEventListener('click', () => {
    location.reload();
});

// --- Animation Loop ---
const clock = new THREE.Clock();
let minimapTimer = 0;

function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();

    updateMovement(delta);
    updateInteractionCheck();

    // Update zone indicator
    if (state.gameStarted) {
        const zone = detectCurrentZone(camera.position.x, camera.position.z);
        if (zone.id !== state.currentZone) {
            state.currentZone = zone.id;
            dom.zoneName.textContent = zone.name;
            dom.zoneDesc.textContent = zone.desc;
            dom.zoneName.style.color = zone.color;
        }

        // Update minimap periodically
        minimapTimer += delta;
        if (minimapTimer > 0.1) {
            minimapTimer = 0;
            updateMinimap();
        }
    }

    // Animate terminal glow
    const time = clock.elapsedTime;
    interactables.forEach(item => {
        if (!state.terminalInteractions.has(item.id) && item.zone !== 'atrium') {
            if (item.light) {
                item.light.intensity = 0.3 + Math.sin(time * 2 + item.terminalIndex) * 0.2;
            }
        }
    });

    renderer.render(scene, camera);
}

// --- Window Resize ---
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Start ---
initGame();
animate();

/* ============================================================
   DEEP LOGISTICS — 3D HERO (Three.js)
   A DAF truck (static/main/models/truck_daf.glb, converted and
   slimmed to ~87k triangles) in Deep Logistics colours, plus a
   container stack and shipments built from code. Scroll rotates the
   camera around the truck. If the model cannot be loaded, a simple
   truck built from boxes is used instead.

   Progressive enhancement: if WebGL or the Three.js CDN is not
   available, or the visitor prefers reduced motion, this file does
   nothing and the original photo hero stays in place.

   Public API (called by script.js once the splash screen is done):
       window.DLHero3D.start(delayInSeconds)
   ============================================================ */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

(function () {
    'use strict';

    var hero = document.querySelector('.jumbotron');
    var holder = document.querySelector('.hero-3d');
    var canvas = document.getElementById('hero3dCanvas');
    if (!hero || !holder || !canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // ---------- brand colours ----------
    var COBALT = 0x1558c9;
    var COBALT_DARK = 0x0f44a0;
    var CORAL = 0xff7f50;
    var FOREST = 0x06110c;
    var CARDBOARD = 0xc69c6d;

    // ---------- device tier ----------
    var lowPower = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
                   (navigator.deviceMemory && navigator.deviceMemory <= 2);
    var maxPixelRatio = lowPower ? 1.25 : 1.5;

    // ---------- renderer (bail out quietly if WebGL is unavailable) ----------
    var renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            canvas: canvas,
            alpha: true,
            antialias: !lowPower,
            powerPreference: 'high-performance'
        });
    } catch (err) {
        return;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    if (!lowPower) {
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    var maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    // ---------- helpers ----------
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function lerp(a, b, t) { return a + (b - a) * t; }

    function canvasTexture(w, h, draw) {
        var c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        var ctx = c.getContext('2d');
        draw(ctx, w, h);
        var tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAniso;
        tex.userData = { draw: draw, ctx: ctx, w: w, h: h };
        return tex;
    }

    function std(color, opts) {
        var o = opts || {};
        o.color = color;
        if (o.roughness === undefined) o.roughness = 0.55;
        if (o.metalness === undefined) o.metalness = 0.08;
        return new THREE.MeshStandardMaterial(o);
    }

    function box(w, h, d, mat, x, y, z, parent) {
        var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z);
        if (parent) parent.add(m);
        return m;
    }

    // ---------- textures ----------
    function drawContainerSide(ctx, w, h) {
        var g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#f6f8f7');
        g.addColorStop(1, '#dde5e1');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        // corrugated ribs
        for (var x = 0; x < w; x += 38) {
            ctx.fillStyle = 'rgba(6,17,12,0.07)';
            ctx.fillRect(x, 0, 7, h);
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.fillRect(x + 7, 0, 3, h);
        }
        // brand band
        ctx.fillStyle = '#1558c9';
        ctx.fillRect(0, h * 0.8, w, h * 0.2);
        ctx.fillStyle = '#ff7f50';
        ctx.fillRect(0, h * 0.78, w, h * 0.022);
        // brand text
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#06110c';
        ctx.font = '800 ' + Math.round(h * 0.25) + 'px Sora, Inter, Arial, sans-serif';
        ctx.fillText('DEEP LOGISTICS', w * 0.07, h * 0.36);
        ctx.fillStyle = '#1558c9';
        ctx.font = '600 ' + Math.round(h * 0.085) + 'px Inter, Arial, sans-serif';
        ctx.fillText('REDEFINING TIME  \u2022  PAN-INDIA FREIGHT', w * 0.072, h * 0.62);
    }

    function drawContainerDoors(ctx, w, h) {
        ctx.fillStyle = '#e9efec';
        ctx.fillRect(0, 0, w, h);
        for (var x = 0; x < w; x += 22) {
            ctx.fillStyle = 'rgba(6,17,12,0.08)';
            ctx.fillRect(x, 0, 5, h);
        }
        ctx.fillStyle = 'rgba(6,17,12,0.35)';
        ctx.fillRect(w / 2 - 3, 0, 6, h);
        ctx.fillStyle = '#1558c9';
        ctx.fillRect(0, h * 0.86, w, h * 0.14);
    }

    function ribTexture(hex) {
        return canvasTexture(512, 256, function (ctx, w, h) {
            ctx.fillStyle = hex;
            ctx.fillRect(0, 0, w, h);
            for (var x = 0; x < w; x += 24) {
                ctx.fillStyle = 'rgba(0,0,0,0.16)';
                ctx.fillRect(x, 0, 5, h);
                ctx.fillStyle = 'rgba(255,255,255,0.12)';
                ctx.fillRect(x + 5, 0, 3, h);
            }
        });
    }

    var sideTex = canvasTexture(1600, 675, drawContainerSide);
    var doorTex = canvasTexture(512, 512, drawContainerDoors);
    // Redraw once the brand fonts have loaded so the lettering uses Sora/Inter
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () {
            var d = sideTex.userData;
            d.draw(d.ctx, d.w, d.h);
            sideTex.needsUpdate = true;
        });
    }

    var roadTex = canvasTexture(512, 256, function (ctx, w, h) {
        ctx.fillStyle = '#0d1a14';
        ctx.fillRect(0, 0, w, h);
        // subtle grain
        for (var i = 0; i < 900; i++) {
            ctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.04).toFixed(3) + ')';
            ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
        // edge lines
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(0, h * 0.06, w, 5);
        ctx.fillRect(0, h * 0.94 - 5, w, 5);
        // dashed centre line
        ctx.fillStyle = '#ff7f50';
        ctx.fillRect(w * 0.08, h / 2 - 4, w * 0.4, 8);
    });
    roadTex.wrapS = THREE.RepeatWrapping;
    roadTex.wrapT = THREE.ClampToEdgeWrapping;
    roadTex.repeat.set(12, 1);

    // gradient alpha so the road fades out at both ends
    var roadFade = canvasTexture(256, 4, function (ctx, w, h) {
        var g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, '#000');
        g.addColorStop(0.28, '#fff');
        g.addColorStop(0.72, '#fff');
        g.addColorStop(1, '#000');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
    });
    roadFade.colorSpace = THREE.NoColorSpace;

    var glowTex = canvasTexture(256, 256, function (ctx, w, h) {
        var g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        g.addColorStop(0, 'rgba(91,157,255,0.45)');
        g.addColorStop(0.5, 'rgba(21,88,201,0.16)');
        g.addColorStop(1, 'rgba(21,88,201,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
    });

    var shadowTex = canvasTexture(128, 128, function (ctx, w, h) {
        var g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        g.addColorStop(0, 'rgba(0,0,0,0.55)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
    });

    // ---------- lights + reflections ----------
    // A neutral studio environment gives the paint, glass and rims real reflections
    var pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xd6e6ff, 0x0b1a12, 0.5));
    var key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(8, 12, 7);
    if (!lowPower) {
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        key.shadow.camera.left = -14;
        key.shadow.camera.right = 14;
        key.shadow.camera.top = 14;
        key.shadow.camera.bottom = -14;
        key.shadow.camera.near = 1;
        key.shadow.camera.far = 45;
        key.shadow.bias = -0.0004;
        key.shadow.normalBias = 0.03;
    }
    scene.add(key);
    var rim = new THREE.DirectionalLight(0x5b9dff, 1.2);
    rim.position.set(-9, 5, -7);
    scene.add(rim);

    // ---------- ground ----------
    var glow = new THREE.Mesh(
        new THREE.CircleGeometry(15, 48),
        new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -0.03;
    scene.add(glow);

    var road = new THREE.Mesh(
        new THREE.PlaneGeometry(70, 4.8),
        new THREE.MeshStandardMaterial({
            map: roadTex,
            alphaMap: roadFade,
            transparent: true,
            roughness: 0.9,
            metalness: 0
        })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0;
    road.receiveShadow = !lowPower;
    scene.add(road);

    // ---------- truck ----------
    var truck = new THREE.Group();
    scene.add(truck);
    var wheels = [];                 // { obj, axis, sign, r } entries spun while driving
    var truckState = 'loading';      // 'loading' -> 'ready'

    // Fallback: a simple truck built from boxes (used only if the .glb cannot be loaded)
    function buildProceduralTruck() {

        var matCobalt = std(COBALT, { roughness: 0.42, metalness: 0.15 });
        var matCobaltDark = std(COBALT_DARK, { roughness: 0.5 });
        var matCoral = std(CORAL, { roughness: 0.5 });
        var matDark = std(0x0b0f0d, { roughness: 0.7 });
        var matGlass = std(0x0c1b2c, { roughness: 0.12, metalness: 0.65 });
        var matLamp = new THREE.MeshStandardMaterial({
            color: 0xfff4cf,
            emissive: 0xfff0b8,
            emissiveIntensity: 2.2
        });
        var matTail = new THREE.MeshStandardMaterial({
            color: 0xff3b30,
            emissive: 0xff2a1f,
            emissiveIntensity: 1.6
        });

        // chassis + coupling
        box(9.4, 0.3, 1.9, matDark, 0.2, 0.8, 0, truck);
        box(1.2, 0.2, 1.0, matDark, 2.45, 1.0, 0, truck);

        // cab (cab-over design, sits clear of the wheels)
        box(2.2, 2.0, 2.3, matCobalt, 4.0, 2.15, 0, truck);
        box(2.22, 0.12, 2.32, matCoral, 4.0, 1.55, 0, truck);
        box(0.06, 0.95, 2.0, matGlass, 5.12, 2.6, 0, truck);              // windshield
        box(1.1, 0.85, 0.06, matGlass, 4.05, 2.65, 1.17, truck);          // side windows
        box(1.1, 0.85, 0.06, matGlass, 4.05, 2.65, -1.17, truck);
        box(0.06, 0.7, 1.7, matDark, 5.12, 1.75, 0, truck);               // grille
        box(0.08, 0.22, 0.42, matLamp, 5.13, 1.45, 0.85, truck);          // headlights
        box(0.08, 0.22, 0.42, matLamp, 5.13, 1.45, -0.85, truck);
        box(0.35, 0.3, 2.5, matDark, 5.2, 0.98, 0, truck);                // bumper
        box(0.12, 0.3, 0.1, matDark, 4.95, 2.55, 1.38, truck);            // mirrors
        box(0.12, 0.3, 0.1, matDark, 4.95, 2.55, -1.38, truck);
        var deflector = box(1.3, 0.7, 2.2, matCobaltDark, 3.55, 3.5, 0, truck);
        deflector.rotation.z = -0.25;

        // container trailer
        var sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.6, metalness: 0.05 });
        var doorMat = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.6, metalness: 0.05 });
        var endMat = std(0xe3e9e6, { roughness: 0.7 });
        var roofMat = std(0xd5ddd9, { roughness: 0.8 });
        var containerMats = [endMat, doorMat, roofMat, matDark, sideMat, sideMat];
        var container = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.7, 2.4), containerMats);
        container.position.set(-1.3, 2.5, 0);
        truck.add(container);
        box(6.2, 0.2, 1.8, matDark, -1.3, 1.05, 0, truck);                 // riser under the container
        box(0.12, 0.25, 2.2, matDark, -4.7, 1.0, 0, truck);                // rear bar
        box(0.06, 0.18, 0.3, matTail, -4.66, 1.3, 0.95, truck);            // tail lights
        box(0.06, 0.18, 0.3, matTail, -4.66, 1.3, -0.95, truck);

        // wheels
        var tireMat = std(0x0a0a0a, { roughness: 0.92 });
        var hubMat = std(0xd5dbd8, { roughness: 0.35, metalness: 0.5 });
        function addWheel(x, z) {
            var pivot = new THREE.Group();
            pivot.position.set(x, 0.55, z);
            var tire = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 20), tireMat);
            tire.rotation.x = Math.PI / 2;
            pivot.add(tire);
            var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.44, 12), hubMat);
            hub.rotation.x = Math.PI / 2;
            pivot.add(hub);
            // a bar across the hub so the spin is visible
            pivot.add(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.09, 0.46), hubMat));
            truck.add(pivot);
            wheels.push({ obj: pivot, axis: 'z', sign: -1, r: 0.55 });
        }
        [4.2, 1.7, -2.6, -3.8].forEach(function (x) {
            addWheel(x, 1.08);
            addWheel(x, -1.08);
        });
    }

    // Brand lettering on the cargo box sides (transparent, so the box colour shows through)
    function drawBoxDecal(ctx, w, h) {
        ctx.clearRect(0, 0, w, h);
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#06110c';
        ctx.font = '800 ' + Math.round(h * 0.5) + 'px Sora, Inter, Arial, sans-serif';
        ctx.fillText('DEEP LOGISTICS', w / 2, h * 0.38);
        ctx.fillStyle = '#ff7f50';
        ctx.fillRect(w * 0.18, h * 0.68, w * 0.64, h * 0.035);
        ctx.fillStyle = '#1558c9';
        ctx.font = '600 ' + Math.round(h * 0.15) + 'px Inter, Arial, sans-serif';
        ctx.fillText('REDEFINING TIME  \u2022  PAN-INDIA FREIGHT', w / 2, h * 0.86);
    }

    var TRUCK_SCALE = 0.6;           // model is ~19.7 units long; scene truck is ~11.8
    function buildGLBTruck(gltf) {
        var model = gltf.scene;
        model.rotation.y = Math.PI / 2;            // the file faces +Z, the scene drives along +X
        model.scale.setScalar(TRUCK_SCALE);

        model.traverse(function (o) {
            if (!o.isMesh) return;
            o.castShadow = !lowPower;
            var name = o.material && o.material.name;
            if (name === 'body') {                 // cobalt clear-coat paint
                o.material = new THREE.MeshPhysicalMaterial({
                    color: COBALT, metalness: 0.55, roughness: 0.3,
                    clearcoat: 1, clearcoatRoughness: 0.06
                });
            } else if (name === 'kaca') {          // glass
                o.material = new THREE.MeshPhysicalMaterial({
                    color: 0x05090f, metalness: 0.9, roughness: 0.06
                });
            } else if (name === 'pelek') {         // rims
                o.material.envMapIntensity = 1.5;
            } else if (name === 'light') {         // headlights
                o.material.emissiveIntensity = 2.4;
            } else if (name === 'lamp_red') {      // tail / marker lamps
                o.material.emissiveIntensity = 1.8;
            } else if (name === 'box') {
                o.material.envMapIntensity = 0.7;
            }
        });

        // wheels: each axle assembly is its own node, pivoting on the axle
        for (var i = 0; i < 5; i++) {
            var axle = model.getObjectByName('axle' + i);
            if (axle) wheels.push({ obj: axle, axis: 'x', sign: 1, r: 0.65 * TRUCK_SCALE });
        }

        // brand decals, one per side of the cargo box (model units, before scaling)
        var decal = canvasTexture(2400, 380, drawBoxDecal);
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(function () {
                var d = decal.userData;
                d.draw(d.ctx, d.w, d.h);
                decal.needsUpdate = true;
            });
        }
        [1, -1].forEach(function (side) {
            var plane = new THREE.Mesh(
                new THREE.PlaneGeometry(14.4, 2.28),
                new THREE.MeshStandardMaterial({
                    map: decal, transparent: true, roughness: 0.6, metalness: 0,
                    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
                })
            );
            plane.position.set(side * 1.64, 3.55, -1.4);
            plane.rotation.y = side * Math.PI / 2;
            model.add(plane);
        });

        truck.add(model);
    }

    function useProceduralTruck() {
        if (truckState === 'ready') return;
        buildProceduralTruck();
        truckState = 'ready';
    }

    (function loadTruck() {
        var url = holder.getAttribute('data-model');
        if (!url) { useProceduralTruck(); return; }
        var timer = setTimeout(useProceduralTruck, 12000);       // very slow connection: show the simple truck
        new GLTFLoader().load(url, function (gltf) {
            if (truckState === 'ready') return;                  // fallback already in place
            clearTimeout(timer);
            try {
                buildGLBTruck(gltf);
                truckState = 'ready';
            } catch (err) {
                useProceduralTruck();
            }
        }, undefined, function () {
            clearTimeout(timer);
            useProceduralTruck();
        });
    })();

    // soft contact shadow that travels with the truck
    var blob = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 3.6),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.set(0.3, 0.03, 0);
    truck.add(blob);

    // ---------- shipping containers (port stack) ----------
    var stack = new THREE.Group();
    stack.position.set(-1, 0, -8.5);
    scene.add(stack);
    function stackContainer(hex, x, y, z) {
        var tex = ribTexture(hex);
        tex.wrapS = THREE.RepeatWrapping;
        var m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65, metalness: 0.1 });
        box(6, 2.6, 2.4, m, x, y, z, stack);
    }
    stackContainer('#1558c9', -6.5, 1.3, 0);
    stackContainer('#e9efec', 0, 1.3, 0);
    stackContainer('#ff7f50', 6.5, 1.3, 0);
    stackContainer('#0f44a0', -3.2, 3.9, 0);
    stackContainer('#e9efec', 3.3, 3.9, 0);

    // ---------- shipments: pallets with wrapped cartons ----------
    var cartonMat = std(CARDBOARD, { roughness: 0.85 });
    var tapeMat = std(0xa77d52, { roughness: 0.8 });
    var palletMat = std(0x7a5a3a, { roughness: 0.9 });
    function palletStack(x, z, rotY) {
        var g = new THREE.Group();
        g.position.set(x, 0, z);
        g.rotation.y = rotY;
        box(2.2, 0.18, 1.6, palletMat, 0, 0.09, 0, g);
        for (var i = 0; i < 2; i++) {
            for (var j = 0; j < 2; j++) {
                box(1.0, 0.95, 0.75, cartonMat, -0.55 + i * 1.1, 0.66, -0.4 + j * 0.8, g);
                box(1.02, 0.06, 0.2, tapeMat, -0.55 + i * 1.1, 1.14, -0.4 + j * 0.8, g);
            }
        }
        box(1.0, 0.9, 0.75, cartonMat, 0, 1.6, 0, g);
        box(1.02, 0.06, 0.2, tapeMat, 0, 2.06, 0, g);
        scene.add(g);
    }
    palletStack(8.2, 3.9, -0.25);
    palletStack(-9.5, -3.6, 0.3);

    // ---------- floating parcels orbiting the truck ----------
    var parcels = [];
    var parcelColors = [COBALT, CORAL, CARDBOARD, 0xe9efec, COBALT, CARDBOARD];
    parcelColors.forEach(function (c, i) {
        var s = 0.45 + (i % 3) * 0.12;
        var p = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), std(c, { roughness: 0.6 }));
        p.userData = { a: (i / parcelColors.length) * Math.PI * 2, r: 7.5 + (i % 2) * 1.6, h: 4.6 + (i % 3) * 0.7, s: 0.12 + (i % 3) * 0.03 };
        scene.add(p);
        parcels.push(p);
    });

    // ---------- sizing ----------
    var size = { w: 1, h: 1, aspect: 1 };
    function resize() {
        var w = holder.clientWidth || 1;
        var h = holder.clientHeight || 1;
        size.w = w;
        size.h = h;
        size.aspect = w / h;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
        renderer.setSize(w, h, false);
        camera.aspect = size.aspect;
        camera.updateProjectionMatrix();
    }

    // ---------- interaction state ----------
    var mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (finePointer) {
        hero.addEventListener('pointermove', function (e) {
            var r = hero.getBoundingClientRect();
            mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
            mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1;
        });
    }

    var started = false;
    var visible = true;
    var rafId = 0;
    var last = 0;
    var introT = 0;
    var introDelay = 0;
    var scrollSmooth = 0;
    var roadSpeed = 14;
    var clock = 0;

    function update(dt) {
        clock += dt;
        var heroH = Math.max(hero.offsetHeight, 1);
        var target = clamp(window.scrollY / heroH, 0, 1);
        scrollSmooth += (target - scrollSmooth) * Math.min(1, dt * 6);
        var ps = scrollSmooth;

        // drive-in intro, then cruise
        truck.visible = truckState === 'ready';
        if (truckState === 'ready') {            // the drive-in waits until the model has loaded
            if (introDelay > 0) {
                introDelay -= dt;
            } else if (introT < 1) {
                introT = Math.min(1, introT + dt / 2.6);
            }
        }
        var e = 1 - Math.pow(1 - introT, 3);
        var cruise = 5.5;
        roadSpeed = lerp(16, cruise, e);
        truck.position.x = lerp(-18, 0, e) + ps * 3.2;
        truck.position.y = Math.sin(clock * 6) * 0.012;
        truck.rotation.z = Math.sin(clock * 3.1) * 0.003;

        // road flows backwards while wheels turn forwards
        roadTex.offset.x += (roadSpeed / 5.8) * dt;
        for (var i = 0; i < wheels.length; i++) {
            var w = wheels[i];
            w.obj.rotation[w.axis] += w.sign * (roadSpeed / w.r) * dt;
        }

        // orbiting parcels
        for (var k = 0; k < parcels.length; k++) {
            var d = parcels[k].userData;
            d.a += d.s * dt;
            parcels[k].position.set(
                0.5 + Math.cos(d.a) * d.r,
                d.h + Math.sin(clock * 1.2 + k) * 0.25,
                Math.sin(d.a) * d.r * 0.55 - 1
            );
            parcels[k].rotation.x += dt * 0.5;
            parcels[k].rotation.y += dt * 0.7;
        }

        // camera: front 3/4 view swings round to the side as you scroll
        mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 3);
        mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 3);
        var distMul = Math.min(1.9, Math.max(1, 1.75 / size.aspect));
        var theta = lerp(1.0, 1.78, ps) + mouse.sx * 0.07;
        var dist = lerp(16.5, 19, ps) * distMul;
        var camH = lerp(4.6, 3, ps) - mouse.sy * 0.5;
        var tx = ps * 3.2 * 0.85 + 0.4;   // camera ignores the drive-in so the truck visibly arrives
        camera.position.set(tx + Math.cos(theta) * dist, camH, Math.sin(theta) * dist);
        camera.lookAt(tx, 1.6, 0);

        // on wide screens the truck sits to the right of the headline, then centres on scroll
        if (size.w >= 992) {
            camera.setViewOffset(size.w, size.h, -size.w * lerp(0.2, 0.03, ps), 0, size.w, size.h);
        } else if (camera.view && camera.view.enabled) {
            camera.clearViewOffset();
        }
    }

    // Adaptive quality: if frames are slow, step the render resolution down (never below 1x)
    var perfWarm = 0, perfFrames = 0, perfSum = 0;
    function adaptQuality(dt) {
        if (perfWarm < 90) { perfWarm++; return; }      // ignore start-up spikes (shader compile, texture upload)
        perfSum += dt;
        perfFrames++;
        if (perfFrames < 90) return;
        var avg = perfSum / perfFrames;
        perfSum = 0;
        perfFrames = 0;
        if (avg > 0.028 && maxPixelRatio > 1) {
            maxPixelRatio = Math.max(1, maxPixelRatio - 0.25);
            resize();
        }
    }

    function frame(now) {
        rafId = requestAnimationFrame(frame);
        var dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        update(dt);
        renderer.render(scene, camera);
        adaptQuality(dt);
    }

    function play() {
        if (rafId || !started || !visible || document.hidden) return;
        last = performance.now();
        rafId = requestAnimationFrame(frame);
    }

    function pause() {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
    }

    // ---------- lifecycle ----------
    resize();
    window.addEventListener('resize', resize);
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(holder);

    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
            if (visible) play(); else pause();
        }).observe(hero);
    }
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) pause(); else play();
    });

    canvas.addEventListener('webglcontextlost', function (ev) {
        ev.preventDefault();
        pause();
        hero.classList.remove('hero--3d', 'hero--3d-live');   // fall back to the photo hero
    });

    // First frame so the scene is ready the moment it fades in
    update(0);
    renderer.render(scene, camera);
    hero.classList.add('hero--3d');

    function start(delaySeconds) {
        if (started) return;
        started = true;
        introDelay = Math.max(0, delaySeconds || 0);
        hero.classList.add('hero--3d-live');
        play();
    }

    window.DLHero3D = { start: start };

    // Safety net: if script.js never calls start() (e.g. GSAP failed to load)
    setTimeout(function () { start(0); }, 3500);
})();

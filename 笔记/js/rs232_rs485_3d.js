    (function () {
      "use strict";

      // ================= 全局状态 =================
      const state = {
        mode: "232",         // "232" | "485" | "compare"
        noise: 0,            // 0..100
        termOn: true,        // RS-485 末端 120Ω 终端电阻开关
        targetAddr: 2,       // 1 | 2 | 3
        autoRotate: true,
        payloadByte: 0x41,   // 'A'
        payloadLabel: "A (0x41)",
        packetsSent: 0,
        bitErrors: 0,
        activeTransmissions: [], // 3D 飞行脉冲队列
        scopePhase: 0,
        lastBits: byteTo8N1(0x41),
        activeBitIdx: -1,
        rxActiveBitIdx: -1,
        txBusyUntil: 0,
        deMode: "IDLE",      // "IDLE" | "TX" | "RX"
      };

      const logBox = document.getElementById("logBox");
      function addLog(text, cls = "") {
        const now = new Date();
        const t = [now.getHours(), now.getMinutes(), now.getSeconds()].map(n => String(n).padStart(2, "0")).join(":");
        const div = document.createElement("div");
        div.className = "log-line " + cls;
        div.textContent = `[${t}] ${text}`;
        logBox.appendChild(div);
        while (logBox.children.length > 60) logBox.removeChild(logBox.firstChild);
        logBox.scrollTop = logBox.scrollHeight;
      }

      // 8N1 帧：起始位 0 + 8 位 LSB 低位先行 + 停止位 1
      function byteTo8N1(byteVal) {
        const b = byteVal & 0xff;
        const bits = [{ label: "ST", val: 0, kind: "start" }];
        for (let i = 0; i < 8; i++) {
          bits.push({ label: `D${i}`, val: (b >> i) & 1, kind: "data" });
        }
        bits.push({ label: "SP", val: 1, kind: "stop" });
        return bits;
      }

      function parsePayloadByte(str) {
        const s = String(str || "").trim();
        if (!s) return { byte: 0x41, label: "A (0x41)" };
        if (/^0x[0-9a-fA-F]{1,2}$/.test(s)) {
          const val = parseInt(s, 16);
          return { byte: val, label: `0x${val.toString(16).toUpperCase().padStart(2, "0")}` };
        }
        const ch = s.charCodeAt(0) & 0xff;
        return { byte: ch, label: `${s[0]} (0x${ch.toString(16).toUpperCase().padStart(2, "0")})` };
      }

      function renderBitStrip() {
        const strip = document.getElementById("bitStrip");
        strip.innerHTML = state.lastBits.map((b, idx) => {
          const cls = [
            "bit-cell",
            b.kind,
            idx === state.activeBitIdx ? "active" : ""
          ].filter(Boolean).join(" ");
          return `<div class="${cls}"><span class="b-lbl">${b.label}</span><span class="b-val">${b.val}</span></div>`;
        }).join("");
      }

      function updateLegendAndControls() {
        const is232 = state.mode === "232";
        const is485 = state.mode === "485";
        document.querySelectorAll(".mode-tab").forEach(b => b.classList.toggle("active", b.dataset.mode === state.mode));
        document.getElementById("targetNodeGroup").style.opacity = is232 ? "0.42" : "1";
        document.getElementById("targetNodeSelect").disabled = is232;
        document.getElementById("termGroup").style.opacity = is232 ? "0.42" : "1";
        document.getElementById("termToggle").disabled = is232;
        document.getElementById("duplexBtn").disabled = !is232;
        document.getElementById("duplexBtn").style.opacity = is232 ? "1" : "0.45";

        const modeName = document.getElementById("hudModeName");
        const legend = document.getElementById("hudLegend");
        const duplexLbl = document.getElementById("duplexLabel");
        const m4v = document.getElementById("m4v");

        if (is232) {
          modeName.textContent = "RS-232 · 单端全双工 (1对1)";
          modeName.style.color = "#38bdf8";
          duplexLbl.textContent = "全双工双向";
          m4v.textContent = "全双工 · 1对1";
          legend.innerHTML = `
            <span><i class="legend-dot" style="background:#38bdf8"></i> TX (+12V=0 / -12V=1)</span>
            <span><i class="legend-dot" style="background:#fb7185"></i> RX</span>
            <span><i class="legend-dot" style="background:#94a3b8"></i> GND 参考地</span>`;
        } else if (is485) {
          modeName.textContent = "RS-485 · 差分半双工 (1对多总线)";
          modeName.style.color = "#f59e0b";
          duplexLbl.textContent = "半双工轮询";
          m4v.textContent = "半双工 · 1对多";
          legend.innerHTML = `
            <span><i class="legend-dot" style="background:#f59e0b"></i> A (D+)</span>
            <span><i class="legend-dot" style="background:#2dd4bf"></i> B (D-)</span>
            <span><i class="legend-dot" style="background:#34d399"></i> 120Ω 终端电阻</span>`;
        } else {
          modeName.textContent = "同屏抗干扰对比 · 232 (前) vs 485 (后)";
          modeName.style.color = "#34d399";
          duplexLbl.textContent = "双路同步发包";
          m4v.textContent = "同噪声实时对比";
          legend.innerHTML = `
            <span><i class="legend-dot" style="background:#38bdf8"></i> 前排 RS-232 单端</span>
            <span><i class="legend-dot" style="background:#f59e0b"></i> 后排 RS-485 A/B 双绞</span>
            <span><i class="legend-dot" style="background:#f43f5e"></i> 干扰/反射警示</span>`;
        }
      }

      // ================= Three.js 3D 实验室 =================
      const canvas = document.getElementById("sceneCanvas");
      const viewport = document.getElementById("stageViewport");
      let renderer, scene, camera;
      let group232, group485;
      let emiRings = [];
      let ledRefs = { tx232: null, rx232: null, master485: null, nodes485: {} };
      let termMeshEnd = null, termLabelEnd = null;
      let curves = {};
      let pulseMeshes = []; // 飞行中的 3D 比特球
      let camOrbit = { theta: 0.42, phi: 0.62, radius: 13.5, target: null };
      let dragState = { active: false, x: 0, y: 0 };
      let webglOk = false;

      function makeLabelSprite(text, bg, fg, scaleX = 2.4, scaleY = 0.56) {
        const c = document.createElement("canvas");
        c.width = 512;
        c.height = 128;
        const g = c.getContext("2d");
        g.fillStyle = bg;
        g.strokeStyle = "rgba(148,163,184,0.45)";
        g.lineWidth = 4;
        roundRect(g, 8, 14, 496, 100, 22);
        g.fill();
        g.stroke();
        g.fillStyle = fg;
        g.font = "bold 40px 'PingFang SC','Microsoft YaHei UI',Consolas,sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(text, 256, 66);
        const tex = new THREE.CanvasTexture(c);
        const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
        const sp = new THREE.Sprite(mat);
        sp.scale.set(scaleX, scaleY, 1);
        return sp;
      }

      function roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      }

      function createBoxDevice(w, h, d, color, accentColor) {
        const g = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.35 })
        );
        body.position.y = h / 2;
        body.castShadow = true;
        body.receiveShadow = true;
        g.add(body);

        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.04, 0.07, d + 0.04),
          new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.35, roughness: 0.3 })
        );
        trim.position.y = h - 0.14;
        g.add(trim);

        // 指示 LED
        const led = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 14, 14),
          new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x10b981, emissiveIntensity: 0.15 })
        );
        led.position.set(0, h + 0.1, d * 0.25);
        g.add(led);

        return { group: g, led };
      }

      function createTurnstileMini(color, accent) {
        const g = new THREE.Group();
        // 左右窄箱体 + 中间透明玻璃门翼
        const pillarGeo = new THREE.BoxGeometry(0.32, 1.35, 1.2);
        const pillarMat = new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.32 });
        const p1 = new THREE.Mesh(pillarGeo, pillarMat);
        p1.position.set(0, 0.675, -0.58);
        p1.castShadow = true;
        const p2 = new THREE.Mesh(pillarGeo, pillarMat);
        p2.position.set(0, 0.675, 0.58);
        p2.castShadow = true;
        g.add(p1, p2);

        const glass = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.85, 0.86),
          new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.38, roughness: 0.1, metalness: 0.2 })
        );
        glass.position.set(0, 0.65, 0);
        g.add(glass);

        const led = new THREE.Mesh(
          new THREE.SphereGeometry(0.13, 14, 14),
          new THREE.MeshStandardMaterial({ color: 0x475569, emissive: accent, emissiveIntensity: 0.2 })
        );
        led.position.set(0, 1.5, 0);
        g.add(led);
        return { group: g, led };
      }

      function buildTwistedCurves(startX, endX, baseY, baseZ, turns, amp) {
        const ptsA = [], ptsB = [];
        const steps = 80;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = startX + (endX - startX) * t;
          const ang = t * Math.PI * 2 * turns;
          ptsA.push(new THREE.Vector3(x, baseY + Math.sin(ang) * amp, baseZ + Math.cos(ang) * amp));
          ptsB.push(new THREE.Vector3(x, baseY - Math.sin(ang) * amp, baseZ - Math.cos(ang) * amp));
        }
        return {
          curveA: new THREE.CatmullRomCurve3(ptsA),
          curveB: new THREE.CatmullRomCurve3(ptsB),
        };
      }

      function initThree() {
        try {
          if (typeof THREE === "undefined") throw new Error("THREE not loaded");
          renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          renderer.shadowMap.enabled = true;
          renderer.shadowMap.type = THREE.PCFSoftShadowMap;
          webglOk = true;
        } catch (err) {
          document.getElementById("webglFallback").style.display = "flex";
          addLog("WebGL 不可用，已切换为示波器与教程模式", "log-err");
          return;
        }

        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x070c17);
        scene.fog = new THREE.Fog(0x070c17, 18, 42);

        camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
        camOrbit.target = new THREE.Vector3(0, 0.8, 0);

        // 棚拍三点布光
        scene.add(new THREE.AmbientLight(0xcbd5e1, 0.58));
        const keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
        keyLight.position.set(6, 12, 8);
        keyLight.castShadow = true;
        scene.add(keyLight);
        const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
        rimLight.position.set(-8, 6, -6);
        scene.add(rimLight);

        // 实验台地面网格
        const grid = new THREE.GridHelper(28, 28, 0x223859, 0x132036);
        grid.position.y = 0;
        scene.add(grid);

        // ---------------- 1. RS-232 3D 台架 ----------------
        group232 = new THREE.Group();
        const plate232 = new THREE.Mesh(
          new THREE.BoxGeometry(11.4, 0.08, 3.6),
          new THREE.MeshStandardMaterial({ color: 0x0d1b2f, roughness: 0.78, metalness: 0.15 })
        );
        plate232.receiveShadow = true;
        group232.add(plate232);

        const ipc232 = createBoxDevice(1.8, 1.5, 1.6, 0x1e3a5f, 0x38bdf8);
        ipc232.group.position.set(-4.2, 0.04, 0);
        group232.add(ipc232.group);
        ledRefs.tx232 = ipc232.led;
        const lblIpc232 = makeLabelSprite("IPC 上位机 (DB9)", "rgba(12,42,72,0.92)", "#7dd3fc", 2.7, 0.58);
        lblIpc232.position.set(-4.2, 2.25, 0);
        group232.add(lblIpc232);

        const dev232 = createTurnstileMini(0x334155, 0xfb7185);
        dev232.group.position.set(4.2, 0.04, 0);
        group232.add(dev232.group);
        ledRefs.rx232 = dev232.led;
        const lblDev232 = makeLabelSprite("闸机模组 (1对1)", "rgba(68,18,36,0.92)", "#fecdd3", 2.6, 0.58);
        lblDev232.position.set(4.2, 2.25, 0);
        group232.add(lblDev232);

        // 3 根单端平行线：TX / RX / GND
        const cTX = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-3.3, 0.92, -0.52),
          new THREE.Vector3(0, 1.08, -0.68),
          new THREE.Vector3(4.0, 0.92, -0.45),
        ]);
        const cRX = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-3.3, 0.92, 0.02),
          new THREE.Vector3(0, 0.85, 0.02),
          new THREE.Vector3(4.0, 0.92, 0.02),
        ]);
        const cGND = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-3.3, 0.58, 0.56),
          new THREE.Vector3(0, 0.42, 0.65),
          new THREE.Vector3(4.0, 0.58, 0.45),
        ]);
        curves.tx232 = cTX;
        curves.rx232 = cRX;
        curves.gnd232 = cGND;

        group232.add(new THREE.Mesh(new THREE.TubeGeometry(cTX, 40, 0.065, 10, false), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 })));
        group232.add(new THREE.Mesh(new THREE.TubeGeometry(cRX, 40, 0.065, 10, false), new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.35 })));
        group232.add(new THREE.Mesh(new THREE.TubeGeometry(cGND, 40, 0.055, 10, false), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 })));

        const lblTx = makeLabelSprite("TX → RX (+12/-12V)", "rgba(8,22,38,0.88)", "#38bdf8", 2.2, 0.44);
        lblTx.position.set(0, 1.56, -0.7);
        group232.add(lblTx);
        const lblGnd = makeLabelSprite("GND 参考地 (怕干扰)", "rgba(15,23,42,0.88)", "#cbd5e1", 2.3, 0.42);
        lblGnd.position.set(0, 0.25, 1.15);
        group232.add(lblGnd);

        // 电磁噪声干扰环（挂在 232 中段）
        for (let i = 0; i < 3; i++) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.65 + i * 0.22, 0.025, 8, 32),
            new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0 })
          );
          ring.position.set((i - 1) * 1.1, 0.9, 0);
          ring.rotation.y = Math.PI / 2;
          group232.add(ring);
          emiRings.push(ring);
        }
        scene.add(group232);

        // ---------------- 2. RS-485 3D 差分双绞线总线台架 ----------------
        group485 = new THREE.Group();
        const plate485 = new THREE.Mesh(
          new THREE.BoxGeometry(12.2, 0.08, 4.0),
          new THREE.MeshStandardMaterial({ color: 0x101c28, roughness: 0.78, metalness: 0.15 })
        );
        plate485.receiveShadow = true;
        group485.add(plate485);

        const ipc485 = createBoxDevice(1.7, 1.5, 1.5, 0x1e3a5f, 0xf59e0b);
        ipc485.group.position.set(-4.8, 0.04, 0);
        group485.add(ipc485.group);
        ledRefs.master485 = ipc485.led;
        const lblM485 = makeLabelSprite("USB-485 主站", "rgba(69,39,8,0.92)", "#fde68a", 2.4, 0.56);
        lblM485.position.set(-4.8, 2.25, 0);
        group485.add(lblM485);

        // 3 个串联闸机从站（#01 / #02 / #03）
        const nodeSpecs = [
          { addr: 1, x: -0.9, name: "#01 FT120-N" },
          { addr: 2, x: 1.9, name: "#02 FT120-ND" },
          { addr: 3, x: 4.7, name: "#03 PG500-128" },
        ];
        for (const ns of nodeSpecs) {
          const gate = createTurnstileMini(0x334155, 0x2dd4bf);
          gate.group.position.set(ns.x, 0.04, 0);
          group485.add(gate.group);
          ledRefs.nodes485[ns.addr] = gate.led;
          const sp = makeLabelSprite(ns.name, "rgba(13,44,44,0.92)", "#99f6e4", 2.15, 0.5);
          sp.position.set(ns.x, 2.18, 0);
          group485.add(sp);
        }

        // 真实螺旋缠绕的 A/B 双绞线（从主站 -3.95 一直连到末端 +5.55）
        const tw = buildTwistedCurves(-3.95, 5.55, 0.72, 0.75, 11, 0.13);
        curves.a485 = tw.curveA;
        curves.b485 = tw.curveB;

        const meshA = new THREE.Mesh(
          new THREE.TubeGeometry(tw.curveA, 120, 0.058, 10, false),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.2 })
        );
        const meshB = new THREE.Mesh(
          new THREE.TubeGeometry(tw.curveB, 120, 0.058, 10, false),
          new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.3, metalness: 0.2 })
        );
        group485.add(meshA, meshB);
        group485.userData.twistedMeshes = [meshA, meshB];

        // 分接头竖线连进每个闸机
        for (const ns of nodeSpecs) {
          const tap = new THREE.Mesh(
            new THREE.CylinderGeometry(0.032, 0.032, 0.65, 8),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
          );
          tap.rotation.x = Math.PI / 2;
          tap.position.set(ns.x, 0.72, 0.42);
          group485.add(tap);
        }

        // 首尾 120Ω 终端电阻实体
        const resStart = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.48, 0.24),
          new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.35 })
        );
        resStart.position.set(-3.95, 0.72, 0.75);
        group485.add(resStart);

        termMeshEnd = new THREE.Mesh(
          new THREE.BoxGeometry(0.26, 0.56, 0.28),
          new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.45 })
        );
        termMeshEnd.position.set(5.55, 0.72, 0.75);
        group485.add(termMeshEnd);

        termLabelEnd = makeLabelSprite("120Ω ON", "rgba(6,78,59,0.92)", "#6ee7b7", 1.55, 0.42);
        termLabelEnd.position.set(5.55, 1.38, 0.95);
        group485.add(termLabelEnd);

        const lblAB = makeLabelSprite("A(D+) / B(D-) 双绞差分总线", "rgba(15,23,42,0.88)", "#fde68a", 3.1, 0.44);
        lblAB.position.set(0.6, 0.24, 1.5);
        group485.add(lblAB);

        // 485 区域的 EMI 环
        for (let i = 0; i < 3; i++) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.75 + i * 0.16, 0.024, 8, 32),
            new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0 })
          );
          ring.position.set(-0.5 + i * 2.0, 0.75, 0.75);
          ring.rotation.y = Math.PI / 2;
          group485.add(ring);
          emiRings.push(ring);
        }

        scene.add(group485);

        applySceneModeLayout();
        handleResize();
        bindCameraDrag();
      }

      function applySceneModeLayout() {
        if (!webglOk) return;
        if (state.mode === "232") {
          group232.visible = true;
          group485.visible = false;
          group232.position.set(0, 0, 0);
          camOrbit.radius = 12.2;
          camOrbit.target.set(0, 0.85, 0);
        } else if (state.mode === "485") {
          group232.visible = false;
          group485.visible = true;
          group485.position.set(0, 0, 0);
          camOrbit.radius = 15.2;
          camOrbit.target.set(0.35, 0.45, 0.25);
        } else {
          group232.visible = true;
          group485.visible = true;
          group232.position.set(0, 0, 2.35);
          group485.position.set(0, 0, -2.55);
          camOrbit.radius = 16.5;
          camOrbit.target.set(0.2, 0.8, -0.1);
        }
      }

      function bindCameraDrag() {
        canvas.addEventListener("pointerdown", e => {
          dragState.active = true;
          dragState.x = e.clientX;
          dragState.y = e.clientY;
          state.autoRotate = false;
          document.getElementById("autoRotateBtn").textContent = "自动环绕";
        });
        window.addEventListener("pointermove", e => {
          if (!dragState.active) return;
          const dx = e.clientX - dragState.x;
          const dy = e.clientY - dragState.y;
          dragState.x = e.clientX;
          dragState.y = e.clientY;
          camOrbit.theta -= dx * 0.007;
          camOrbit.phi = Math.max(0.22, Math.min(1.42, camOrbit.phi - dy * 0.006));
        });
        window.addEventListener("pointerup", () => { dragState.active = false; });
        canvas.addEventListener("wheel", e => {
          e.preventDefault();
          camOrbit.radius = Math.max(6.5, Math.min(26, camOrbit.radius + e.deltaY * 0.01));
        }, { passive: false });
      }

      function handleResize() {
        if (!labInited || !webglOk || !labActive) return;
        const w = viewport.clientWidth || 640;
        const h = viewport.clientHeight || 420;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        resizeScope();
      }
      window.addEventListener("resize", handleResize);

      // ================= 3D 飞行脉冲与逻辑仿真 =================
      function spawnPulseSphere(curve, color, parentGroup, reverse = false, speed = 0.72, yOffset = 0, isReflection = false, meta = {}) {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(isReflection ? 0.14 : 0.16, 12, 12),
          new THREE.MeshBasicMaterial({ color })
        );
        parentGroup.add(mesh);
        pulseMeshes.push({ mesh, curve, parentGroup, t: reverse ? 1 : 0, reverse, speed, yOffset, isReflection, ...meta });
      }

      function triggerSend(fullDuplexBoth = false) {
        const parsed = parsePayloadByte(document.getElementById("payloadInput").value);
        state.payloadByte = parsed.byte;
        state.payloadLabel = parsed.label;
        state.lastBits = byteTo8N1(parsed.byte);
        state.packetsSent++;
        renderBitStrip();

        const noiseHigh = state.noise >= 55;
        const errNow232 = noiseHigh && (state.mode === "232" || state.mode === "compare");
        if (errNow232) state.bitErrors++;

        const bitTime = performance.now();
        state.txBusyUntil = bitTime + 1500;

        if (state.mode === "232" || state.mode === "compare") {
          if (webglOk) {
            spawnPulseSphere(curves.tx232, errNow232 ? 0xf43f5e : 0x38bdf8, group232, false, 0.85, 0.02, false, { kind: "232tx" });
            if (fullDuplexBoth || state.mode === "232") {
              setTimeout(() => {
                if (webglOk) spawnPulseSphere(curves.rx232, errNow232 ? 0xf43f5e : 0xfb7185, group232, true, 0.82, -0.02, false, { kind: "232rx" });
              }, fullDuplexBoth ? 0 : 320);
            }
          }
          addLog(
            `[RS-232] TX→RX 帧 ${parsed.label} ${fullDuplexBoth ? "(全双工双向对发)" : ""} ${errNow232 ? "⚠ 噪声过强，单端解码误码!" : "✓ 解码 OK"}`,
            errNow232 ? "log-err" : "log-tx"
          );
        }

        if (state.mode === "485" || state.mode === "compare") {
          state.deMode = "TX";
          const addr = state.targetAddr;
          if (webglOk) {
            // A/B 成对反相差分脉冲
            spawnPulseSphere(curves.a485, 0xf59e0b, group485, false, 0.65, 0.14, false, { kind: "485tx", target: addr });
            spawnPulseSphere(curves.b485, 0x2dd4bf, group485, false, 0.65, -0.14, false, { kind: "485tx" });

            // 若未接 120Ω 终端电阻 → 到达末端产生红色反射回波！
            if (!state.termOn) {
              setTimeout(() => {
                spawnPulseSphere(curves.a485, 0xf43f5e, group485, true, 1.05, 0.18, true, { kind: "reflect" });
                spawnPulseSphere(curves.b485, 0xf43f5e, group485, true, 1.05, -0.18, true, { kind: "reflect" });
                addLog(`[RS-485] ⚠ 末端未接 120Ω 电阻！出现红色反射回波导致振铃畸变`, "log-err");
              }, 1480);
            }

            // 命中目标从站后半双工反向回包
            setTimeout(() => {
              state.deMode = "RX";
              const targetT = addr === 1 ? 0.32 : addr === 2 ? 0.61 : 0.91;
              const replyA = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
              group485.add(replyA);
              pulseMeshes.push({ mesh: replyA, curve: curves.a485, parentGroup: group485, t: targetT, reverse: true, speed: 0.72, yOffset: 0.1, isReflection: false, kind: "485rx", node: addr });
              addLog(`[RS-485] 从站 #0${addr} 地址匹配成功，DE/RE 切为回发 ACK (${parsed.label})${noiseHigh ? " [共模噪声已被差分抵消]" : ""}`, "log-ok");
              setTimeout(() => { state.deMode = "IDLE"; }, 950);
            }, 1300);
          }
          addLog(`[RS-485] 主站半双工广播寻址 #0${addr} · 帧 ${parsed.label}`, "log-485");
        }

        document.getElementById("m3v").textContent = `${state.packetsSent} / ${state.bitErrors}`;
      }

      // ================= 实时示波器 (Canvas 2D) =================
      const scopeCanvas = document.getElementById("scopeCanvas");
      const sctx = scopeCanvas.getContext("2d");

      function resizeScope() {
        const rect = scopeCanvas.parentElement.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        scopeCanvas.width = Math.max(240, rect.width * dpr);
        scopeCanvas.height = Math.max(180, rect.height * dpr);
        sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      function drawScope(nowMs) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = scopeCanvas.width / dpr;
        const h = scopeCanvas.height / dpr;
        sctx.clearRect(0, 0, w, h);

        // 背景细格线
        sctx.fillStyle = "#060b14";
        sctx.fillRect(0, 0, w, h);
        sctx.strokeStyle = "rgba(148,163,184,0.1)";
        sctx.lineWidth = 1;
        for (let gx = 0; gx < w; gx += w / 10) {
          sctx.beginPath(); sctx.moveTo(gx, 0); sctx.lineTo(gx, h); sctx.stroke();
        }
        for (let gy = 0; gy < h; gy += h / 4) {
          sctx.beginPath(); sctx.moveTo(0, gy); sctx.lineTo(w, gy); sctx.stroke();
        }

        const tSec = nowMs * 0.001;
        const noiseAmp = state.noise / 100;
        const bits = state.lastBits;
        const bitAt = (u) => bits[Math.min(9, Math.max(0, Math.floor(u * 10)))].val;

        const draw232Track = (topY, trackH) => {
          const midY = topY + trackH / 2;
          // 禁区阴影 (-3V ~ +3V)
          sctx.fillStyle = "rgba(244, 63, 94, 0.09)";
          sctx.fillRect(0, midY - trackH * 0.14, w, trackH * 0.28);

          sctx.fillStyle = "#94a3b8";
          sctx.font = "bold 10px Consolas, monospace";
          sctx.fillText("RS-232 (V_TX vs GND) · 负逻辑: +12V=0 / -12V=1", 8, topY + 12);

          sctx.strokeStyle = noiseAmp >= 0.55 ? "#fb7185" : "#38bdf8";
          sctx.lineWidth = 2;
          sctx.beginPath();
          for (let px = 0; px < w; px += 2) {
            const u = (px / w + tSec * 0.06) % 1;
            const bit = bitAt(u);
            // 负逻辑：bit 0 => +12V (偏上)，bit 1 => -12V (偏下)
            const ideal = bit === 0 ? -trackH * 0.31 : trackH * 0.31;
            const jit = (Math.sin(px * 0.19 + tSec * 22) * 0.65 + Math.cos(px * 0.43 - tSec * 31) * 0.35) * noiseAmp * trackH * 0.42;
            const py = Math.max(topY + 16, Math.min(topY + trackH - 4, midY + ideal + jit));
            if (px === 0) sctx.moveTo(px, py); else sctx.lineTo(px, py);
          }
          sctx.stroke();
        };

        const draw485Track = (topY, trackH) => {
          const midY = topY + trackH * 0.42;
          const diffY = topY + trackH * 0.80;
          sctx.fillStyle = "#94a3b8";
          sctx.font = "bold 10px Consolas, monospace";
          sctx.fillText("RS-485: A(琥珀) / B(青) 同向共模抖动 → 绿线 (A-B) 稳定", 8, topY + 12);

          const drawLine = (color, fn, lw = 1.6) => {
            sctx.strokeStyle = color;
            sctx.lineWidth = lw;
            sctx.beginPath();
            for (let px = 0; px < w; px += 2) {
              const py = fn(px);
              if (px === 0) sctx.moveTo(px, py); else sctx.lineTo(px, py);
            }
            sctx.stroke();
          };

          const commonNoise = (px) => (Math.sin(px * 0.12 + tSec * 14) * 0.7 + Math.cos(px * 0.29 - tSec * 19) * 0.3) * noiseAmp * trackH * 0.24;
          const ringAt = (u) => {
            if (state.termOn) return 0;
            const edge = Math.abs((u * 10) % 1);
            return Math.exp(-edge * 7) * Math.sin(edge * 42) * trackH * 0.18;
          };

          // A(D+)
          drawLine("rgba(245,158,11,0.92)", px => {
            const u = (px / w + tSec * 0.06) % 1;
            const bit = bitAt(u);
            return midY + (bit === 1 ? -trackH * 0.14 : trackH * 0.14) + commonNoise(px) + ringAt(u);
          });
          // B(D-) 反相
          drawLine("rgba(45,212,191,0.92)", px => {
            const u = (px / w + tSec * 0.06) % 1;
            const bit = bitAt(u);
            return midY + (bit === 1 ? trackH * 0.14 : -trackH * 0.14) + commonNoise(px) - ringAt(u);
          });
          // 差分 A - B（噪声完全抵消！）
          drawLine("#34d399", px => {
            const u = (px / w + tSec * 0.06) % 1;
            const bit = bitAt(u);
            return diffY + (bit === 1 ? -trackH * 0.11 : trackH * 0.11) + ringAt(u) * 0.65;
          }, 2.1);
        };

        if (state.mode === "232") {
          draw232Track(6, h - 12);
        } else if (state.mode === "485") {
          draw485Track(6, h - 12);
        } else {
          draw232Track(4, h * 0.46);
          sctx.strokeStyle = "rgba(148,163,184,0.28)";
          sctx.beginPath(); sctx.moveTo(0, h * 0.5); sctx.lineTo(w, h * 0.5); sctx.stroke();
          draw485Track(h * 0.52, h * 0.45);
        }

        // 高亮当前正在发送的比特格
        if (nowMs < state.txBusyUntil) {
          const p = 1 - (state.txBusyUntil - nowMs) / 1500;
          const idx = Math.min(9, Math.max(0, Math.floor(p * 10)));
          if (idx !== state.activeBitIdx) { state.activeBitIdx = idx; renderBitStrip(); }
        } else if (state.activeBitIdx !== -1) {
          state.activeBitIdx = -1;
          renderBitStrip();
        }
      }

      function updateTelemetry() {
        const badge = document.getElementById("scopeStatusBadge");
        const live = document.getElementById("hudLiveResult");
        const m1k = document.getElementById("m1k");
        const m1v = document.getElementById("m1v");
        const m2k = document.getElementById("m2k");
        const m2v = document.getElementById("m2v");

        const noiseHigh = state.noise >= 55;
        if (state.mode === "232") {
          m1k.textContent = "RS-232 空闲电平";
          m1v.textContent = noiseHigh ? "落入禁区 ⚠" : "-12.0 V (1)";
          m1v.style.color = noiseHigh ? "var(--accent-danger)" : "var(--accent-232)";
          m2k.textContent = "噪声容限状态";
          m2v.textContent = noiseHigh ? "单端失真乱码" : "短距正常";
          m2v.style.color = noiseHigh ? "var(--accent-danger)" : "var(--accent-diff)";
          badge.textContent = noiseHigh ? "单端误码告警" : "解码稳定";
          badge.className = "status-tag" + (noiseHigh ? " err" : "");
          live.textContent = noiseHigh ? "RS-232 受电磁干扰出现误码！" : "RS-232 信号正常 · 0 误码";
          live.style.color = noiseHigh ? "#fb7185" : "#34d399";
        } else if (state.mode === "485") {
          m1k.textContent = "RS-485 差分 A-B";
          m1v.textContent = "+2.4 V (稳健)";
          m1v.style.color = "var(--accent-diff)";
          m2k.textContent = "末端 120Ω 状态";
          m2v.textContent = state.termOn ? "已吸收无反射" : "存在反射振铃 ⚠";
          m2v.style.color = state.termOn ? "var(--accent-diff)" : "var(--accent-warn)";
          badge.textContent = !state.termOn ? "未端接振铃" : (noiseHigh ? "共模噪声已抵消" : "差分稳健");
          badge.className = "status-tag" + (!state.termOn ? " warn" : "");
          live.textContent = !state.termOn
            ? "未接 120Ω 电阻：末端发生信号反射！"
            : (noiseHigh ? "共模噪声被差分抵消 · 0 误码" : "RS-485 差分稳定 · 0 误码");
          live.style.color = !state.termOn ? "#fbbf24" : "#34d399";
        } else {
          m1k.textContent = "RS-232 状况";
          m1v.textContent = noiseHigh ? "单端乱码 ✕" : "正常";
          m1v.style.color = noiseHigh ? "var(--accent-danger)" : "var(--accent-232)";
          m2k.textContent = "RS-485 状况";
          m2v.textContent = state.termOn ? "差分稳健 ✓" : "端接缺失 ⚠";
          m2v.style.color = state.termOn ? "var(--accent-diff)" : "var(--accent-warn)";
          badge.textContent = noiseHigh ? "485 明显胜出" : "双路正常对比";
          badge.className = "status-tag" + (noiseHigh ? "" : "");
          live.textContent = noiseHigh ? "同噪声下：232 爆红误码 / 485 A-B 完好" : "拖动噪声滑块观察抗干扰差距";
          live.style.color = noiseHigh ? "#34d399" : "#93c5fd";
        }
      }

      // ================= 主动画循环 =================
      let prevTime = performance.now();
      let labActive = false;
      let labInited = false;
      let labRafId = 0;
      function animate(now) {
        if (!labActive) return;
        labRafId = requestAnimationFrame(animate);
        const dt = Math.min(0.05, (now - prevTime) * 0.001);
        prevTime = now;

        drawScope(now);
        if (!webglOk) return;

        if (state.autoRotate && !dragState.active) {
          camOrbit.theta += dt * 0.14;
        }
        const tx = camOrbit.target.x + camOrbit.radius * Math.sin(camOrbit.phi) * Math.sin(camOrbit.theta);
        const ty = camOrbit.target.y + camOrbit.radius * Math.cos(camOrbit.phi);
        const tz = camOrbit.target.z + camOrbit.radius * Math.sin(camOrbit.phi) * Math.cos(camOrbit.theta);
        camera.position.set(tx, ty, tz);
        camera.lookAt(camOrbit.target);

        // 电磁噪声视觉特效：232 环闪红、485 双绞线共模整体轻晃
        const nNorm = state.noise / 100;
        emiRings.forEach((ring, i) => {
          ring.material.opacity = nNorm * (0.28 + 0.35 * Math.abs(Math.sin(now * 0.009 + i * 1.7)));
          const s = 1 + Math.sin(now * 0.007 + i) * 0.18 * nNorm;
          ring.scale.set(s, s, 1);
        });
        const twMeshes = group485.userData.twistedMeshes || [];
        const cmShake = nNorm > 0 ? Math.sin(now * 0.015) * 0.14 * nNorm : 0;
        twMeshes.forEach(m => { m.position.y = cmShake; });

        // 更新所有飞行中的比特球
        for (let i = pulseMeshes.length - 1; i >= 0; i--) {
          const p = pulseMeshes[i];
          p.t += (p.reverse ? -1 : 1) * p.speed * dt;
          if (p.t < 0 || p.t > 1) {
            p.parentGroup.remove(p.mesh);
            p.mesh.geometry.dispose();
            p.mesh.material.dispose();
            pulseMeshes.splice(i, 1);
            continue;
          }
          const pos = p.curve.getPointAt(Math.max(0, Math.min(1, p.t)));
          const shake = (p.kind === "232tx" || p.kind === "232rx")
            ? Math.sin(now * 0.05 + i) * nNorm * 0.25
            : (p.kind === "485tx" ? cmShake : 0);
          p.mesh.position.set(pos.x, pos.y + p.yOffset + shake, pos.z);

          // 亮起目标节点 LED
          if (p.kind === "485tx" && p.target && ledRefs.nodes485[p.target]) {
            const targetT = p.target === 1 ? 0.32 : p.target === 2 ? 0.61 : 0.91;
            if (Math.abs(p.t - targetT) < 0.08) {
              ledRefs.nodes485[p.target].material.emissive.setHex(0x34d399);
              ledRefs.nodes485[p.target].material.emissiveIntensity = 1.6;
            }
          }
        }

        // LED 自然衰减
        Object.values(ledRefs.nodes485).forEach(led => {
          if (led.material.emissiveIntensity > 0.2) led.material.emissiveIntensity = Math.max(0.2, led.material.emissiveIntensity - dt * 1.1);
        });

        renderer.render(scene, camera);
      }

      // ================= 事件绑定 =================
      function setMode(nextMode) {
        state.mode = nextMode;
        updateLegendAndControls();
        applySceneModeLayout();
        updateTelemetry();
      }

      document.querySelectorAll(".mode-tab").forEach(btn => {
        btn.addEventListener("click", () => setMode(btn.dataset.mode));
      });

      document.querySelectorAll(".cam-btn[data-cam]").forEach(btn => {
        btn.addEventListener("click", () => {
          const c = btn.dataset.cam;
          if (c === "iso") { camOrbit.theta = 0.42; camOrbit.phi = 0.62; }
          if (c === "top") { camOrbit.theta = 0.01; camOrbit.phi = 0.22; }
          if (c === "side") { camOrbit.theta = 0; camOrbit.phi = 1.24; }
          state.autoRotate = false;
          document.getElementById("autoRotateBtn").textContent = "自动环绕";
        });
      });

      document.getElementById("autoRotateBtn").addEventListener("click", () => {
        state.autoRotate = !state.autoRotate;
        document.getElementById("autoRotateBtn").textContent = state.autoRotate ? "暂停环绕" : "自动环绕";
      });

      document.getElementById("payloadInput").addEventListener("input", e => {
        const p = parsePayloadByte(e.target.value);
        state.payloadByte = p.byte;
        state.payloadLabel = p.label;
        state.lastBits = byteTo8N1(p.byte);
        document.getElementById("bytePreview").textContent = `0x${p.byte.toString(16).toUpperCase().padStart(2, "0")}`;
        renderBitStrip();
      });

      document.getElementById("targetNodeSelect").addEventListener("change", e => {
        state.targetAddr = Number(e.target.value) || 2;
      });

      document.getElementById("noiseSlider").addEventListener("input", e => {
        state.noise = Number(e.target.value) || 0;
        document.getElementById("noiseVal").textContent = `${state.noise}%`;
        updateTelemetry();
      });

      document.getElementById("termToggle").addEventListener("click", () => {
        state.termOn = !state.termOn;
        const btn = document.getElementById("termToggle");
        btn.className = "toggle-pill " + (state.termOn ? "on" : "danger-on");
        document.getElementById("termStateText").textContent = state.termOn ? "ON" : "OFF";
        document.getElementById("termVal").textContent = state.termOn ? "已接通" : "未端接!";
        if (termMeshEnd) {
          termMeshEnd.material.color.setHex(state.termOn ? 0x10b981 : 0xf43f5e);
          termMeshEnd.material.emissive.setHex(state.termOn ? 0x10b981 : 0xf43f5e);
        }
        if (termLabelEnd && webglOk) {
          const newSp = makeLabelSprite(
            state.termOn ? "120Ω ON" : "120Ω 断开!",
            state.termOn ? "rgba(6,78,59,0.92)" : "rgba(127,29,29,0.92)",
            state.termOn ? "#6ee7b7" : "#fecdd3",
            1.65, 0.42
          );
          newSp.position.copy(termLabelEnd.position);
          group485.remove(termLabelEnd);
          termLabelEnd = newSp;
          group485.add(termLabelEnd);
        }
        updateTelemetry();
        addLog(state.termOn ? "末端 120Ω 终端电阻已接通，反射消除。" : "已断开末端 120Ω 终端电阻，发包将观察到信号反射！", state.termOn ? "log-ok" : "log-err");
      });

      document.getElementById("sendBtn").addEventListener("click", () => triggerSend(false));
      document.getElementById("duplexBtn").addEventListener("click", () => triggerSend(true));
      document.getElementById("clearLogBtn").addEventListener("click", () => { logBox.innerHTML = ""; });

      // 主题切换（浅色教程 / 深色实验台）
      document.getElementById("themeToggle").addEventListener("click", () => {
        const host = document.getElementById("page-rs3d") || document.documentElement;
        const next = host.getAttribute("data-theme") === "dark" ? "light" : "dark";
        host.setAttribute("data-theme", next);
        document.getElementById("themeToggle").textContent = next === "dark" ? "浅色教程" : "深色台架";
      });

      // 互动实验按钮
      document.querySelectorAll("[data-exp]").forEach(btn => {
        btn.addEventListener("click", () => {
          const exp = btn.dataset.exp;
          window.scrollTo({ top: 0, behavior: "smooth" });
          if (exp === "lab1") {
            state.noise = 0; document.getElementById("noiseSlider").value = 0; document.getElementById("noiseVal").textContent = "0%";
            setMode("232");
            setTimeout(() => triggerSend(true), 250);
          } else if (exp === "lab2") {
            state.noise = 85; document.getElementById("noiseSlider").value = 85; document.getElementById("noiseVal").textContent = "85%";
            if (!state.termOn) document.getElementById("termToggle").click();
            setMode("compare");
            setTimeout(() => triggerSend(false), 250);
          } else if (exp === "lab3") {
            state.noise = 15; document.getElementById("noiseSlider").value = 15; document.getElementById("noiseVal").textContent = "15%";
            state.targetAddr = 2; document.getElementById("targetNodeSelect").value = "2";
            if (!state.termOn) document.getElementById("termToggle").click();
            setMode("485");
            setTimeout(() => triggerSend(false), 250);
          } else if (exp === "lab4") {
            state.noise = 10; document.getElementById("noiseSlider").value = 10; document.getElementById("noiseVal").textContent = "10%";
            setMode("485");
            if (state.termOn) document.getElementById("termToggle").click();
            setTimeout(() => triggerSend(false), 280);
          }
        });
      });

      // 懒加载接口：切入 03 232/485 3D实验室分页时才初始化 WebGL
      function initLab() {
        if (labInited) return;
        labInited = true;
        initThree();
        resizeScope();
        updateLegendAndControls();
        renderBitStrip();
        updateTelemetry();
        addLog("3D 实验室已就绪（离线 Three.js）。点「发送帧」或下方「实验 1–4」开始！", "log-ok");
      }
      function setLabActive(active) {
        labActive = !!active;
        if (labActive) {
          initLab();
          prevTime = performance.now();
          handleResize();
          cancelAnimationFrame(labRafId);
          labRafId = requestAnimationFrame(animate);
        } else {
          cancelAnimationFrame(labRafId);
        }
      }
      window.RS3D_LAB = { init: initLab, resize: handleResize, setActive: setLabActive, isInited: () => labInited };
      // 若页面冷启动时已通过 #rs3d 激活本分页（turnstile_192_app.js 先于本脚本执行），立即补初始化
      if (document.getElementById("page-rs3d")?.classList.contains("active")) {
        setLabActive(true);
      }
    })();
  

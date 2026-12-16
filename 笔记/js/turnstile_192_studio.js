/* 本地棚拍环境。沿用项目内 Three.js r128，不依赖外部 HDR 或纹理。 */
(function () {
  "use strict";

  // 用面积不同的柔光箱产生窄边高光，机身转动时金属反射会一起变化。
  function createEnvironment(renderer) {
    const room = new THREE.Scene();
    room.background = new THREE.Color(0x424b59);
    const geometry = new THREE.PlaneGeometry(1, 1);
    function panel(x, y, z, width, height, intensity, tint) {
      const color = new THREE.Color(tint).multiplyScalar(intensity);
      const light = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({color:color}));
      light.position.set(x, y, z);
      light.scale.set(width, height, 1);
      light.lookAt(0, 0, 0);
      room.add(light);
    }
    panel(0, 5, 0, 10, 11, 1.6, 0xf6faff);
    panel(0, -4, 0, 14, 15, 0.76, 0xd6e0ea);
    panel(4, 1, 2, 2.5, 7, 2.8, 0xf8fafc);
    panel(4, 0, -1, 0.55, 6, 4.5, 0xfffcf5);
    panel(-5, 0, 2, 2, 9, 2.8, 0xe8f1ff);
    panel(-3, 2, -4, 2, 8, 3.8, 0xf3f7ff);
    panel(0, 0.4, 5, 3.8, 3, 0.19, 0x7485a0);
    panel(1, 0, -5, 2.4, 5.6, 1.3, 0xf5fbff);
    const generator = new THREE.PMREMGenerator(renderer);
    const environment = generator.fromScene(room, 0.03);
    generator.dispose();
    geometry.dispose();
    room.children.forEach(mesh => mesh.material.dispose());
    return environment.texture;
  }

  // 柔和的接触阴影按两只底座的实际尺寸生成，拉开后同步淡出。
  function makeFloor(scene) {
    const ground = new THREE.Group();
    scene.add(ground);
    const sheet = document.createElement("canvas");
    sheet.width = 1024;
    sheet.height = 1024;
    const ctx = sheet.getContext("2d");
    ctx.translate(512, 512);
    for (const x of [-0.364, 0.364]) {
      const baseX = (x - 0.082) * 320;
      for (const [radius, alpha, dx, dy] of [[49,0.23,-14,-18],[15,0.34,0,0],[4,0.60,0,0]]) {
        ctx.filter = "blur(" + radius + "px)";
        ctx.fillStyle = "rgba(22,39,56," + alpha + ")";
        ctx.fillRect(baseX+dx,-259+dy,52.5,518);
      }
    }
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.2,3.2),
      new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sheet),transparent:true,depthWrite:false}));
    shadow.rotation.x = -Math.PI/2;
    shadow.position.y = -0.009;
    shadow.renderOrder = -2;
    ground.add(shadow);
    const grid = new THREE.GridHelper(8, 40, 0x9daebe, 0xafbfcb);
    grid.material.transparent = true;
    grid.material.depthWrite = false;
    grid.material.opacity = 0.24;
    grid.position.y = -0.010;
    grid.renderOrder = -3;
    ground.add(grid);
    return function (explode, detail, hasBase) {
      ground.visible = !detail;
      ground.position.y = -0.32 * explode;
      shadow.visible = hasBase;
      shadow.material.opacity = Math.max(0, 1 - 2 * explode);
    };
  }

  function setup(scene, renderer) {
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.LinearToneMapping;
    renderer.toneMappingExposure = 0.82;
    scene.environment = createEnvironment(renderer);
    scene.add(new THREE.HemisphereLight(0xe8f0ff, 0xccd4df, 0.43));
    const key = new THREE.DirectionalLight(0xfffbf4, 1.04);
    key.position.set(2.4, 4.2, 3.5);
    // 阴影只在装配、开合或特写改变后重算。旋转镜头沿用上次深度图。
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.00015;
    key.shadow.normalBias = 0.0011;
    Object.assign(key.shadow.camera, {left:-1.75, right:1.75, top:2.3, bottom:-1.55, near:2, far:10});
    key.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xc9e4ff, 0.80);
    rim.position.set(-2, 2.7, -3);
    scene.add(rim);
    return makeFloor(scene);
  }

  // glTF 的 RGB 已是线性值，只在输出画面时做一次 sRGB 转换。
  function material(gltf) {
    const pbr = gltf.pbrMetallicRoughness || {};
    const rgba = pbr.baseColorFactor || [1,1,1,1];
    const name = gltf.name;
    const metal = pbr.metallicFactor ?? 1;
    const glass = ["Wing_Acrylic", "Side_Glass", "Scan_Glass"].includes(name);
    const transparent = gltf.alphaMode === "BLEND" || rgba[3] < 1;
    const mat = new THREE.MeshStandardMaterial({
      name: name,
      color: new THREE.Color().fromArray(rgba),
      metalness: metal,
      roughness: Math.max(0.09, pbr.roughnessFactor ?? 1),
      emissive: new THREE.Color().fromArray(gltf.emissiveFactor || [0,0,0]),
      emissiveIntensity: name === "IR_Lens" ? 0.18 : 0.70,
      transparent: transparent,
      opacity: rgba[3],
      depthWrite: !transparent,
      side: THREE.FrontSide,
      envMapIntensity: glass ? 1.18 : metal > 0.6 ? 0.85 : 0.38
    });
    if (name === "Black_Ceramic") mat.envMapIntensity = 0.20;
    if (name === "Scan_Glass") mat.opacity = 0.84;
    if (name === "Wing_Acrylic") mat.opacity = 0.48;
    // 给高反射率零件留出高光范围，避免端面、螺钉与刻线一起变成纯白。
    if (metal >= 0.6 && name !== "SUS304_Steel") {
      mat.onBeforeCompile = function (shader) {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <tonemapping_fragment>", "gl_FragColor.rgb = ReinhardToneMapping(gl_FragColor.rgb * 1.24);");
      };
    }
    if (name === "SUS304_Steel") {
      mat.roughness = 0.32;
      mat.color.setRGB(0.55, 0.61, 0.68);
      // 真实模型坐标下的细拉丝，远景随像素覆盖范围衰减，避免旋转时闪烁。
      mat.onBeforeCompile = function (shader) {
        shader.vertexShader = "varying vec3 gatePos;\n" + shader.vertexShader.replace(
          "#include <begin_vertex>", "#include <begin_vertex>\n gatePos = position;");
        shader.fragmentShader = "varying vec3 gatePos;\n" + shader.fragmentShader.replace(
          "#include <color_fragment>", `#include <color_fragment>
          float u = gatePos.y + 0.006 * (gatePos.x + gatePos.z);
          float lines = sin(u * 1527.) + 0.7 * sin(u * 4739.) + 0.6 * sin(u * 8631.);
          diffuseColor.rgb *= 1. + 0.026 * lines * (1. - smoothstep(0.0002, 0.0018, fwidth(u)));
          diffuseColor.rgb *= 0.78 + 0.22 * smoothstep(0.04, 0.58, gatePos.y);`);
      };
    }
    return mat;
  }

  // 板上走线与丝印为教学示意，随零件一起移动。标签在浏览器本地生成。
  function addPrint(part, position, size, facing, paint) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = Math.round(canvas.width * size[1] / size[0]);
    const ctx = canvas.getContext("2d");
    paint(ctx, canvas.width, canvas.height);
    const map = new THREE.CanvasTexture(canvas);
    map.encoding = THREE.sRGBEncoding;
    map.anisotropy = 4;
    const ink = new THREE.MeshStandardMaterial({map:map, transparent:true, depthWrite:false,
      roughness:0.67, metalness:0, envMapIntensity:0.34, polygonOffset:true, polygonOffsetFactor:-1});
    const print = new THREE.Mesh(new THREE.PlaneGeometry(...size), ink);
    print.position.fromArray(position);
    print.rotation.y = facing * Math.PI / 2;
    print.renderOrder = 1;
    part.add(print);
  }

  function drawBoard(ctx, w, h, isTD) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = isTD ? "#485153" : "#389470";
    for (let row = 0; row < 6; row++) {
      for (let i = 0; i < 8; i++) {
        const x = 48 + row * 151 + i * 7;
        const y = h - 49 - (row%3)*36 - i * 7;
        ctx.beginPath();
        ctx.moveTo(x, 101);
        ctx.lineTo(x, 160 + i*6);
        ctx.lineTo(x+48, 208 + i*6);
        ctx.lineTo(x+48, y-80);
        ctx.lineTo(x+112, y-16);
        ctx.lineTo(x+112, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x+112, y, 3, 0, Math.PI*2);
        ctx.stroke();
      }
    }
    ctx.fillStyle = "#e9ecdc";
    ctx.font = "bold 23px monospace";
    ctx.fillText(isTD ? "TD   /   MOTOR CONTROL" : "LINUX   /   MAIN BOARD", 116, h-23);
    ctx.font = "15px monospace";
    ctx.strokeStyle = "#c1cec5";
    for (let i = 0; i < 14; i++) {
      const x = 72+i*64;
      ctx.fillText("J"+(i+1), x, isTD ? 142 : 124);
      ctx.strokeRect(x, isTD ? 105 : 71, 38, 22);
    }
    for (let i = 0; i < 5; i++) {
      const x = 230 + 130*i;
      ctx.strokeRect(x, h*0.40, 108, h*0.28);
      ctx.fillText("U"+(i+1), x, h*0.71);
    }
  }

  function addMarkings(part, id) {
    if (id === 1) addPrint(part, [-0.3619,0.54,0.30], [0.182,0.130], 1, (c,w,h)=>drawBoard(c,w,h,false));
    if (id === 5) addPrint(part, [0.3619,0.54,0.22], [0.166,0.114], -1, (c,w,h)=>drawBoard(c,w,h,true));
    if (id === 148 || id === 149) {
      const side = id === 149 ? 1 : -1;
      addPrint(part, [side*0.4336,0.754,0.414], [id === 149 ? 0.145 : 0.106,0.05], side, (c,w,h) => {
        c.fillStyle = side === 1 ? "#ffffff" : "#1f2d37";
        c.font = "bold 140px Arial";
        c.fillText("PG500", 48, h*0.53);
        c.font = "bold 58px monospace";
        c.fillText("128   /   SINGLE", 56, h*0.82);
        for (let i = 0; i < 21; i++) c.fillRect(670+i*14, h*0.21, 4+3*(i%3), h*0.58);
      });
    }
    const chips = {
      2:[-0.3564, 0.556, 0.300, 0.034, "SoC"],
      3:[-0.3569, 0.556, 0.248, 0.023, "DDR"],
      4:[-0.3569, 0.556, 0.350, 0.021, "eMMC"],
      6:[0.3569, 0.530, 0.236, 0.022, "MCU"]
    };
    if (chips[id]) {
      const [x,y,z,width,label] = chips[id];
      addPrint(part, [x,y,z], [width,width*0.58], id === 6 ? -1 : 1, (c,w,h) => {
        c.fillStyle = "#bec5bd";
        c.font = "bold 215px monospace";
        c.fillText(label, 105, 265);
        c.font = "82px monospace";
        c.fillText("GATE  /  " + String(id).padStart(2, "0"), 110, 406);
        c.fillRect(110,455,670,14);
      });
    }
  }

  window.TurnstileStudio = {setup, material, addMarkings};
})();

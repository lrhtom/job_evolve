/* 单门闸机 192 项 Blender 3D 模型交互引擎（零后端 / 零 CDN / 零 CORS · 兼容 file://） */
(function () {
  "use strict";

  var DATA = window.TURNSTILE_192_DATA;
  var CAT_MAP = {};
  DATA.cats.forEach(function (c) { CAT_MAP[c.id] = c; });
  var PART_MAP = {};
  DATA.parts.forEach(function (p) { PART_MAP[p.id] = p; });

  // 右侧门附属装饰节点 -> 映射到对应清单编号
  var ALIAS_MAP = { 901: 26, 902: 30 };

  var state = {
    selectedId: null,
    activeCat: 0,           // 0 = 全部
    searchQuery: "",
    configMode: "all",      // "all" 192项全配 | "std" 标配单门 PG500-128
    shellMode: "solid",
    focusId: null,         // 零件特写独立于整机的显隐配置
    explode: 0,             // 0..1
    doorOpen: false,
    doorAngleTarget: 0,     // 0..Math.PI/2
    doorAngleCur: 0,
    hiddenCats: new Set(),
    hiddenParts: new Set(),
    partMode: "tree",       // "tree" | "list" | "photo"
    activeTab: "parts"
  };

  // Three.js 核心对象
  var canvas = document.getElementById("canvas3d");
  var viewport = document.getElementById("viewport");
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, Math.max(1.25, window.devicePixelRatio || 1)));

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(32, 1, 0.001, 60);
  var updateGround = TurnstileStudio.setup(scene, renderer);
  var dirty = true;
  var userCamera = false;

  var modelRoot = new THREE.Group();
  scene.add(modelRoot);

  // 轨道相机初值。载入后按当前可见几何自动取景。
  var camCtrl = {
    target: new THREE.Vector3(0, 0.62, 0),
    theta: 0.345,
    phi: 1.14,
    radius: 3.35,
    goalTarget: new THREE.Vector3(0, 0.62, 0),
    goalTheta: 0.345,
    goalPhi: 1.14,
    goalRadius: 3.35,
    dragging: false,
    panMode: false,
    moved: false,
    lastX: 0,
    lastY: 0
  };

  function applyCamera() {
    camCtrl.phi = Math.max(0.001, Math.min(Math.PI * 0.95, camCtrl.phi));
    camCtrl.radius = Math.max(0.016, Math.min(12, camCtrl.radius));
    var sinP = Math.sin(camCtrl.phi);
    camera.position.set(
      camCtrl.target.x + camCtrl.radius * sinP * Math.sin(camCtrl.theta),
      camCtrl.target.y + camCtrl.radius * Math.cos(camCtrl.phi),
      camCtrl.target.z + camCtrl.radius * sinP * Math.cos(camCtrl.theta)
    );
    camera.near = Math.max(0.0001, camCtrl.radius * 0.002);
    camera.updateProjectionMatrix();
    camera.lookAt(camCtrl.target);
    camera.updateMatrixWorld();
  }

  // 注册零件网格与初始态
  var partMeshes = [];          // [{ mesh, partId, basePos, matOrig }]
  var meshesByPart = {};        // partId -> [entry]
  var leftWingGrp = null;
  var rightWingGrp = null;
  var leftWingInitY = 0;
  var rightWingInitY = 0;

  // ------------------------------------------------------------------
  // 精简零依赖 GLB v2 解析器（直接解析 Blender 导出未压缩 .glb）
  // ------------------------------------------------------------------
  function base64ToArrayBuffer(b64) {
    var bin = window.atob(b64);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  function readGlbRoots(arrayBuffer) {
    var dv = new DataView(arrayBuffer);
    var magic = dv.getUint32(0, true);
    var version = dv.getUint32(4, true);
    if (magic !== 0x46546C67 || version !== 2) {
      throw new Error("无效的 GLB v2 文件头");
    }

    var offset = 12;
    var total = dv.getUint32(8, true);
    var gltf = null;
    var binStart = 0;
    var binLen = 0;
    while (offset < total) {
      var chunkLen = dv.getUint32(offset, true);
      var chunkType = dv.getUint32(offset + 4, true);
      var dataStart = offset + 8;
      if (chunkType === 0x4E4F534A) { // JSON
        var jsonBytes = new Uint8Array(arrayBuffer, dataStart, chunkLen);
        var jsonStr = new TextDecoder("utf-8").decode(jsonBytes);
        gltf = JSON.parse(jsonStr);
      } else if (chunkType === 0x004E4942) { // BIN
        binStart = dataStart;
        binLen = chunkLen;
      }
      offset = dataStart + chunkLen;
    }
    if (!gltf) throw new Error("GLB 缺少 JSON Chunk");
    var binBuf = arrayBuffer.slice(binStart, binStart + binLen);

    var compCount = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
    function readAccessor(accIdx) {
      var acc = gltf.accessors[accIdx];
      var bv = gltf.bufferViews[acc.bufferView];
      var byteOff = (bv.byteOffset || 0) + (acc.byteOffset || 0);
      var itemSize = compCount[acc.type];
      var count = acc.count * itemSize;
      var TArr = Float32Array;
      var bpe = 4;
      if (acc.componentType === 5123) { TArr = Uint16Array; bpe = 2; }
      else if (acc.componentType === 5125) { TArr = Uint32Array; bpe = 4; }
      else if (acc.componentType === 5121) { TArr = Uint8Array; bpe = 1; }
      var byteLen = count * bpe;
      // 保证字节对齐
      var sliceBuf = binBuf.slice(byteOff, byteOff + byteLen);
      return { array: new TArr(sliceBuf), itemSize: itemSize };
    }

    // 每个图元保留独立材质。r128 的材质 clone 不复制自定义拉丝着色器。
    function materialFor(prim) {
      if (prim.material === undefined) return new THREE.MeshStandardMaterial({color:0x94a3b8});
      return TurnstileStudio.material(gltf.materials[prim.material]);
    }

    function buildGeometry(prim) {
      var geo = new THREE.BufferGeometry();
      if (prim.attributes.POSITION !== undefined) {
        var pos = readAccessor(prim.attributes.POSITION);
        geo.setAttribute("position", new THREE.BufferAttribute(pos.array, pos.itemSize));
      }
      if (prim.attributes.NORMAL !== undefined) {
        var nor = readAccessor(prim.attributes.NORMAL);
        geo.setAttribute("normal", new THREE.BufferAttribute(nor.array, nor.itemSize));
      } else {
        geo.computeVertexNormals();
      }
      if (prim.indices !== undefined) {
        var ind = readAccessor(prim.indices);
        geo.setIndex(new THREE.BufferAttribute(ind.array, 1));
      }
      return geo;
    }

    var nodeObjs = (gltf.nodes || []).map(function (nd) {
      var obj;
      if (nd.mesh !== undefined) {
        var gMesh = gltf.meshes[nd.mesh];
        if (gMesh.primitives.length === 1) {
          var prim = gMesh.primitives[0];
          var mat = materialFor(prim);
          obj = new THREE.Mesh(buildGeometry(prim), mat);
        } else {
          obj = new THREE.Group();
          gMesh.primitives.forEach(function (prim) {
            var mat = materialFor(prim);
            obj.add(new THREE.Mesh(buildGeometry(prim), mat));
          });
        }
      } else {
        obj = new THREE.Group();
      }
      obj.name = nd.name || "";
      if (nd.matrix) {
        var m4 = new THREE.Matrix4().fromArray(nd.matrix);
        m4.decompose(obj.position, obj.quaternion, obj.scale);
      } else {
        if (nd.translation) obj.position.set(nd.translation[0], nd.translation[1], nd.translation[2]);
        if (nd.rotation) obj.quaternion.set(nd.rotation[0], nd.rotation[1], nd.rotation[2], nd.rotation[3]);
        if (nd.scale) obj.scale.set(nd.scale[0], nd.scale[1], nd.scale[2]);
      }
      return obj;
    });

    (gltf.nodes || []).forEach(function (nd, idx) {
      if (nd.children) {
        nd.children.forEach(function (ci) { nodeObjs[idx].add(nodeObjs[ci]); });
      }
    });

    var sceneIdx = gltf.scene !== undefined ? gltf.scene : 0;
    var rootNodes = gltf.scenes[sceneIdx].nodes || [];
    return rootNodes.map(function (ni) { return nodeObjs[ni]; });
  }

  // 两个视图使用同一个离线 GLB 解析器，各自管理模型实例和镜头。
  window.readTurnstileMeshes = function (encoded) {
    return readGlbRoots(base64ToArrayBuffer(encoded));
  };

  function parseGlbAndBuild(arrayBuffer) {
    var roots = readGlbRoots(arrayBuffer);
    roots.forEach(function (root) { modelRoot.add(root); });
    var nodeCount = 0;

    // 建立交互索引（兼容单材质 Mesh 与多材质 Group，避免 #5/#1/#95/#113 失绑！）
    function registerPartSubtree(rootObj, partId) {
      rootObj.userData.partId = partId;
      var meshes = [];
      TurnstileStudio.addMarkings(rootObj, partId);
      rootObj.traverse(function (mesh) {
        if (!mesh.isMesh) return;
        mesh.userData.partId = partId;
        mesh.receiveShadow = !mesh.material.transparent;
        mesh.castShadow = !mesh.material.transparent;
        meshes.push(mesh);
      });
      var matSnaps = meshes.map(function (mm) {
        mm.geometry.computeBoundingBox();
        // 先画门翼，再画外壳玻璃，避免透视时玻璃盖掉状态灯。
        if (mm.material.name === "Wing_Acrylic") mm.renderOrder = 1;
        if (mm.material.name === "Frost") mm.renderOrder = 2;
        return {
          mesh: mm,
          origOpacity: mm.material.opacity,
          origTransparent: mm.material.transparent,
          origDepthWrite: mm.material.depthWrite,
          origEmissive: mm.material.emissive ? mm.material.emissive.clone() : new THREE.Color(0x000000),
          origEmInt: mm.material.emissiveIntensity || 0
        };
      });
      var entry = {
        obj: rootObj,
        meshes: meshes,
        matSnaps: matSnaps,
        partId: partId,
        basePos: rootObj.position.clone()
      };
      partMeshes.push(entry);
      if (!meshesByPart[partId]) meshesByPart[partId] = [];
      meshesByPart[partId].push(entry);
    }

    modelRoot.traverse(function (o) {
      if (o !== modelRoot) nodeCount++;
      if (o.name === "LeftWingGroup") { leftWingGrp = o; leftWingInitY = o.rotation.y; }
      if (o.name === "RightWingGroup") { rightWingGrp = o; rightWingInitY = o.rotation.y; }

      var m = /^P(\d{3})_/.exec(o.name);
      if (m) {
        var rawId = parseInt(m[1], 10);
        var partId = ALIAS_MAP[rawId] || rawId;
        if (!PART_MAP[partId]) return;
        registerPartSubtree(o, partId);
      }
    });

    return {
      nodes: nodeCount,
      mappedParts: Object.keys(meshesByPart).length
    };
  }

  // ------------------------------------------------------------------
  // 视觉状态刷新：外壳模式 / 标配与全配 / 分类显隐 / 爆炸 / 选中高亮
  // ------------------------------------------------------------------
  function isPartVisible(p) {
    return !(state.configMode === "std" && p.opt)
      && !state.hiddenCats.has(p.cat)
      && !state.hiddenParts.has(p.id)
      && !(p.shell && state.shellMode === "hide");
  }

  var focusBar = document.getElementById("partFocus");
  var focusTitle = document.getElementById("focusTitle");
  // 主板特写保留焊接件，单独点选芯片时仍可近看。
  var assemblies = {
    1: [1, 2, 3, 4, 9, 10, 11, 80, 81, 176, 181, 182, 183],
    5: [5, 6, 7, 8, 177],
    7: [7, 177],
    13: [13, 26, 30, 66],
    14: [14, 26, 30],
    47: [47, 49],
    55: [55, 56, 57],
    73: [73, 75]
  };

  function showInFocus(entry) {
    var id = state.focusId;
    if (id === 13 || id === 14) {
      if (entry.obj.parent !== (id === 13 ? leftWingGrp : rightWingGrp)) return false;
    }
    // 成对的机芯用一侧展示细节，避免两个很小的部件相距半个屏幕。
    if (((id >= 17 && id <= 29) || id === 170) && entry.obj.name.endsWith("__Right")) return false;
    if ((id === 26 || id === 30) && entry.obj.parent === rightWingGrp) return false;
    return assemblies[id] ? assemblies[id].includes(entry.partId) : id === entry.partId;
  }

  function placePart(entry, amount) {
    var p = PART_MAP[entry.partId];
    var offset = new THREE.Vector3().fromArray(p.exp);
    var name = entry.obj.name;
    // 沿机柜左右/前后分别展开，门翼夹具与保护条始终跟随对应门翼。
    if ([132, 133, 134].includes(p.id)) offset.x = name.endsWith("__Left") ? -0.82 : 0.82;
    if (p.id === 63 || p.id === 141) {
      offset.set(0, 0, (name.endsWith("__Entrance") ? 1 : -1) * (p.id === 63 ? 0.54 : 0.60));
    }
    if (entry.obj.parent === leftWingGrp || entry.obj.parent === rightWingGrp) {
      offset.set(entry.obj.parent === leftWingGrp ? -0.18 : 0.18, 0.12, 0);
    }
    entry.obj.position.copy(entry.basePos).addScaledVector(offset, amount);
  }

  function applyVisualState() {
    dirty = true;
    var detail = state.focusId !== null;
    var visibleIds = new Set();
    focusBar.hidden = !detail;
    if (detail) focusTitle.textContent = "#" + String(state.focusId).padStart(3, "0") + "  " + PART_MAP[state.focusId].name;
    partMeshes.forEach(function (en) {
      var p = PART_MAP[en.partId];
      en.obj.visible = detail ? showInFocus(en) : isPartVisible(p);
      if (!en.obj.visible) return;
      visibleIds.add(p.id);
      placePart(en, detail ? 0 : state.explode);
      var selected = !detail && state.selectedId === p.id;
      var ghost = !detail && !selected && p.shell && state.shellMode === "xray";
      en.matSnaps.forEach(function (sn) {
        var mat = sn.mesh.material;
        sn.mesh.castShadow = !ghost && !sn.origTransparent;
        mat.transparent = ghost || sn.origTransparent;
        mat.opacity = ghost ? 0.095 : sn.origOpacity;
        mat.depthWrite = !ghost && sn.origDepthWrite;
        mat.emissive.copy(sn.origEmissive);
        mat.emissiveIntensity = sn.origEmInt;
        if (selected) {
          mat.emissive.setHex(0x00af84);
          mat.emissiveIntensity = 0.40;
        }
      });
    });
    renderer.shadowMap.needsUpdate = true;
    updateGround(state.explode, detail, visibleIds.has(142));
    document.getElementById("hudVisibleCount").textContent = visibleIds.size + " / 192";
  }

  // 根据每个图元的投影范围计算相机距离，为上下工具条预留像素空间。
  // 包含透视缩短，避免近处底脚或拆远的盖板出画。
  function fitView(instant) {
    modelRoot.updateMatrixWorld(true);
    var axis = new THREE.Vector3().setFromSphericalCoords(1, camCtrl.goalPhi, camCtrl.goalTheta);
    var right = new THREE.Vector3(axis.z, 0, -axis.x).normalize();
    var up = new THREE.Vector3().crossVectors(axis, right);
    var h = viewport.clientHeight;
    if (!h) return;
    var topBar = state.focusId ? focusBar : viewport.querySelector(".hud-top-left");
    var bottomBar = viewport.querySelector(".hud-bottom");
    var margin = Math.max(22, topBar.offsetHeight + 18, bottomBar.offsetHeight + 16);
    var fov = Math.tan(camera.fov * Math.PI / 360);
    var sx = fov * camera.aspect * 0.88;
    var sy = fov * Math.max(0.36, 1 - 2 * margin / h) * 0.94;
    var loX = Infinity, loY = Infinity, loZ = Infinity;
    var hiX = -Infinity, hiY = -Infinity, hiZ = -Infinity;
    var point = new THREE.Vector3();
    partMeshes.forEach(function (entry) {
      if (!entry.obj.visible) return;
      entry.meshes.forEach(function (mesh) {
        var box = mesh.geometry.boundingBox;
        for (var i = 0; i < 8; i++) {
          point.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y,
                    i & 4 ? box.max.z : box.min.z).applyMatrix4(mesh.matrixWorld);
          var x = point.dot(right), y = point.dot(up), z = point.dot(axis);
          loX = Math.min(loX, x - z*sx);
          hiX = Math.max(hiX, x + z*sx);
          loY = Math.min(loY, y - z*sy);
          hiY = Math.max(hiY, y + z*sy);
          loZ = Math.min(loZ, z);
          hiZ = Math.max(hiZ, z);
        }
      });
    });
    if (!isFinite(loZ)) return;
    var zCenter = (loZ + hiZ) / 2;
    camCtrl.goalTarget.copy(axis).multiplyScalar(zCenter)
      .addScaledVector(right, (loX + hiX) / 2)
      .addScaledVector(up, (loY + hiY) / 2);
    camCtrl.goalRadius = Math.max(0.016, Math.max((hiX-loX)/(2*sx), (hiY-loY)/(2*sy)) - zCenter);
    userCamera = false;
    dirty = true;
    if (instant) {
      camCtrl.theta = camCtrl.goalTheta;
      camCtrl.phi = camCtrl.goalPhi;
      camCtrl.radius = camCtrl.goalRadius;
      camCtrl.target.copy(camCtrl.goalTarget);
      applyCamera();
    }
  }

  function focusPart(id) {
    if (!meshesByPart[id]) return;
    state.focusId = id;
    hoverTag.style.display = "none";
    applyVisualState();
    var side = PART_MAP[id].loc.includes("右") ? -1 : 1;
    if ([122,148,149,123].includes(id)) side *= -1;
    camCtrl.goalTheta = side * 1.30;
    camCtrl.goalPhi = 1.28;
    if ([13,14,26,30,47,48,49,55,56,57,59,61,63,73,75,128,141].includes(id)) {
      camCtrl.goalTheta = 0.29;
      camCtrl.goalPhi = id >= 47 && id <= 49 ? 0.58 : 1.37;
    }
    if (id === 170) {
      camCtrl.goalTheta = 1.02;
      camCtrl.goalPhi = 0.92;
    }
    if ([60,93,95,109,168].includes(id)) {
      camCtrl.goalTheta = side * 1.42;
      camCtrl.goalPhi = 1.44;
    }
    if (id === 17) camCtrl.goalTheta = 2.58;
    if ([18,19,20,21,22,24,47,69,178].includes(id)) {
      camCtrl.goalPhi = id === 47 || id === 69 ? 0.63 : 0.89;
      camCtrl.goalTheta = id === 178 ? -1.24 : 0.66;
    }
    if (id === 62 || id === 129) camCtrl.goalTheta = Math.PI - 0.22;
    if ([50,51,52,53,54,58,64,113,126,136,145].includes(id)) camCtrl.goalPhi = 0.45;
    if (id === 13 || id === 14) {
      state.doorAngleCur = state.doorAngleTarget;
      moveWings();
      camCtrl.goalTheta += (id === 13 ? -1 : 1) * state.doorAngleCur;
    }
    fitView(false);
  }

  function leaveFocus() {
    if (!state.focusId) return;
    state.focusId = null;
    applyVisualState();
    setPreset("iso", false);
  }
  document.getElementById("backToAssembly").addEventListener("click", leaveFocus);
  window.addEventListener("keydown", function (event) {
    if (event.key === "Escape") leaveFocus();
  });

  function selectPart(partId, shouldFocus, switchTab) {
    state.selectedId = partId;
    var p = PART_MAP[partId];
    if (p && (shouldFocus || state.focusId)) focusPart(partId);
    else applyVisualState();
    renderDetailTab();
    document.querySelectorAll(".part-row, .ft-leaf, .ft-summary").forEach(function (el) {
      el.classList.toggle("selected", parseInt(el.dataset.id, 10) === partId);
    });
    if (p && switchTab) setActiveTab("detail");
    var row = document.querySelector((state.partMode === "tree" ? '#partTree [data-id="' : '#partList [data-id="') + partId + '"]');
    if (row && state.activeTab === "parts") row.scrollIntoView({ block: "nearest" });
  }

  // ------------------------------------------------------------------
  // 右侧面板渲染
  // ------------------------------------------------------------------
  function setActiveTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll(".ptab").forEach(function (b) {
      b.classList.toggle("active", b.dataset.tab === tab);
    });
    document.querySelectorAll(".tab-pane").forEach(function (p) {
      p.classList.toggle("active", p.id === "pane-" + tab);
    });
  }

  function renderCatPills() {
    var box = document.getElementById("catPills");
    var html = '<button type="button" class="pill-btn ' + (state.activeCat === 0 ? "active" : "") + '" data-cat="0">全部 (192)</button>';
    DATA.cats.forEach(function (c) {
      var hidden = state.hiddenCats.has(c.id);
      var cnt = DATA.parts.filter(function (p) { return p.cat === c.id; }).length;
      html += '<button type="button" class="pill-btn ' + (state.activeCat === c.id ? "active" : "") + '" data-cat="' + c.id + '" title="点击筛选该系统，双击切换 3D 显隐">'
        + '<span class="pill-dot" style="background:' + (hidden ? "#cbd5e1" : c.color) + '"></span>'
        + c.name + " (" + cnt + ")</button>";
    });
    box.innerHTML = html;
    box.querySelectorAll(".pill-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.activeCat = parseInt(btn.dataset.cat, 10);
        renderCatPills();
        renderPartsList();
      });
      btn.addEventListener("dblclick", function () {
        var cid = parseInt(btn.dataset.cat, 10);
        if (cid === 0) { state.hiddenCats.clear(); }
        else if (state.hiddenCats.has(cid)) state.hiddenCats.delete(cid);
        else state.hiddenCats.add(cid);
        applyVisualState();
        renderCatPills();
        renderPartsList();
      });
    });
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function collectSubIds(node, out) {
    if (typeof node === "number") { out.push(node); return; }
    if (node.pid) out.push(node.pid);
    if (node.children) node.children.forEach(function (ch) { collectSubIds(ch, out); });
  }

  function nodeMatchesFilter(node, q, catId) {
    if (typeof node === "number") {
      var p = PART_MAP[node];
      if (catId !== 0 && p.cat !== catId) return false;
      if (!q) return true;
      return (p.id + " " + p.name + " " + p.desc + " " + p.loc + " " + CAT_MAP[p.cat].full).toLowerCase().indexOf(q) !== -1;
    }
    var selfMatch = false;
    if (node.pid) {
      selfMatch = nodeMatchesFilter(node.pid, q, catId);
    } else if (q && node.label && node.label.toLowerCase().indexOf(q) !== -1 && catId === 0) {
      selfMatch = true;
    }
    var childMatch = node.children ? node.children.some(function (ch) { return nodeMatchesFilter(ch, q, catId); }) : false;
    return selfMatch || childMatch;
  }

  function renderTreeNode(node, q, catId, forceOpen) {
    if (!nodeMatchesFilter(node, q, catId)) return "";
    if (typeof node === "number") {
      var p = PART_MAP[node];
      var vis = isPartVisible(p);
      var off = state.hiddenParts.has(p.id);
      var cls = "ft-leaf" + (state.selectedId === p.id ? " selected" : "") + (vis ? "" : " is-hidden");
      return '<div class="' + cls + '" data-id="' + p.id + '" title="' + esc(p.desc) + '">'
        + '<span class="ft-left"><span class="pr-no">#' + String(p.id).padStart(3, "0") + '</span><span class="ft-label">' + esc(p.name) + '</span></span>'
        + '<button type="button" class="ft-eye' + (off ? " off" : "") + '" data-eye-id="' + p.id + '">' + (off ? "隐" : "显") + '</button>'
        + '</div>';
    }
    var ids = [];
    collectSubIds(node, ids);
    var visCnt = ids.filter(function (id) { return isPartVisible(PART_MAP[id]); }).length;
    var allHidden = ids.every(function (id) { return state.hiddenParts.has(id); });
    var isSel = node.pid && state.selectedId === node.pid;
    var isOpen = forceOpen || !!q || catId !== 0 || (node.label && (node.label.indexOf("LinuxController") === 0 || node.label.indexOf("TDController") === 0 || node.label.indexOf("DoorSystem") === 0));
    var titleHtml = node.pid
      ? ('<span class="pr-no">#' + String(node.pid).padStart(3, "0") + '</span><span class="ft-label">' + esc(PART_MAP[node.pid].name) + '</span>')
      : ('<span class="ft-label">' + esc(node.label) + '</span>');
    var sumCls = "ft-summary" + (isSel ? " selected" : "") + (visCnt === 0 ? " is-hidden" : "");
    var kidsHtml = (node.children || []).map(function (ch) { return renderTreeNode(ch, q, catId, forceOpen); }).join("");
    return '<details class="ft-branch"' + (isOpen ? " open" : "") + '>'
      + '<summary class="' + sumCls + '"' + (node.pid ? ' data-id="' + node.pid + '"' : "") + '>'
      + '<span class="ft-left"><span class="ft-arrow">&gt;</span>' + titleHtml + '</span>'
      + '<span class="ft-cnt">' + visCnt + '/' + ids.length + '</span>'
      + '<button type="button" class="ft-eye' + (allHidden ? " off" : "") + '" data-eye-ids="' + ids.join(",") + '">' + (allHidden ? "隐" : "显") + '</button>'
      + '</summary>'
      + '<div class="ft-children">' + kidsHtml + '</div>'
      + '</details>';
  }

  function renderPartsTree(forceOpen) {
    var treeBox = document.getElementById("partTree");
    var q = state.searchQuery.trim().toLowerCase();
    var matched = DATA.parts.filter(function (p) {
      if (state.activeCat !== 0 && p.cat !== state.activeCat) return false;
      if (!q) return true;
      return (p.id + " " + p.name + " " + p.desc + " " + p.loc + " " + CAT_MAP[p.cat].full).toLowerCase().indexOf(q) !== -1;
    }).length;
    document.getElementById("partCountHint").textContent = "文件树父子层级 · 命中 " + matched + " / 192 项（点名称定位 3D，点 显/隐 控制整组）";
    treeBox.innerHTML = DATA.treeSpec.map(function (n) { return renderTreeNode(n, q, state.activeCat, forceOpen); }).join("");
    treeBox.querySelectorAll(".ft-leaf").forEach(function (el) {
      el.addEventListener("click", function (e) {
        if (e.target.closest("[data-eye-id]")) return;
        selectPart(parseInt(el.dataset.id, 10), true, false);
      });
    });
    treeBox.querySelectorAll(".ft-summary[data-id]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        if (e.target.closest("[data-eye-ids]") || e.target.closest(".ft-arrow")) return;
        selectPart(parseInt(el.dataset.id, 10), true, false);
      });
    });
    treeBox.querySelectorAll("[data-eye-id]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation(); e.preventDefault();
        leaveFocus();
        var id = parseInt(btn.dataset.eyeId, 10);
        if (state.hiddenParts.has(id)) state.hiddenParts.delete(id);
        else state.hiddenParts.add(id);
        applyVisualState(); renderPartsList();
      });
    });
    treeBox.querySelectorAll("[data-eye-ids]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation(); e.preventDefault();
        leaveFocus();
        var ids = btn.dataset.eyeIds.split(",").map(function (s) { return parseInt(s, 10); });
        var allHidden = ids.every(function (id) { return state.hiddenParts.has(id); });
        ids.forEach(function (id) { if (allHidden) state.hiddenParts.delete(id); else state.hiddenParts.add(id); });
        applyVisualState(); renderPartsList();
      });
    });
  }

  function renderPartsList(forceOpen) {
    var treeBox = document.getElementById("partTree");
    var listBox = document.getElementById("partList");
    var toolBtns = document.getElementById("treeToolBtns");
    if (treeBox) treeBox.style.display = (state.partMode === "tree") ? "" : "none";
    if (listBox) listBox.style.display = (state.partMode === "tree") ? "none" : "";
    if (toolBtns) toolBtns.style.display = (state.partMode === "tree") ? "flex" : "none";
    if (state.partMode === "tree") { renderPartsTree(!!forceOpen); return; }

    var q = state.searchQuery.trim().toLowerCase();
    var photoMode = state.partMode === "photo";
    var filtered = DATA.parts.filter(function (p) {
      if (photoMode && !window.TurnstilePhotos.hasPart(p.id)) return false;
      if (state.activeCat !== 0 && p.cat !== state.activeCat) return false;
      if (q) {
        var hay = (p.id + " " + p.name + " " + p.desc + " " + p.loc + " " + CAT_MAP[p.cat].full).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    document.getElementById("partCountHint").textContent = photoMode
      ? "实拍外形参考 · " + filtered.length + " 项 · 点击看特写，选中详情可对照原图"
      : "扁平列表 · 命中 " + filtered.length + " / 192 项（单击定位，双击分类胶囊切换 3D 显隐）";
    listBox.innerHTML = filtered.map(function (p) {
      var vis = isPartVisible(p);
      var badge = p.opt ? '<span class="pr-badge b-opt">选配</span>' : (p.shell ? '<span class="pr-badge b-shell">外壳</span>' : '<span class="pr-badge b-std">标配</span>');
      return '<div class="part-row ' + (state.selectedId === p.id ? "selected" : "") + (vis ? "" : " is-hidden") + '" data-id="' + p.id + '">'
        + '<div class="pr-left"><div class="pr-top"><span class="pr-no">#' + String(p.id).padStart(3, "0") + '</span><span class="pr-name">' + esc(p.name) + '</span></div>'
        + '<div class="pr-desc">' + esc(photoMode ? DATA.modelSources[p.id] : p.desc + ' · ' + p.loc) + '</div></div>'
        + badge + '</div>';
    }).join("");
    listBox.querySelectorAll(".part-row").forEach(function (el) {
      el.addEventListener("click", function () {
        selectPart(parseInt(el.dataset.id, 10), true, false);
      });
    });
  }

  function renderDetailTab() {
    var box = document.getElementById("pane-detail");
    if (!state.selectedId) {
      box.innerHTML = '<div class="card"><h3>尚未选中器件</h3><p>直接点击左侧 3D 模型中的任意零件（或从「192 器件」列表点选），即可在此查看编号、所属系统、作用说明、安装位置，并一键聚焦或隔离该系统。</p></div>'
        + '<div class="card"><h3>现阶段最值得先记住的 10 个核心部分</h3><ol class="core10-list">'
        + DATA.core10.map(function (c) { return '<li data-jump="' + c[0] + '">#' + String(c[0]).padStart(3, "0") + " · " + esc(c[1]) + '</li>'; }).join("")
        + '</ol></div>'
        + '<div class="callout warn"><strong>建模边界声明：</strong>本 3D 模型由本地 <code>Blender 5.2 LTS</code> 基于 PG500-128 公开尺寸（L1600×W128×H980 mm、通道 600 mm）与清单生成，用于结构认知与交互拆解；具体齿轮齿数、PCB 走线与最终紧固件数量仍以厂家 BOM / CAD 爆炸图 / 电气图为准。</div>';
      box.querySelectorAll("[data-jump]").forEach(function (li) {
        li.addEventListener("click", function () { selectPart(parseInt(li.dataset.jump, 10), true, true); });
      });
      return;
    }
    var p = PART_MAP[state.selectedId];
    var cat = CAT_MAP[p.cat];
    var isHiddenCat = state.hiddenCats.has(p.cat);
    box.innerHTML = '<div class="card"><h3><span>#' + String(p.id).padStart(3, "0") + " · " + esc(p.name) + '</span>'
      + '<span class="pr-badge ' + (p.opt ? "b-opt" : (p.shell ? "b-shell" : "b-std")) + '">' + (p.opt ? "选配" : (p.shell ? "外壳件" : "标配")) + '</span></h3>'
      + '<table class="kv-table"><tbody>'
      + '<tr><th style="width:86px">所属系统</th><td><span class="pill-dot" style="background:' + cat.color + '"></span>' + esc(cat.full) + '</td></tr>'
      + '<tr><th>核心作用</th><td>' + esc(p.desc) + '</td></tr>'
      + '<tr><th>模型位置</th><td>' + esc(p.loc) + '</td></tr>'
      + '<tr><th>模型来源</th><td>' + esc((DATA.modelSources && DATA.modelSources[p.id]) || "Blender 5.2 参数化程序化建模") + '</td></tr>'
      + '<tr><th>节点命名</th><td><code>P' + String(p.id).padStart(3, "0") + '_*</code></td></tr>'
      + '</tbody></table>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">'
      + '<button type="button" class="btn primary" id="btnFocusPart">镜头聚焦</button>'
      + '<button type="button" class="btn" id="btnToggleCat">' + (isHiddenCat ? "显示所属系统" : "隐藏所属系统") + '</button>'
      + '<button type="button" class="btn" id="btnOnlyCat">仅看该系统</button>'
      + '<button type="button" class="btn" id="btnShowAllCats">↺ 恢复全部</button>'
      + '</div></div>'
      + '<div class="callout">' + esc(cat.note) + '</div>'
      + '<div class="card"><h3>10 个核心必记（点击直达）</h3><ol class="core10-list">'
      + DATA.core10.map(function (c) { return '<li data-jump="' + c[0] + '">#' + String(c[0]).padStart(3, "0") + " · " + esc(c[1]) + '</li>'; }).join("")
      + '</ol></div>';
    window.TurnstilePhotos.addReference(box, p.id);
    document.getElementById("btnFocusPart").addEventListener("click", function () { focusPart(p.id); });
    document.getElementById("btnToggleCat").addEventListener("click", function () {
      leaveFocus();
      if (state.hiddenCats.has(p.cat)) state.hiddenCats.delete(p.cat);
      else state.hiddenCats.add(p.cat);
      applyVisualState(); renderCatPills(); renderPartsList(); renderDetailTab();
    });
    document.getElementById("btnOnlyCat").addEventListener("click", function () {
      leaveFocus();
      state.hiddenCats.clear();
      DATA.cats.forEach(function (c) { if (c.id !== p.cat) state.hiddenCats.add(c.id); });
      applyVisualState(); renderCatPills(); renderPartsList(); renderDetailTab();
    });
    document.getElementById("btnShowAllCats").addEventListener("click", function () {
      leaveFocus();
      state.hiddenCats.clear(); state.hiddenParts.clear(); state.shellMode = "solid"; syncShellButtons();
      applyVisualState(); renderCatPills(); renderPartsList(); renderDetailTab();
    });
    box.querySelectorAll("[data-jump]").forEach(function (li) {
      li.addEventListener("click", function () { selectPart(parseInt(li.dataset.jump, 10), true, true); });
    });
  }

  function renderStaticTabs() {
    // 十二、软件组成
    document.getElementById("pane-sw").innerHTML =
      '<div class="card"><h3>十二、闸机内部软件组成（22 项）</h3>'
      + '<div class="callout">Linux 主控负责业务、网络、协议与外设编排；TD 门控板 MCU 负责电机/编码器/传感器的实时闭环控制。</div>'
      + '<table class="kv-table"><thead><tr><th style="width:76px">所在位置</th><th style="width:126px">软件模块</th><th>作用</th></tr></thead><tbody>'
      + DATA.software.map(function (s) {
        return '<tr><td><span class="pr-badge ' + (s.where.indexOf("Linux") !== -1 ? "b-std" : "b-shell") + '">' + esc(s.where) + '</span></td><td><strong>' + esc(s.mod) + '</strong></td><td>' + esc(s.role) + '</td></tr>';
      }).join("")
      + '</tbody></table></div>';

    // 十三、OOP 组成树 + 十四、外部架构
    document.getElementById("pane-tree").innerHTML =
      '<div class="card"><h3>十三、面向对象组成树（Turnstile）</h3><pre class="tree-pre">' + esc(DATA.oopTree) + '</pre></div>'
      + '<div class="card"><h3>十四、整套电子票入园外部系统</h3><pre class="tree-pre">' + esc(DATA.extArch) + '</pre></div>';

    // 十五、exp_v1.0 对照
    document.getElementById("pane-py").innerHTML =
      '<div class="card"><h3>十五、Python exp_v1.0 模拟对照</h3>'
      + '<p>对照 <code>自己技术实验/exp_v1.0/model/Turnstile/Turnstile.py</code> 实有字段：</p>'
      + '<table class="kv-table"><thead><tr><th>器件 / 模块</th><th style="width:94px">状态</th><th>定位</th></tr></thead><tbody>'
      + DATA.pythonCompare.map(function (row) {
        return '<tr><td><strong>' + esc(row[0]) + '</strong><div style="font-size:11px;color:#64748b;margin-top:2px">' + esc(row[2]) + '</div></td><td>' + esc(row[1]) + '</td>'
          + '<td><button type="button" class="pill-btn" data-jump="' + row[3][0] + '">查看 #' + row[3][0] + '</button></td></tr>';
      }).join("")
      + '</tbody></table></div>';
    document.querySelectorAll("#pane-py [data-jump]").forEach(function (btn) {
      btn.addEventListener("click", function () { selectPart(parseInt(btn.dataset.jump, 10), true, true); });
    });
  }

  // ------------------------------------------------------------------
  // 交互事件：鼠标旋转/平移/滚轮 + 悬停高亮 + 点击选件
  // ------------------------------------------------------------------
  var raycaster = new THREE.Raycaster();
  var pointer = new THREE.Vector2();
  var hoverTag = document.getElementById("hoverTag");

  function pickPart(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    var targets = [];
    partMeshes.forEach(function (en) {
      if (en.obj.visible) en.meshes.forEach(function (mm) { targets.push(mm); });
    });
    var hits = raycaster.intersectObjects(targets, false);
    if (!hits.length) return null;
    // 若外壳为透视态且后面还有内部零件，优先命中内部零件
    if (state.shellMode === "xray") {
      for (var i = 0; i < hits.length; i++) {
        var pid = hits[i].object.userData.partId;
        if (!PART_MAP[pid].shell) return pid;
      }
    }
    return hits[0].object.userData.partId;
  }

  canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  canvas.addEventListener("dblclick", function (e) {
    var id = pickPart(e.clientX, e.clientY);
    if (id) selectPart(id, true, true);
  });
  canvas.addEventListener("mousedown", function (e) {
    camCtrl.dragging = true;
    camCtrl.panMode = (e.button === 2 || e.shiftKey);
    camCtrl.moved = false;
    camCtrl.lastX = e.clientX;
    camCtrl.lastY = e.clientY;
  });
  window.addEventListener("mouseup", function (e) {
    if (camCtrl.dragging && !camCtrl.moved && e.button === 0 && e.target === canvas) {
      var pid = pickPart(e.clientX, e.clientY);
      if (pid) selectPart(pid, false, true);
    }
    camCtrl.dragging = false;
  });
  window.addEventListener("mousemove", function (e) {
    if (camCtrl.dragging) {
      userCamera = true;
      var dx = e.clientX - camCtrl.lastX;
      var dy = e.clientY - camCtrl.lastY;
      if (Math.abs(dx) + Math.abs(dy) > 3) camCtrl.moved = true;
      camCtrl.lastX = e.clientX;
      camCtrl.lastY = e.clientY;
      if (camCtrl.panMode) {
        var panSpeed = camCtrl.goalRadius * 0.0014;
        var right = new THREE.Vector3().subVectors(camera.position, camCtrl.target).cross(new THREE.Vector3(0, 1, 0)).normalize().negate();
        camCtrl.goalTarget.addScaledVector(right, dx * panSpeed);
        camCtrl.goalTarget.y += dy * panSpeed;
      } else {
        camCtrl.goalTheta -= dx * 0.0075;
        camCtrl.goalPhi -= dy * 0.0065;
        camCtrl.goalPhi = Math.max(0.001, Math.min(Math.PI * 0.95, camCtrl.goalPhi));
      }
      hoverTag.style.display = "none";
      return;
    }
    if (e.target === canvas) {
      var pid = pickPart(e.clientX, e.clientY);
      if (pid) {
        var p = PART_MAP[pid];
        hoverTag.innerHTML = '<span class="ht-id">#' + String(p.id).padStart(3, "0") + '</span>' + esc(p.name)
          + '<div style="color:#cbd5e1;font-size:11px;margin-top:2px">' + esc(p.desc) + '</div>';
        hoverTag.style.left = (e.clientX + 14) + "px";
        hoverTag.style.top = (e.clientY + 14) + "px";
        hoverTag.style.display = "block";
        canvas.style.cursor = "pointer";
      } else {
        hoverTag.style.display = "none";
        canvas.style.cursor = "grab";
      }
    } else {
      hoverTag.style.display = "none";
    }
  });
  canvas.addEventListener("wheel", function (e) {
    userCamera = true;
    e.preventDefault();
    camCtrl.goalRadius = Math.max(0.016, Math.min(12, camCtrl.goalRadius * (e.deltaY > 0 ? 1.1 : 0.91)));
  }, { passive: false });

  // 触屏单指旋转 / 双指缩放
  var touchDist = 0;
  canvas.addEventListener("touchstart", function (e) {
    if (e.touches.length === 1) {
      camCtrl.dragging = true; camCtrl.panMode = false; camCtrl.moved = false;
      camCtrl.lastX = e.touches[0].clientX; camCtrl.lastY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      camCtrl.dragging = false;
      touchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    }
  }, { passive: true });
  canvas.addEventListener("touchmove", function (e) {
    userCamera = true;
    if (e.touches.length === 1 && camCtrl.dragging) {
      var dx = e.touches[0].clientX - camCtrl.lastX;
      var dy = e.touches[0].clientY - camCtrl.lastY;
      camCtrl.lastX = e.touches[0].clientX; camCtrl.lastY = e.touches[0].clientY;
      camCtrl.goalTheta -= dx * 0.008;
      camCtrl.goalPhi = Math.max(0.001, Math.min(Math.PI * 0.95, camCtrl.goalPhi - dy * 0.007));
    } else if (e.touches.length === 2) {
      var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (touchDist > 0) camCtrl.goalRadius = Math.max(0.016, Math.min(12, camCtrl.goalRadius * (touchDist / d)));
      touchDist = d;
    }
  }, { passive: true });
  canvas.addEventListener("touchend", function () { camCtrl.dragging = false; });

  // ------------------------------------------------------------------
  // 工具栏与视角控制绑定
  // ------------------------------------------------------------------
  function syncShellButtons() {
    document.querySelectorAll("[data-shell]").forEach(function (b) {
      b.classList.toggle("active", b.dataset.shell === state.shellMode);
    });
  }

  document.querySelectorAll("[data-shell]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      leaveFocus();
      state.shellMode = btn.dataset.shell;
      syncShellButtons();
      applyVisualState();
      renderPartsList();
    });
  });

  document.querySelectorAll("[data-cfg]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      leaveFocus();
      state.configMode = btn.dataset.cfg;
      document.querySelectorAll("[data-cfg]").forEach(function (b) {
        b.classList.toggle("active", b.dataset.cfg === state.configMode);
      });
      applyVisualState();
      fitView(false);
      renderPartsList();
    });
  });

  var explodeSlider = document.getElementById("explodeSlider");
  var explodeVal = document.getElementById("explodeVal");
  explodeSlider.addEventListener("input", function () {
    leaveFocus();
    state.explode = parseInt(explodeSlider.value, 10) / 100;
    explodeVal.textContent = explodeSlider.value + "%";
    applyVisualState();
    fitView(true);
  });

  var btnDoor = document.getElementById("btnToggleDoor");
  btnDoor.addEventListener("click", function () {
    leaveFocus();
    state.doorOpen = !state.doorOpen;
    state.doorAngleTarget = state.doorOpen ? Math.PI / 2 : 0;
    btnDoor.textContent = state.doorOpen ? "⇄ 关闭门翼" : "⇄ 打开门翼";
    btnDoor.classList.toggle("active", state.doorOpen);
  });

  var PRESETS = {
    iso:   { theta: 0.345, phi: 1.17 },
    front: { theta: 0, phi: Math.PI/2 },
    side:  { theta: Math.PI/2, phi: Math.PI/2 },
    top:   { theta: 0, phi: 0.001 }
  };

  function setPreset(name, instant) {
    var view = PRESETS[name];
    if (!view) return;
    camCtrl.goalTheta = view.theta;
    camCtrl.goalPhi = view.phi;
    fitView(instant);
  }
  document.querySelectorAll("[data-view-preset]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setPreset(btn.dataset.viewPreset, false);
    });
  });

  document.getElementById("btnResetAll").addEventListener("click", function () {
    state.selectedId = null;
    if (state.partMode === "photo") {
      state.partMode = "tree";
      document.querySelectorAll("[data-pmode]").forEach(function (b) {
        b.classList.toggle("active", b.dataset.pmode === "tree");
      });
    }
    state.activeCat = 0;
    state.searchQuery = "";
    state.hiddenCats.clear();
    state.hiddenParts.clear();
    state.focusId = null;
    state.shellMode = "solid";
    state.configMode = "all";
    state.explode = 0;
    state.doorOpen = false;
    state.doorAngleTarget = 0;
    document.getElementById("partSearch").value = "";
    explodeSlider.value = "0";
    explodeVal.textContent = "0%";
    btnDoor.textContent = "⇄ 打开门翼";
    btnDoor.classList.remove("active");
    document.querySelectorAll("[data-cfg]").forEach(function (b) { b.classList.toggle("active", b.dataset.cfg === "all"); });
    syncShellButtons();
    setActiveTab("parts");
    applyVisualState();
    setPreset("iso", false);
    renderCatPills(); renderPartsList(); renderDetailTab();
  });

  document.querySelectorAll(".ptab").forEach(function (b) {
    b.addEventListener("click", function () { setActiveTab(b.dataset.tab); });
  });
  document.getElementById("partSearch").addEventListener("input", function (e) {
    state.searchQuery = e.target.value;
    renderPartsList();
  });
  document.querySelectorAll("[data-pmode]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.partMode = btn.dataset.pmode;
      if (state.partMode === "photo") {
        state.activeCat = 0;
        state.searchQuery = "";
        document.getElementById("partSearch").value = "";
        renderCatPills();
      }
      document.querySelectorAll("[data-pmode]").forEach(function (b) { b.classList.toggle("active", b.dataset.pmode === state.partMode); });
      renderPartsList();
    });
  });
  document.getElementById("btnTreeExpand").addEventListener("click", function () { renderPartsTree(true); });
  document.getElementById("btnTreeCollapse").addEventListener("click", function () {
    document.querySelectorAll("#partTree details").forEach(function (d) { d.open = false; });
  });

  // 顶栏主分页切换（01 3D 拆解 <-> 02 通信思维导图）
  function switchPage(page) {
    var is3d = (page === "3d");
    var isComm = (page === "comm");
    var isRs3d = (page === "rs3d");
    var isPhotos = (page === "photos");
    document.getElementById("page-photos").hidden = !isPhotos;
    if (isPhotos) window.TurnstilePhotos.start();
    document.getElementById("page-3d").classList.toggle("hidden-page", !is3d);
    document.getElementById("page-comm").classList.toggle("active", isComm);
    var rsEl = document.getElementById("page-rs3d");
    if (rsEl) rsEl.classList.toggle("active", isRs3d);
    document.querySelectorAll(".page-tab").forEach(function (b) {
      b.classList.toggle("active", b.dataset.page === page);
    });
    document.querySelectorAll(".only-3d").forEach(function (el) {
      el.classList.toggle("hidden-page", !is3d);
    });
    if (hoverTag) hoverTag.style.display = "none";
    if (isComm && window.COMM_MAP) window.COMM_MAP.init();
    if (window.RS3D_LAB) window.RS3D_LAB.setActive(isRs3d);
    if (is3d) resize();
  }
  function openHashPage() {
    var page = location.hash.slice(1);
    switchPage(["comm", "rs3d", "photos"].includes(page) ? page : "3d");
  }
  if (location.hash) openHashPage();
  window.addEventListener("hashchange", openHashPage);
  window.SWITCH_TURNSTILE_PAGE = switchPage;
  document.querySelectorAll(".page-tab").forEach(function (b) {
    b.addEventListener("click", function () { switchPage(b.dataset.page); });
  });

  // ------------------------------------------------------------------
  // 尺寸自适应与主循环
  // ------------------------------------------------------------------
  function resize() {
    var w = viewport.clientWidth;
    var h = viewport.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (partMeshes.length && !userCamera) fitView(true);
    dirty = true;
  }
  var sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(viewport);
  resize();

  function moveWings() {
    if (leftWingGrp) leftWingGrp.rotation.y = leftWingInitY - state.doorAngleCur;
    if (rightWingGrp) rightWingGrp.rotation.y = rightWingInitY + state.doorAngleCur;
  }

  var lastFrame = 0;
  function animate(now) {
    requestAnimationFrame(animate);
    if (viewport.clientWidth === 0) return;
    // 按真实时间缓动，慢设备与高刷屏的聚焦和开门时长一致。静止时跳过绘制。
    var delta = Math.min(100, now - lastFrame);
    lastFrame = now;
    var error = Math.abs(camCtrl.goalTheta - camCtrl.theta) + Math.abs(camCtrl.goalPhi - camCtrl.phi)
      + Math.abs(camCtrl.goalRadius - camCtrl.radius) + camCtrl.target.distanceTo(camCtrl.goalTarget)
      + Math.abs(state.doorAngleTarget - state.doorAngleCur);
    if (!dirty && error === 0) return;
    var alpha = error < 0.00005 ? 1 : 1 - Math.exp(-delta / 92);
    camCtrl.theta += (camCtrl.goalTheta - camCtrl.theta) * alpha;
    camCtrl.phi += (camCtrl.goalPhi - camCtrl.phi) * alpha;
    camCtrl.radius += (camCtrl.goalRadius - camCtrl.radius) * alpha;
    camCtrl.target.lerp(camCtrl.goalTarget, alpha);
    if (state.doorAngleCur !== state.doorAngleTarget) renderer.shadowMap.needsUpdate = true;
    state.doorAngleCur += (state.doorAngleTarget - state.doorAngleCur) * alpha;
    moveWings();
    applyCamera();
    renderer.render(scene, camera);
    dirty = false;
  }

  // ------------------------------------------------------------------
  // 启动：从本地 JS 变量解包 Blender .glb（完全无 fetch，零 CORS！）
  // ------------------------------------------------------------------
  function bootstrap() {
    renderCatPills();
    renderPartsList();
    renderDetailTab();
    renderStaticTabs();

    var mask = document.getElementById("loadingMask");
    try {
      if (!window.TURNSTILE_GLB_BASE64) {
        throw new Error("未找到 js/turnstile_192_glb.js，请确认资源目录完整。");
      }
      var buf = base64ToArrayBuffer(window.TURNSTILE_GLB_BASE64);
      var stats = parseGlbAndBuild(buf);
      syncShellButtons();
      applyVisualState();
      setPreset("iso", true);
      animate(performance.now());
      mask.classList.add("hidden");
      document.getElementById("hudGlbStat").textContent = stats.mappedParts + " / 192 已绑定";
      window.__TURNSTILE_DEBUG__ = {
        stats: stats,
        selectPart: selectPart,
        setExplode: function (value) {
          explodeSlider.value = String(Math.round(value * 100));
          explodeSlider.dispatchEvent(new Event("input"));
        },
        setShell: function (mode) {
          var button = document.querySelector('[data-shell="' + mode + '"]');
          if (button) button.click();
        },
        setDoor: function (open) {
          if (open !== state.doorOpen) btnDoor.click();
          renderer.shadowMap.needsUpdate = true;
          state.doorAngleCur = state.doorAngleTarget;
          moveWings();
          dirty = true;
        },
        setView: function (name) { setPreset(name, true); }
      };
    } catch (err) {
      mask.innerHTML = '<strong style="color:#be123c">模型加载失败</strong><div>' + esc(err.message || err) + '</div>';
      console.error(err);
    }
  }

  bootstrap();
})();

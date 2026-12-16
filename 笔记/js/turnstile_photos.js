/* 照片按上传顺序独立编目。只有同一画面里同时可见的板才表示并存数量。 */
(function () {
  "use strict";

  const folder = "./assets/turnstile_192/";
  const byId = id => document.getElementById(id);
  const photoFile = n => folder + "photos/" + String(n).padStart(2,"0") + ".jpg";
  // 与单门清单保持独立，只提供已选定的六个外观映射。
  const modelKeys = {60:"WG", 93:"Breaker", 95:"Supply", 109:"Panel", 168:"Rail", 170:"Duct"};
  const partNames = {
    Out: "双排端子板", Trim: "带蓝色微调件的板卡", Shield: "金属罩板卡",
    WG: "韦根转换板", Inputs: "八路输入模块", Digit: "七段数码管板",
    Drive: "带散热槽的驱动盒", Panel: "液晶按键面板", Supply: "LRS-150-24 电源",
    Breaker: "带试验键的断路器", Rail: "导轨端子排", Duct: "梳齿线槽", Plate: "AB 门铭牌"
  };

  // 一张照片对应一组可见部件。平移量按画面比例估算，仅用于展示相对位置。
  function part(key, x=0, y=0, z=0, angle=0, label="") {
    return { key, x, y, z, angle, label: label || partNames[key] };
  }
  const views = [
    {
      short:"双排端子板", title:"两块同形端子板与梳齿线槽",
      items:[part("Out",0,60,0,0,"上方端子板"),part("Out",0,-60,0,0,"下方端子板"),part("Duct",-79,0)],
      visible:"同一画面中有两块独立绿板。可见绿色插拔端子、红色拨码、状态灯、电感和侧边插座。",
      judgment:"疑似多路 I/O 扩展板。两块板复用同一外形。与图 6、7 的蓝色微调件板分开建模，具体接入对象未知。",
      refs:[170]
    },
    {
      short:"韦根转换", title:"韦根转换板与两块金属罩板卡",
      items:[part("Shield",-53,0,0,180,"左侧金属罩板"),part("Shield",53,0,0,180,"右侧金属罩板"),
        part("WG",60,20,31,-5),part("Duct",0,-89,-10,90)],
      visible:"前方小板印有 WG、RS232、RS485，有红色指示灯和 D 形接口。后方可辨认两组金属罩、插座和端子。",
      judgment:"转换板用途较明确。照片无法确定使用哪种串口制式。后方板与图 8、9 可作外形对照，芯片型号和系统未知。",
      refs:[60,170]
    },
    {
      short:"驱动盒", title:"带双排散热槽的控制盒",
      items:[part("Drive")],
      visible:"黑色壳体、上下插拔端子、两列长散热槽及白色端子表。可见 24V、RXD、TXD 和 H A、H B、H C 等字样。",
      judgment:"接口组合与电机驱动或门控设备相符。缺少型号标识，不能确认是项目中的 TD 板。遮挡处和壳内细节仅作示意。",
      refs:[]
    },
    {
      short:"操作面板", title:"液晶显示与方向按键面板",
      items:[part("Panel")],
      visible:"蓝色面贴、深色液晶窗、ESC、ENT、四向按键和电源符号。模型保留上下端子、安装耳及局部线束。",
      judgment:"外观符合本地人机操作面板。屏幕内容和按键具体功能从图中无法确认。",
      refs:[109]
    },
    {
      short:"电源配电", title:"明纬 LRS-150-24 与导轨保护件",
      items:[part("Supply",0,52),part("Rail",0,-87),part("Breaker",15,-90,10)],
      visible:"铭牌可读到 LRS-150-24，输出 24 V、6.5 A。蜂窝罩内可见绕组、电容和黄色包覆器件，下方有端子排、红色手柄和黄色试验键。",
      judgment:"开关电源型号可确认。下方器件外观符合带漏电保护的断路器，具体系列、额定值和内部接线未确认。",
      refs:[95,93,168]
    },
    {
      short:"铭牌与绿板", title:"EVOLVE 速通门铭牌与微调板",
      items:[part("Plate",0,63),part("Trim",0,-43)],
      visible:"铭牌写有速通门、AB门和 10/2024。下方绿板带蓝色微调件、红色拨码、状态灯和多组绿色端子。",
      judgment:"铭牌只归属本图，模型省略序列号。绿板与图 7 外形相似，实际用途和来源待核。",
      refs:[]
    },
    {
      short:"输入模块", title:"微调板与八路输入模块",
      items:[part("Trim",0,67),part("Inputs",0,-65)],
      visible:"上方绿板有蓝色微调件。下方黑色模块标有 I1–I8、IN、GND、+V 及通信标识。两件按图中上下关系展示。",
      judgment:"上方与图 6、下方与图 8 共用外形。黑色模块疑似输入汇集板，不能仅凭通道号认定是红外或光幕专用板。",
      refs:[]
    },
    {
      short:"金属罩板", title:"八路输入模块与金属罩板卡",
      items:[part("Inputs",0,70),part("Shield",0,-80)],
      visible:"上方有黑色输入模块。下方绿板可见金属罩、绿色端子、白色插头和金属外壳插座，最下沿只露出另一块板的一部分。",
      judgment:"底部露出的局部未单独计件。中间板与图 9 的金属罩板共用外形，不能据此确认设备来源、Linux 系统或 RK3566 芯片。",
      refs:[]
    },
    {
      short:"数码管板", title:"金属罩板卡与横装七段数码管板",
      items:[part("Shield",0,62),part("Digit",0,-76)],
      visible:"补图清楚显示上方金属罩的圆孔和右侧接口。下方另有带七段数码管、两只轻触键、成排跳线与绿色端子的板卡。",
      judgment:"两块板同时可见。下方板可能用于控制或状态显示，段形不能作为当前运行读数。与图 8 仅按外形复用。",
      refs:[]
    }
  ];

  const canvas = byId("photoCanvas");
  const holder = byId("photoScene");
  const strip = byId("photoStrip");
  const pick = byId("photoPart");
  const spread = byId("photoSpread");
  const leads = byId("photoLeads");
  const dialog = byId("photoDialog");
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.01,6);
  const library = new Map();
  const center = new THREE.Vector3();
  const pan = new THREE.Vector3();
  const size = new THREE.Vector3();
  let renderer, loading, current=0, yaw, pitch, zoom, queued=false;
  const mount = new THREE.Group();
  scene.add(mount);

  function setupStudio() {
    renderer = new THREE.WebGLRenderer({ canvas, alpha:true, antialias:true });
    renderer.setPixelRatio(Math.min(2,Math.max(1.3,window.devicePixelRatio)));
    const floor = TurnstileStudio.setup(scene,renderer);
    floor(0,true,false);
    scene.traverse(obj => {
      if (!obj.isDirectionalLight || !obj.castShadow) return;
      Object.assign(obj.shadow.camera,{left:-.4,right:.4,top:.4,bottom:-.4});
      obj.shadow.camera.updateProjectionMatrix();
      obj.shadow.normalBias=.00014;
      obj.shadow.bias=-.000018;
    });
    const fill = new THREE.DirectionalLight(0xfff8f0,.34);
    fill.position.set(-.7,1,3);
    scene.add(fill);
    const nodes = window.readTurnstileMeshes(window.PHOTO_PARTS_GLB);
    for (const node of nodes) {
      const [,key,layer] = node.name.split("_");
      if (!library.has(key)) library.set(key,[]);
      node.position.set(0,0,0);
      node.userData.layer = layer;
      node.traverse(obj => {
        if (obj.isMesh) obj.castShadow=obj.receiveShadow=true;
      });
      library.get(key).push(node);
    }
    for (const key of Object.keys(partNames)) {
      if (!library.has(key)) throw new Error("缺少模型 " + key);
    }
    new ResizeObserver(draw).observe(holder);
  }

  function draw() {
    if (!renderer || queued || !holder.clientWidth) return;
    queued=true;
    requestAnimationFrame(() => {
      queued=false;
      const w=holder.clientWidth, h=holder.clientHeight;
      if (!w || !h) return;
      if (canvas.clientWidth!==w || canvas.clientHeight!==h ||
          Math.abs(canvas.width-w*renderer.getPixelRatio())>1 || Math.abs(canvas.height-h*renderer.getPixelRatio())>1) {
        renderer.setSize(w,h,false);
      }
      const aspect=w/h;
      const half=.565*Math.max(size.x/aspect,size.y,.04)/zoom;
      Object.assign(camera,{left:-half*aspect,right:half*aspect,top:half,bottom:-half});
      camera.updateProjectionMatrix();
      const target=center.clone().add(pan);
      camera.position.setFromSphericalCoords(1,Math.PI/2-pitch,yaw).add(target);
      camera.lookAt(target);
      renderer.render(scene,camera);
    });
  }

  function reset(front=false) {
    yaw=front?0:.34;
    pitch=front?0:.21;
    zoom=1;
    pan.set(0,0,0);
    draw();
  }

  function arrange() {
    if (!renderer) return;
    const amount=Number(spread.value)/100;
    byId("photoValue").textContent=spread.value+"%";
    const rise={base:0,parts:26,cover:60,leads:88};
    for (const group of mount.children) {
      const item=group.userData.item;
      group.position.set(item.x*.001,item.y*.001,item.z*.001);
      for (const layer of group.children) {
        const key=layer.userData.layer;
        layer.visible=key!=="leads" || leads.checked;
        layer.position.set(-rise[key]*.00121*amount,0,rise[key]*.001*amount);
      }
    }
    mount.updateMatrixWorld(true);
    const bounds=new THREE.Box3();
    mount.traverseVisible(mesh=>{
      if (!mesh.isMesh) return;
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      bounds.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
    });
    bounds.getCenter(center);
    bounds.getSize(size);
    size.x+=size.z*.28;
    size.y+=size.z*.18;
    renderer.shadowMap.needsUpdate=true;
    draw();
  }

  function showParts() {
    if (!renderer) return;
    mount.clear();
    const items=views[current].items;
    const selected=pick.value==="all" ? items : [items[Number(pick.value)]];
    for (const item of selected) {
      const group=new THREE.Group();
      group.userData.item=item;
      group.rotation.z=(selected.length===1?0:item.angle)*Math.PI/180;
      for (const source of library.get(item.key)) group.add(source.clone());
      mount.add(group);
    }
    leads.disabled=!selected.some(item=>library.get(item.key).some(n=>n.userData.layer==="leads"));
    reset();
    arrange();
  }

  function notes(view) {
    const box=byId("photoNotes");
    box.replaceChildren();
    for (const [title,text] of [["照片可见",view.visible],["识别与复用",view.judgment]]) {
      const h=document.createElement("h3"), p=document.createElement("p");
      h.textContent=title;
      p.textContent=text;
      box.append(h,p);
    }
    if (!view.refs.length) return;
    const jumps=document.createElement("div");
    jumps.className="photo-jumps";
    const h=document.createElement("h3");
    h.textContent="已替换的单门模型部件";
    for (const id of view.refs) {
      const part=TURNSTILE_192_DATA.parts.find(item=>item.id===id);
      const button=document.createElement("button");
      button.className="pill-btn";
      button.textContent="#"+String(id).padStart(3,"0")+" "+part.name;
      button.onclick=()=>{
        window.SWITCH_TURNSTILE_PAGE("3d");
        window.__TURNSTILE_DEBUG__.selectPart(id,true,true);
        if (innerWidth<=960) window.scrollTo(0,0);
      };
      jumps.append(button);
    }
    box.append(h,jumps);
  }

  function selectPhoto(index) {
    current=index;
    const view=views[index];
    for (const button of strip.children) button.setAttribute("aria-pressed",String(Number(button.dataset.photo)===index));
    const tab=strip.children[index];
    if (tab.offsetLeft+tab.offsetWidth>strip.scrollLeft+strip.clientWidth || tab.offsetLeft<strip.scrollLeft) {
      strip.scrollLeft=tab.offsetLeft-strip.clientWidth/2+tab.offsetWidth/2;
    }
    byId("photoOriginal").src=photoFile(index+1);
    byId("photoOriginal").alt=view.title;
    byId("photoNumber").textContent="图 "+(index+1)+" / 9";
    byId("photoTitle").textContent=view.title;
    notes(view);
    pick.replaceChildren();
    if (view.items.length>1) pick.add(new Option("查看本图组合","all"));
    view.items.forEach((item,i)=>pick.add(new Option(item.label,String(i))));
    spread.value=0;
    byId("photoValue").textContent="0%";
    leads.checked=true;
    byId("photoTitle").parentElement.scrollTop=0;
    byId("photoNumber").title=view.title;
    showParts();
  }

  function controls() {
    views.forEach((view,i)=>{
      const button=document.createElement("button");
      button.type="button";
      button.dataset.photo=i;
      button.innerHTML='<img alt="" src="'+photoFile(i+1)+'"><span><small>0'+(i+1)+'</small>'+view.short+'</span>';
      button.onclick=()=>selectPhoto(i);
      strip.append(button);
    });
    pick.onchange=showParts;
    byId("photoFit").onclick=()=>reset();
    byId("photoFront").onclick=()=>reset(true);
    spread.oninput=arrange;
    leads.onchange=arrange;
    const full=byId("photoFull");
    byId("photoEnlarge").onclick=()=>{
      full.src=photoFile(current+1);
      full.classList.remove("large");
      dialog.showModal();
    };
    full.onclick=()=>full.classList.toggle("large");
    byId("photoClose").onclick=()=>dialog.close();
    dialog.onclick=e=>{ if(e.target===dialog) dialog.close(); };
    canvas.oncontextmenu=e=>e.preventDefault();
    canvas.onwheel=e=>{
      e.preventDefault();
      zoom=THREE.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.0012),.42,10);
      draw();
    };
    // 双击组合中的任意网格，单独查看对应部件。再次双击返回组合。
    canvas.ondblclick=event=>{
      if (pick.options.length<2) return reset();
      if (pick.value!=="all") {
        pick.value="all";
      } else {
        const box=canvas.getBoundingClientRect();
        const cursor=new THREE.Vector2(2*(event.clientX-box.left)/box.width-1,
          1-2*(event.clientY-box.top)/box.height);
        const ray=new THREE.Raycaster();
        ray.setFromCamera(cursor,camera);
        const targets=[];
        mount.traverseVisible(obj=>{if(obj.isMesh) targets.push(obj);});
        const hit=ray.intersectObjects(targets,false)[0];
        if (!hit) return reset();
        let group=hit.object;
        while (group.parent!==mount) group=group.parent;
        pick.value=String(mount.children.indexOf(group));
      }
      showParts();
    };
    let drag=null;
    const fingers=new Map();
    let lastGap=0;
    const gap=()=>{
      const [a,b]=Array.from(fingers.values());
      return Math.hypot(a.x-b.x,a.y-b.y);
    };
    canvas.onpointerdown=e=>{
      if (e.pointerType==="touch") {
        fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if (fingers.size===2) {
          lastGap=gap();
          drag=null;
        }
      }
      if (!e.isPrimary) return;
      canvas.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,pan:e.button===2||e.shiftKey};
    };
    canvas.onpointermove=e=>{
      if (fingers.has(e.pointerId)) {
        fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if (fingers.size===2) {
          const nextGap=gap();
          if (lastGap>0) zoom=THREE.MathUtils.clamp(zoom*nextGap/lastGap,.42,10);
          lastGap=nextGap;
          return draw();
        }
      }
      if (!drag || !e.isPrimary) return;
      const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
      if (drag.pan) {
        const scale=2*camera.top/holder.clientHeight;
        pan.add(new THREE.Vector3(-dx*scale,dy*scale,0).applyQuaternion(camera.quaternion));
      } else {
        yaw-=dx*.009;
        pitch=THREE.MathUtils.clamp(pitch+dy*.009,-1.55,1.55);
      }
      drag.x=e.clientX;
      drag.y=e.clientY;
      draw();
    };
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
      fingers.delete(e.pointerId);
      drag=null;
    };
    canvas.onkeydown=e=>{
      if (e.key==="+" || e.key==="=") zoom=Math.min(10,zoom*1.2);
      else if (e.key==="-") zoom=Math.max(.42,zoom/1.2);
      else if (e.key==="ArrowLeft") yaw-=.15;
      else if (e.key==="ArrowRight") yaw+=.15;
      else if (e.key==="ArrowUp") pitch=Math.min(1.55,pitch+.15);
      else if (e.key==="ArrowDown") pitch=Math.max(-1.55,pitch-.15);
      else if (e.key==="Home") reset();
      else return;
      e.preventDefault();
      draw();
    };
  }

  // 首次打开实拍页才加载模型与原图。切换照片只复用网格，避免重复解析和显存增长。
  function start() {
    if (loading) return draw();
    controls();
    selectPhoto(current);
    loading=document.createElement("script");
    loading.src=folder+"photo_parts_glb.js";
    loading.onload=()=>{
      try {
        setupStudio();
        showParts();
        byId("photoLoading").hidden=true;
      } catch(error) {
        byId("photoLoading").textContent="模型加载失败，请检查本地模型文件。";
        console.error(error);
      }
    };
    loading.onerror=()=>{ byId("photoLoading").textContent="缺少 photo_parts_glb.js，请保留 assets 目录。"; };
    document.head.append(loading);
  }

  function addReference(box,id) {
    const index=views.findIndex(view=>view.refs.includes(id));
    if (index<0) return;
    const button=document.createElement("button");
    button.className="btn";
    button.textContent="对照实拍图 "+(index+1);
    button.onclick=()=>{
      window.SWITCH_TURNSTILE_PAGE("photos");
      selectPhoto(index);
      const modelKey = modelKeys[id];
      const itemIndex = views[index].items.findIndex(item=>item.key===modelKey);
      if (itemIndex>=0) {
        pick.value=String(itemIndex);
        showParts();
      }
    };
    box.querySelector("#btnFocusPart").after(button);
  }

  window.TurnstilePhotos={start,addReference,hasPart:id=>Boolean(modelKeys[id])};
})();


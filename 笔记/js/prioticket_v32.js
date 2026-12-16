const GLOSSARY_ASCII_RE = /^[A-Za-z0-9_.\s:/-]+$/;
const GLOSSARY_WORD_CHAR_RE = /[A-Za-z0-9_]/;
let GLOSSARY_ALIAS_ENTRIES = [];
let GLOSSARY_MAP = {};

function compileGlossary(terms) {
  GLOSSARY_MAP = Object.fromEntries(terms.map(t => [t.id, t]));
  GLOSSARY_ALIAS_ENTRIES = terms
    .flatMap(t => (t.aliases || [t.term]).map(alias => ({
      alias,
      termId: t.id,
      isAscii: GLOSSARY_ASCII_RE.test(alias),
      exactCase: /^[A-Z0-9_]+$/.test(alias) && alias.length <= 4
    })))
    .sort((a, b) => b.alias.length - a.alias.length);
}

function findNextGlossaryMatch(text, fromIndex) {
  let best = null;
  for (let i = 0; i < GLOSSARY_ALIAS_ENTRIES.length; i++) {
    const entry = GLOSSARY_ALIAS_ENTRIES[i];
    const hay = entry.exactCase ? text : text.toLowerCase();
    const needle = entry.exactCase ? entry.alias : entry.alias.toLowerCase();
    let idx = hay.indexOf(needle, fromIndex);
    while (idx !== -1) {
      let ok = true;
      if (entry.isAscii) {
        const prevCh = idx > 0 ? text[idx - 1] : "";
        const nextCh = idx + entry.alias.length < text.length ? text[idx + entry.alias.length] : "";
        if ((prevCh && GLOSSARY_WORD_CHAR_RE.test(prevCh)) || (nextCh && GLOSSARY_WORD_CHAR_RE.test(nextCh))) {
          ok = false;
        }
      }
      if (ok) {
        if (!best || idx < best.idx || (idx === best.idx && entry.alias.length > best.len)) {
          best = { idx, len: entry.alias.length, termId: entry.termId };
        }
        break;
      }
      idx = hay.indexOf(needle, idx + 1);
    }
  }
  return best;
}

function annotateGlossaryTerms(rootEl) {
  if (!rootEl || !GLOSSARY_ALIAS_ENTRIES.length) return;
  const skipSelector = "script, style, pre, code, svg, button, a, input, select, textarea, option, label, .term-hint, .no-glossary, .seq-pager-bar, .sidebar, .topbar, .glossary-fab, .glossary-drawer, .term-tooltip";
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      const p = node.parentElement;
      if (!p || p.closest(skipSelector)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const textNodes = [];
  let cur;
  while ((cur = walker.nextNode())) textNodes.push(cur);

  for (let i = 0; i < textNodes.length; i++) {
    const tNode = textNodes[i];
    const text = tNode.nodeValue;
    let cursor = 0;
    let match = findNextGlossaryMatch(text, 0);
    if (!match) continue;
    const frag = document.createDocumentFragment();
    while (match) {
      if (match.idx > cursor) frag.appendChild(document.createTextNode(text.slice(cursor, match.idx)));
      const span = document.createElement("span");
      span.className = "term-hint";
      span.dataset.term = match.termId;
      span.textContent = text.slice(match.idx, match.idx + match.len);
      frag.appendChild(span);
      cursor = match.idx + match.len;
      match = findNextGlossaryMatch(text, cursor);
    }
    if (cursor < text.length) frag.appendChild(document.createTextNode(text.slice(cursor)));
    if (tNode.parentNode) tNode.parentNode.replaceChild(frag, tNode);
  }
}

function initGlossarySystem(terms, cats) {
  compileGlossary(terms);
  const gState = { open: false, cat: "ALL", query: "" };

  const renderDrawer = () => {
    const catBar = document.getElementById("glossaryCatBar");
    const listEl = document.getElementById("glossaryList");
    const badgeEl = document.getElementById("glossaryCountBadge");
    if (badgeEl) badgeEl.textContent = String(terms.length);
    if (!catBar || !listEl) return;

    catBar.innerHTML = ["ALL", ...cats].map(c =>
      `<button type="button" class="chip-btn ${gState.cat === c ? "active" : ""}" data-gcat="${esc(c)}">${c === "ALL" ? `全部 (${terms.length})` : esc(c)}</button>`
    ).join("");
    catBar.querySelectorAll("button").forEach(b => {
      b.addEventListener("click", () => { gState.cat = b.dataset.gcat; renderDrawer(); });
    });

    const q = gState.query.trim().toLowerCase();
    const hit = terms.filter(t => {
      if (gState.cat !== "ALL" && t.cat !== gState.cat) return false;
      if (q) {
        const hay = `${t.term} ${t.full} ${t.desc} ${(t.aliases || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    listEl.innerHTML = hit.length ? hit.map(t => `
      <div class="glossary-item">
        <div class="glossary-item-top">
          <span class="glossary-item-name">${esc(t.term)}</span>
          <span class="badge b-blue">${esc(t.cat)}</span>
        </div>
        <div class="glossary-item-full">${esc(t.full)}</div>
        <p class="glossary-item-desc">${esc(t.desc)}</p>
      </div>
    `).join("") : `<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:12.5px">未匹配到 “${esc(gState.query)}” 相关词条。</div>`;
  };

  const toggleDrawer = (force) => {
    const drawer = document.getElementById("glossaryDrawer");
    if (!drawer) return;
    gState.open = typeof force === "boolean" ? force : !gState.open;
    drawer.classList.toggle("open", gState.open);
    if (gState.open) renderDrawer();
  };

  renderDrawer();
  document.getElementById("glossaryCloseBtn")?.addEventListener("click", () => toggleDrawer(false));
  document.getElementById("glossarySearchInput")?.addEventListener("input", e => {
    gState.query = e.target.value;
    renderDrawer();
  });

  const fab = document.getElementById("glossaryFab");
  if (fab) {
    let dragging = false, moved = false, startX = 0, startY = 0, origL = 0, origT = 0;
    const clampPos = (left, top) => {
      const r = fab.getBoundingClientRect();
      return {
        left: Math.min(Math.max(8, left), Math.max(8, window.innerWidth - r.width - 8)),
        top: Math.min(Math.max(8, top), Math.max(8, window.innerHeight - r.height - 8))
      };
    };
    fab.addEventListener("pointerdown", e => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      dragging = true; moved = false;
      const rect = fab.getBoundingClientRect();
      startX = e.clientX; startY = e.clientY; origL = rect.left; origT = rect.top;
      fab.setPointerCapture(e.pointerId);
    });
    fab.addEventListener("pointermove", e => {
      if (!dragging) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 5) { moved = true; fab.classList.add("dragging"); }
      if (moved) {
        const p = clampPos(origL + dx, origT + dy);
        fab.style.left = `${p.left}px`; fab.style.top = `${p.top}px`;
        fab.style.right = "auto"; fab.style.bottom = "auto";
      }
    });
    const endDrag = e => {
      if (!dragging) return;
      dragging = false; fab.classList.remove("dragging");
      if (fab.hasPointerCapture && fab.hasPointerCapture(e.pointerId)) fab.releasePointerCapture(e.pointerId);
      if (!moved) toggleDrawer();
    };
    fab.addEventListener("pointerup", endDrag);
    fab.addEventListener("pointercancel", endDrag);
  }

  const tooltip = document.getElementById("termTooltip");
  let activeHint = null;
  const posTooltip = (x, y) => {
    if (!tooltip) return;
    const pad = 12, rect = tooltip.getBoundingClientRect();
    let left = x + 14, top = y + 18;
    if (left + rect.width + pad > window.innerWidth) left = Math.max(pad, window.innerWidth - rect.width - pad);
    if (top + rect.height + pad > window.innerHeight) top = Math.max(pad, y - rect.height - 14);
    tooltip.style.left = `${left}px`; tooltip.style.top = `${top}px`;
  };
  document.addEventListener("mouseover", e => {
    const h = e.target?.closest ? e.target.closest(".term-hint") : null;
    if (!h || !tooltip) return;
    const info = GLOSSARY_MAP[h.dataset.term];
    if (!info) return;
    if (activeHint && activeHint !== h) activeHint.classList.remove("active");
    activeHint = h; activeHint.classList.add("active");
    tooltip.innerHTML = `
      <div class="term-tooltip-head"><span class="term-tooltip-title">${esc(info.term)}</span><span class="term-tooltip-cat">${esc(info.cat)}</span></div>
      <div class="term-tooltip-full">${esc(info.full)}</div>
      <div class="term-tooltip-desc">${esc(info.desc)}</div>`;
    tooltip.classList.add("visible");
    posTooltip(e.clientX, e.clientY);
  });
  document.addEventListener("mousemove", e => { if (activeHint && tooltip?.classList.contains("visible")) posTooltip(e.clientX, e.clientY); });
  document.addEventListener("mouseout", e => {
    if (!activeHint) return;
    const fromH = e.target?.closest ? e.target.closest(".term-hint") : null;
    const toH = e.relatedTarget?.closest ? e.relatedTarget.closest(".term-hint") : null;
    if (fromH && toH !== activeHint) {
      activeHint.classList.remove("active"); activeHint = null;
      tooltip?.classList.remove("visible");
    }
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      if (activeHint) { activeHint.classList.remove("active"); activeHint = null; tooltip?.classList.remove("visible"); }
      if (gState.open) toggleDrawer(false);
    }
  });
}

function renderSeqDiagram(spec) {
  const { title, subtitle, actors, steps } = spec;
  const colW = actors.length >= 4 ? 225 : 275;
  const width = actors.length * colW + 40;
  const topY = 48, rowH = 52;
  const height = topY + 26 + steps.length * rowH + 54;
  const xOf = idx => 20 + idx * colW + colW / 2;

  let lines = "";
  actors.forEach((a, i) => {
    const x = xOf(i);
    lines += `<rect x="${x - 86}" y="12" width="172" height="34" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.3"/>
      <text x="${x}" y="33" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">${esc(a)}</text>
      <line x1="${x}" y1="46" x2="${x}" y2="${height - 46}" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="5,5"/>
      <rect x="${x - 86}" y="${height - 44}" width="172" height="30" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.3"/>
      <text x="${x}" y="${height - 25}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">${esc(a)}</text>`;
  });

  steps.forEach((st, idx) => {
    const y = topY + 34 + idx * rowH;
    if (st.note) {
      lines += `<rect x="44" y="${y - 14}" width="${width - 88}" height="24" rx="6" fill="rgba(2,132,199,0.09)" stroke="rgba(2,132,199,0.45)"/>
        <text x="${width / 2}" y="${y + 2}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0369a1">${esc(st.note)}</text>`;
      return;
    }
    const x1 = xOf(st.from), x2 = xOf(st.to);
    const color = st.type === "err" ? "#e11d48" : st.type === "res" ? "#059669" : st.type === "warn" ? "#d97706" : "#0284c7";
    const dash = st.type === "res" ? 'stroke-dasharray="5,4"' : "";
    if (st.from === st.to) {
      lines += `<path d="M ${x1} ${y - 8} H ${x1 + 52} V ${y + 10} H ${x1 + 5}" fill="none" stroke="${color}" stroke-width="1.9" ${dash}/>
        <polygon points="${x1},${y + 10} ${x1 + 9},${y + 6} ${x1 + 9},${y + 14}" fill="${color}"/>
        <text x="${x1 + 58}" y="${y + 4}" font-size="11.5" font-weight="700" fill="#1e293b">${esc(st.label)}</text>`;
    } else {
      const dir = x2 > x1 ? 1 : -1;
      lines += `<line x1="${x1}" y1="${y}" x2="${x2 - dir * 8}" y2="${y}" stroke="${color}" stroke-width="2" ${dash}/>
        <polygon points="${x2},${y} ${x2 - dir * 10},${y - 5} ${x2 - dir * 10},${y + 5}" fill="${color}"/>
        <text x="${(x1 + x2) / 2}" y="${y - 8}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e293b">${esc(st.label)}</text>`;
    }
  });

  return `
    <div class="seq-card">
      <div class="seq-head">
        <span class="seq-title">${esc(title)}</span>
        ${subtitle ? `<span class="badge b-blue">${esc(subtitle)}</span>` : ""}
      </div>
      <div class="seq-svg-wrap">
        <svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" font-family="'PingFang SC','Microsoft YaHei UI',sans-serif">${lines}</svg>
      </div>
    </div>`;
}

const SCHEMAS_DATA = [{"name": "TopLevelProperties", "type": "object", "desc": "", "enum": [], "props": [{"name": "api_version", "type": "string", "req": false, "example": "3.2", "enum": ["3.2"], "desc": "Represents the version of the service API that's served in the response."}, {"name": "data", "type": "ref:TopLevelData", "req": true, "example": "", "enum": [], "desc": ""}]}, {"name": "TopLevelData", "type": "object", "desc": "", "enum": [], "props": [{"name": "kind", "type": "string", "req": false, "example": "", "enum": [], "desc": "The kind property serves as a guide to what type of information this particular object stores."}]}, {"name": "PasscodeData", "type": "object", "desc": "", "enum": [], "props": [{"name": "api_version", "type": "string", "req": false, "example": "3.2", "enum": ["3.2"], "desc": "Represents the version of the service API that's served in the response."}, {"name": "data", "type": "ref:PasscodeData_data", "req": true, "example": "", "enum": [], "desc": ""}]}, {"name": "RedeemData", "type": "object", "desc": "", "enum": [], "props": [{"name": "api_version", "type": "string", "req": false, "example": "3.2", "enum": ["3.2"], "desc": "Represents the version of the service API that's served in the response."}, {"name": "data", "type": "ref:RedeemData_data", "req": true, "example": "", "enum": [], "desc": ""}]}, {"name": "ClientCredentialsGrantRequest", "type": "object", "desc": "", "enum": [], "props": [{"name": "grant_type", "type": "string", "req": true, "example": "client_credentials", "enum": [], "desc": "The grant type to use."}, {"name": "scope", "type": "string", "req": false, "example": "https://www.prioticketapis.com/auth/supplier.redemption", "enum": [], "desc": "The scope of the access request."}]}, {"name": "ClientCredentialsGrantResponse", "type": "object", "desc": "", "enum": [], "props": [{"name": "access_token", "type": "string", "req": true, "example": "eyJhbGciOiJIUzI1NiJ9.e30.XmNK3GpH3Ys_7wsYBfq4C3M6goz71I7dTgUkuIa5lyQ", "enum": [], "desc": "The access token issued by the authorization server."}, {"name": "token_type", "type": "string", "req": true, "example": "Bearer", "enum": [], "desc": "The type of the token issued."}, {"name": "expires_in", "type": "number", "req": true, "example": "3600", "enum": [], "desc": "The lifetime in seconds of the access token. For example, the value \"3600\" denotes that the access token will expire in one hour from the time the response was generated."}, {"name": "scope", "type": "string", "req": true, "example": "https://www.prioticketapis.com/auth/supplier.redemption", "enum": [], "desc": "OPTIONAL, if identical to the scope requested by the client; otherwise, REQUIRED."}]}, {"name": "PasscodeModel", "type": "object", "desc": "", "enum": [], "props": [{"name": "passcode", "type": "string", "req": true, "example": "3001460712961757", "enum": [], "desc": "The passcode allocated by the system to redeem products."}, {"name": "supplier_id", "type": "string", "req": true, "example": "145", "enum": [], "desc": "Unique identifier for the supplier."}, {"name": "supplier_name", "type": "string", "req": true, "example": "Test Museum 2", "enum": [], "desc": "The name of the supplier."}, {"name": "travel_date", "type": "string", "req": false, "example": "2018-06-26T12:08:47Z", "enum": [], "desc": "The travel date which has been selected during the booking process."}, {"name": "transaction_reference", "type": "string", "req": true, "example": "EXTERNAL_REFERENCE_123", "enum": [], "desc": "A unique transaction reference from the supplier that will be stored in the database and returned in the response."}, {"name": "booking_transaction_type", "type": "string", "req": false, "example": "Direct", "enum": ["Direct"], "desc": "Payment method used."}, {"name": "booking_language", "type": "string", "req": false, "example": "en", "enum": [], "desc": "Language which this product is booked for. Language is defined in ISO-639-1 format."}, {"name": "booking_currency", "type": "string", "req": false, "example": "EUR", "enum": [], "desc": "The currency code used for payment. Currency values are sent in the [ISO-4217](https://en.wikipedia.org/wiki/ISO_4217) format."}, {"name": "redeem_status", "type": "ref:RedeemStatus", "req": true, "example": "", "enum": [], "desc": ""}, {"name": "redeem_type", "type": "ref:RedeemType", "req": true, "example": "", "enum": [], "desc": ""}, {"name": "redeem_date_time_first", "type": "string", "req": true, "example": "2018-06-26T12:08:47Z", "enum": [], "desc": "Redeem date and time of first redemption of the passcode."}, {"name": "redeem_date_time_latest", "type": "string", "req": true, "example": "2018-06-26T12:08:47Z", "enum": [], "desc": "Redeem date and time of latest redemption of the passcode."}, {"name": "redeem_has_duration", "type": "boolean", "req": true, "example": "True", "enum": [], "desc": "Whether this product has a fixed duration."}, {"name": "redeem_count", "type": "integer", "req": true, "example": "5", "enum": [], "desc": "Amount of redemptions."}, {"name": "redeem_duration_details", "type": "ref:RedeemDurationDetails", "req": false, "example": "", "enum": [], "desc": ""}, {"name": "product_details", "type": "ref:ProductDetails", "req": true, "example": "", "enum": [], "desc": ""}, {"name": "redeem_funds", "type": "ref:RedeemFunds", "req": false, "example": "", "enum": [], "desc": ""}, {"name": "created", "type": "string", "req": true, "example": "2018-06-26T12:08:47Z", "enum": [], "desc": "The date on which the booking has been created."}, {"name": "modified", "type": "string", "req": true, "example": "2018-06-26T12:08:47Z", "enum": [], "desc": "The date on which the booking has been modified."}]}, {"name": "RedeemType", "type": "string", "desc": "The type of passcode.", "enum": ["VOUCHER", "PASS", "CITYCARD", "LOYALTY"], "props": []}, {"name": "RedeemDurationDetails", "type": "object", "desc": "Details of the passcode validity in case `redeem_has_duration:true`.", "enum": [], "props": [{"name": "redeem_duration_start", "type": "string", "req": true, "example": "2018-06-26T12:08:47Z", "enum": [], "desc": "In case of a redeemed pass, the start time of the countdown. Will be equal to `redeem_date_time_first`."}, {"name": "redeem_duration_end", "type": "string", "req": true, "example": "2018-06-26T12:08:47Z", "enum": [], "desc": "In case of a redeemed pass, the end time of the countdown. (`duration_start` + `duration_total`)"}, {"name": "redeem_duration_total", "type": "integer", "req": true, "example": "86400", "enum": [], "desc": "The total amount of time in seconds that the pass is supposed to be valid."}, {"name": "redeem_duration_remaining", "type": "integer", "req": true, "example": "3600", "enum": [], "desc": "The remaining time for the passcode to be valid in seconds. Can be a negative value in case of an expired passcode. (`duration_end` - current time)"}]}, {"name": "RedeemFunds", "type": "object", "desc": "In case of a top-up pass, information about the funds.", "enum": [], "props": [{"name": "funds_remaining_amount", "type": "string", "req": true, "example": "15", "enum": [], "desc": "The remaining amount on this card available to charge."}]}, {"name": "ProductDetails", "type": "object", "desc": "More details on the specific product.", "enum": [], "props": [{"name": "product_id", "type": "string", "req": true, "example": "1508", "enum": [], "desc": "Unique identifier for the product assigned by Prio."}, {"name": "product_title", "type": "string", "req": true, "example": "TEST TICKET LIVE 1", "enum": [], "desc": "Title of the product."}, {"name": "product_valid_from", "type": "string", "req": true, "example": "2018-06-26T12:08:47Z", "enum": [], "desc": "The time on which it is possible to start redeeming this passcode. Either fixed or relative to the travel date (grace period), it can equal, but never exceed the travel date.  In case `redeem_has_duration:true` the duration will override these values after the first redemption."}, {"name": "product_valid_till", "type": "string", "req": false, "example": "2018-06-26T12:08:47Z", "enum": [], "desc": "The time on which it is no longer possible to redeem this passcode. Either fixed or relative to the booking / traveldate (grace period). In case `redeem_has_duration:true` the duration will override these values after the first redemption."}, {"name": "product_currency", "type": "string", "req": false, "example": "EUR", "enum": [], "desc": "The currency code for the product prices. Currency values are sent in the [ISO-4217](https://en.wikipedia.org/wiki/ISO_4217) format."}, {"name": "product_distributor_ref", "type": "string", "req": false, "example": "PRODUCT_DISTRIBUTOR_REF", "enum": [], "desc": "From which distributor this passcode originated."}, {"name": "product_type_details", "type": "array<ProductTypeDetails>", "req": true, "example": "", "enum": [], "desc": ""}]}, {"name": "ProductTypeDetails", "type": "object", "desc": "", "enum": [], "props": [{"name": "product_type_id", "type": "string", "req": true, "example": "PRODUCT_TYPE_ID", "enum": [], "desc": "Unique identifier for this product type."}, {"name": "product_type", "type": "ref:ProductType", "req": true, "example": "", "enum": [], "desc": ""}, {"name": "product_quantity", "type": "integer", "req": false, "example": "3", "enum": [], "desc": "Number of products."}, {"name": "product_pax", "type": "integer", "req": true, "example": "1", "enum": [], "desc": "Number of persons that should be counted in the reporting."}, {"name": "product_credit", "type": "integer", "req": true, "example": "5", "enum": [], "desc": "Number of entries remaining."}, {"name": "product_user_age_group", "type": "string", "req": false, "example": "6-10", "enum": [], "desc": ""}, {"name": "product_type_option", "type": "ref:ProductTypeOption", "req": false, "example": "", "enum": [], "desc": ""}, {"name": "product_pricing", "type": "ref:ProductPricing", "req": false, "example": "", "enum": [], "desc": ""}]}, {"name": "ProductType", "type": "string", "desc": "The current passcode type. Additional types (values) might be added.", "enum": ["PERSON", "ADULT", "CHILD", "INFANT", "YOUTH", "SENIOR", "GROUP", "FAMILY", "MILITARY", "STUDENT", "IMPAIRED", "ITEM"], "props": []}, {"name": "ProductPricing", "type": "object", "desc": "Postpaid pricing details.", "enum": [], "props": [{"name": "price_per_product", "type": "string", "req": true, "example": "10.00", "enum": [], "desc": ""}, {"name": "price_tax_percentage", "type": "string", "req": false, "example": "10", "enum": [], "desc": ""}, {"name": "price_tax_per_product", "type": "string", "req": false, "example": "1.00", "enum": [], "desc": ""}]}, {"name": "ProductTypeOption", "type": "object", "desc": "", "enum": [], "props": [{"name": "product_type_option_id", "type": "string", "req": true, "example": "PRODUCT_TYPE_OPTION_ID", "enum": [], "desc": ""}, {"name": "product_type_option_name", "type": "string", "req": true, "example": "Beverage", "enum": [], "desc": ""}, {"name": "product_type_option_reference", "type": "string", "req": false, "example": "PRODUCT_TYPE_OPTION_REFERENCE", "enum": [], "desc": ""}, {"name": "product_type_option_price", "type": "string", "req": false, "example": "1.00", "enum": [], "desc": ""}, {"name": "product_type_option_tax_percentage", "type": "string", "req": false, "example": "0", "enum": [], "desc": ""}, {"name": "product_type_option_tax_amount", "type": "string", "req": false, "example": "0", "enum": [], "desc": ""}]}, {"name": "Redemption", "type": "object", "desc": "", "enum": [], "props": [{"name": "passcode", "type": "string", "req": true, "example": "3001460712961757", "enum": [], "desc": "The passcode allocated by Prio to redeem products."}, {"name": "user_id", "type": "string", "req": false, "example": "3636322", "enum": [], "desc": "Unique cashier/device id of a supplier. Mandatory in case of `redeem_type:CITYCARD`."}, {"name": "force_entry", "type": "boolean", "req": false, "example": "False", "enum": [], "desc": "Ignore either `TOO_EARLY` or `TOO_LATE` status and redeem this passcode. Will not work for other status messages."}, {"name": "group_checkin", "type": "boolean", "req": false, "example": "False", "enum": [], "desc": "This parameter specifies the redemption type.  `group_checkin:true` - All members of the group will automatically be redeemed upon single scan.   `group_checkin:false` - Single person of the group wil be redeemed upon single scan."}, {"name": "transaction_reference", "type": "string", "req": false, "example": "EXTERNAL_REFERENCE_123", "enum": [], "desc": "A unique transaction reference from the supplier that will be stored in the database and returned in the response."}, {"name": "alternative_redemption_time", "type": "string", "req": false, "example": "2018-06-26T12:08:47Z", "enum": [], "desc": "In case of manual, delayed or offline redemption, the actual time which should be stored in the system for this scan. This value can only be the exact current time or earlier."}, {"name": "location", "type": "ref:Location", "req": false, "example": "", "enum": [], "desc": ""}]}, {"name": "Location", "type": "object", "desc": "A supplier can have multiple locations. The `location_id` (POS Point) specify the redeem point of the passcode.", "enum": [], "props": [{"name": "location_id", "type": "string", "req": false, "example": "102345343", "enum": [], "desc": "A supplier can have multiple locations. Either the `location_id` or specific coordinates defines the point of redeem. If left blank the default location will be used."}, {"name": "latitude", "type": "string", "req": false, "example": "10.12354672", "enum": [], "desc": "The latitude of redemption location."}, {"name": "longitude", "type": "string", "req": false, "example": "-5.12354672", "enum": [], "desc": "The longitude of redemption location."}]}, {"name": "OAuthErrorModel", "type": "object", "desc": "", "enum": [], "props": [{"name": "error", "type": "ref:OAuthErrorCodes", "req": true, "example": "", "enum": [], "desc": ""}, {"name": "error_description", "type": "string", "req": false, "example": "Client authentication failed (e.g., unknown client, no client authentication included, or unsupported authentication method). The authorization server MAY return an HTTP 401 (Unauthorized) status code to indicate which HTTP authentication schemes are supported. If the client attempted to authenticate via the `Authorization` request header field, the authorization server MUST respond with an HTTP 401 (Unauthorized) status code and include the `WWW-Authenticate` response header field matching the authentication scheme used by the client.", "enum": [], "desc": "Human-readable ASCII [[USASCII]](https://tools.ietf.org/html/rfc6749#ref-USASCII) text providing additional information, used to assist the client developer in understanding the error that occurred."}, {"name": "error_uri", "type": "string", "req": false, "example": "https://support.prioticket.com/docs/prioticket-distributor-booking-api-v3-0", "enum": [], "desc": "A URI identifying a human-readable web page with information about the error, used to provide the client developer with additional information about the error."}]}, {"name": "OAuthErrorCodes", "type": "string", "desc": "The authorization server responds with an HTTP 400 (Bad Request) status code (unless specified otherwise) and includes the following parameters with the response.  Values for the parameters MUST NOT include characters outside the set %x20-21 / %x23-5B / %x5D-7E.     Error:    * `invalid_request` (string) - The request is missing a required parameter, includes an unsupported parameter value (other than grant type), repeats a parameter, includes multiple credentials, utilizes more than one mechanism for authenticating the client, or is otherwise malformed.     * `invalid_client` (string) - Client authentication failed (e.g., unknown client, no client authentication included, or unsupported authentication method). The authorization server MAY return an HTTP 401 (Unauthorized) status code to indicate which HTTP authentication schemes are supported. If the client attempted to authenticate via the `Authorization` request header field, the authorization server MUST respond with an HTTP 401 (Unauthorized) status code and include the `WWW-Authenticate` response header field matching the authentication scheme used by the client.    * `invalid_grant` (string) - The provided authorization grant (e.g., authorization code, resource owner credentials) or refresh token is invalid, expired, revoked, does not match the redirection URI used in the authorization request, or was issued to another client.    * `unauthorized_client` (string) - The authenticated client is not authorized to use this authorization grant type.    * `unsupported_grant_type` (string) - The authorization grant type is not supported by the authorization server.    * `invalid_scope` (string) - `The requested scope is invalid, unknown, malformed, or exceeds the scope granted by the resource owner.", "enum": ["invalid_request", "invalid_client", "invalid_grant", "unauthorized_client", "unsupported_grant_type", "invalid_scope"], "props": []}, {"name": "ErrorModel", "type": "object", "desc": "", "enum": [], "props": [{"name": "error", "type": "string", "req": true, "example": "", "enum": [], "desc": "The error code which occured."}, {"name": "error_description", "type": "string", "req": false, "example": "", "enum": [], "desc": "Human-readable ASCII [[USASCII]](https://tools.ietf.org/html/rfc6749#ref-USASCII) text providing additional information, used to assist the client developer in understanding the error that occurred."}, {"name": "error_uri", "type": "string", "req": false, "example": "https://support.prioticket.com/docs/prioticket-supplier-api-v3-2", "enum": [], "desc": "A URI identifying a human-readable web page with information about the error, used to provide the client  developer with additional information about the error."}]}, {"name": "BadRequestErrorModel", "type": "object", "desc": "", "enum": [], "props": [{"name": "error", "type": "ref:BadRequestTypes", "req": true, "example": "", "enum": [], "desc": ""}, {"name": "error_description", "type": "string", "req": false, "example": "The request is missing a required parameter, includes an unsupported parameter or parameter value, repeats the same parameter, uses more than one method for including an access token, or is otherwise malformed.", "enum": [], "desc": ""}, {"name": "error_uri", "type": "string", "req": false, "example": "https://support.prioticket.com/docs/prioticket-supplier-api-v3-2", "enum": [], "desc": "A URI identifying a human-readable web page with information about the error, used to provide the client  developer with additional information about the error."}]}, {"name": "BadRequestTypes", "type": "string", "desc": "Bad Request Types:  * `INVALID_REQUEST` (string) - The request is missing a required parameter, includes an     unsupported parameter or parameter value, repeats the same parameter, uses     more than one method for including an access token, or is otherwise malformed.  * `INVALID_CODE` (string) - The specified passcode does not exist or is not linked to the current account.  * `INVALID_USER` (string) - The specified user does not exist or is not linked to the current account.", "enum": ["INVALID_REQUEST", "INVALID_CODE", "INVALID_USER", "INVALID_SUPPLIER", "INVALID_LOCATION", "INVALID_ALTERNATIVE_REDEMPTION_TIME"], "props": []}, {"name": "RedeemStatus", "type": "string", "desc": "Redeem Status:  * `REDEEMED` (string) - Passcode is valid and has been redeemed.  * `CHARGED` (string) - Passcode is valid and has been charged. (Postpaid tickets), will only be called upon first redemption, `REDEEMED` will be returned afterwards.  * `CHECKED_IN` (string) - Passcode valid, applicable on closed venues/rides.  * `CHECKED_OUT` (string) - Passcode valid, applicable on closed venues/rides.  * `ALREADY_REDEEMED` (string) - Passcode not valid, already redeemed.  * `NOT_ACTIVE` (string) - Passcode is not yet active, scanned before the `product_valid_from`.  * `TOO_EARLY` (string) - Passcode is scanned before the expected travel date.  * `TOO_LATE` (string) - Passcode is scanned after the expected travel date.  * `EXPIRED` (string) - Passcode not valid, expired. (scanned after `product_valid_till` or `redeem_duration_remaining <= 0`)  * `CANCELLED` (string) - Passcode not valid, cancelled.  * `DISABLED` (string) - Passcode not valid, disabled.  * `REJECTED` (string) - Passcode rejected, due to administrative reasons.  * `SUBSTITUTED` (string) - Passcode rejected, substituted.  * `INSUFFICIENT_FUNDS` (string) - Passcode not valid, insufficient funds. (Redeem API only)  * `PENDING` (string) - Passcode is valid and has not been redeemed yet. (Lookup only)  * `ACTIVE` (string) - Passcode is valid, has been redeemed and countdown is active. (Lookup only)", "enum": ["REDEEMED", "CHARGED", "CHECKED_IN", "CHECKED_OUT", "ALREADY_REDEEMED", "NOT_ACTIVE", "TOO_EARLY", "TOO_LATE", "EXPIRED", "CANCELLED", "DISABLED", "REJECTED", "SUBSTITUTED", "INSUFFICIENT_FUNDS", "PENDING", "ACTIVE"], "props": []}, {"name": "PasscodeData_data", "type": "object", "desc": "", "enum": [], "props": [{"name": "passcode", "type": "ref:PasscodeModel", "req": true, "example": "", "enum": [], "desc": ""}]}, {"name": "RedeemData_data", "type": "object", "desc": "", "enum": [], "props": [{"name": "kind", "type": "string", "req": false, "example": "", "enum": ["redemption"], "desc": ""}, {"name": "redemption", "type": "ref:Redemption", "req": true, "example": "", "enum": [], "desc": ""}]}];

const REDEEM_STATUSES = [
  { code: "REDEEMED", group: "可放行 (Valid)", level: "b-green", force: "-", desc: "Passcode 有效且已核销入园。" },
  { code: "CHARGED", group: "可放行 (Valid)", level: "b-green", force: "-", desc: "后付费门票首次核销完成扣费，后续再次调用将返回 REDEEMED。" },
  { code: "CHECKED_IN", group: "可放行 (Valid)", level: "b-green", force: "-", desc: "适用于封闭园区或游乐设施，核验通过并记录进入。" },
  { code: "CHECKED_OUT", group: "可放行 (Valid)", level: "b-green", force: "-", desc: "适用于封闭园区或游乐设施，核验通过并记录离开。" },
  { code: "PENDING", group: "仅查状态", level: "b-blue", force: "-", desc: "仅 GET 查询可见：票码有效且尚未被核销。" },
  { code: "ACTIVE", group: "仅查状态", level: "b-blue", force: "-", desc: "仅 GET 查询可见：已核销且正在计时有效期内。" },
  { code: "TOO_EARLY", group: "拒绝 (可覆盖)", level: "b-amber", force: "支持 force_entry:true", desc: "扫码早于预订游玩日/窗口；若允许例外入园可重发带 force_entry=true 的请求。" },
  { code: "TOO_LATE", group: "拒绝 (可覆盖)", level: "b-amber", force: "支持 force_entry:true", desc: "扫码晚于预订游玩日/窗口；传入 force_entry=true 可覆盖拒绝强制核销。" },
  { code: "ALREADY_REDEEMED", group: "严格拒绝", level: "b-rose", force: "不可覆盖", desc: "票码此前已完全核销，严禁再次放行。" },
  { code: "NOT_ACTIVE", group: "严格拒绝", level: "b-rose", force: "不可覆盖", desc: "当前早于产品全局可核销起始时间 product_valid_from。" },
  { code: "EXPIRED", group: "严格拒绝", level: "b-rose", force: "不可覆盖", desc: "已过截止日期 product_valid_till 或剩余倒计时 redeem_duration_remaining <= 0。" },
  { code: "CANCELLED", group: "严格拒绝", level: "b-rose", force: "不可覆盖", desc: "订单已被取消。" },
  { code: "DISABLED", group: "严格拒绝", level: "b-rose", force: "不可覆盖", desc: "票码被管理员禁用。" },
  { code: "REJECTED", group: "严格拒绝", level: "b-rose", force: "不可覆盖", desc: "由于运营/管理原因被系统拒绝。" },
  { code: "SUBSTITUTED", group: "严格拒绝", level: "b-rose", force: "不可覆盖", desc: "票码已被更换或替代（如改签/换票）。" },
  { code: "INSUFFICIENT_FUNDS", group: "严格拒绝", level: "b-rose", force: "不可覆盖", desc: "仅在 POST 核销充值卡/储值类产品时发生，余额不足以完成扣费。" }
];

const ERROR_CODES = {
  oauth: [
    { code: "invalid_request", http: "400", desc: "缺少必填参数、参数不受支持、重复参数或同时使用了多种认证方式。" },
    { code: "invalid_client", http: "400 / 401", desc: "客户端凭证无效或未知；使用 Authorization 头认证失败时必返 HTTP 401 与 WWW-Authenticate 头。" },
    { code: "invalid_grant", http: "400", desc: "授权凭证无效、过期、已撤销或签发给其他客户端。" },
    { code: "unauthorized_client", http: "400", desc: "该客户端未被授权使用 client_credentials 授权模式。" },
    { code: "unsupported_grant_type", http: "400", desc: "授权服务器不支持提交的 grant_type。" },
    { code: "invalid_scope", http: "400", desc: "请求的 scope 非法、未知或超出客户端获批范围。" }
  ],
  badReq: [
    { code: "INVALID_REQUEST", desc: "缺少必填参数、存在不支持字段/取值、重复传参、混用多种 Token 传递方式或报文格式错误。" },
    { code: "INVALID_CODE", desc: "请求的 passcode 不存在，或未绑定至当前供应商账号。" },
    { code: "INVALID_USER", desc: "提交的 user_id 不存在或未绑定至当前供应商账号（CITYCARD 产品必传 user_id）。" },
    { code: "INVALID_SUPPLIER", desc: "供应商身份与账号不匹配。" },
    { code: "INVALID_LOCATION", desc: "请求的 location_id 或核销地点校验非法。" },
    { code: "INVALID_ALTERNATIVE_REDEMPTION_TIME", desc: "传入的离线补录时间晚于当前时间或格式不符合 RFC 3339 规范。" }
  ]
};

const ENDPOINTS_DATA = [
  {
    id: "ep-token",
    method: "POST",
    path: "/oauth2/token",
    tag: "Authentication",
    title: "获取 OAuth2 访问令牌 (getToken)",
    auth: "HTTP Basic Auth (client_id:client_secret) + ApiKeyAuth (?key=)",
    summary: "使用发放的 client_id 与 client_secret 换取 JWT Bearer Access Token（client_credentials 模式）。文档明确要求本地缓存复用有效 Token，仅当过期后才重新获取，降低往返延迟。",
    reqHeaders: `POST https://test-api.prioticket.com/v3.2/supplier/oauth2/token HTTP/1.1
Authorization: Basic <Base64(urlencode(client_id):urlencode(client_secret))>
Content-Type: application/x-www-form-urlencoded`,
    bodyTitle: "请求体（Form 表单键值对，RFC 6749 规定严禁传 JSON）",
    reqBody: `grant_type=client_credentials&scope=https://www.prioticketapis.com/auth/supplier.redemption`,
    bodyNote: "OpenAPI 在此端点仅声明了 application/x-www-form-urlencoded，不能发 application/json。",
    reqSample: `grant_type=client_credentials`,
    resSample: `{
  "access_token": "eyJhbGciOiJIUzI1NiJ9.e30.XmNK3GpH3Ys_7wsYBfq4C3M6goz71I7dTgUkuIa5lyQ",
  "token_type": "Bearer",
  "expires_in": 3600,
  "scope": "https://www.prioticketapis.com/auth/supplier.redemption"
}`,
    params: [
      { name: "grant_type", pos: "form body", type: "string", req: "Yes", desc: "固定填 client_credentials。" },
      { name: "scope", pos: "form body", type: "string", req: "No", desc: "可选：https://www.prioticketapis.com/auth/supplier/redemption.status 或 .redeem" },
      { name: "Authorization", pos: "header", type: "string", req: "Yes", desc: "推荐 HTTP Basic 认证，不推荐将凭证直接放进 body。" }
    ],
    seq: {
      title: "POST /oauth2/token 认证取票时序图",
      subtitle: "Client Credentials 鉴权流",
      actors: ["供应商上位机 / 闸机后端", "Prio Auth Server (/oauth2/token)"],
      steps: [
        { from: 0, to: 1, label: "POST /oauth2/token (Basic Auth + grant_type=client_credentials)", type: "req" },
        { from: 1, to: 0, label: "返回 access_token (JWT, expires_in=3600s)", type: "res" },
        { from: 0, to: 0, label: "本地缓存 Token 至接近过期，避免每次扫码重复取码", type: "res" }
      ]
    }
  },
  {
    id: "ep-status",
    method: "GET",
    path: "/redemption/{passcode}",
    tag: "Redemption",
    title: "查询票码状态与详情 (getPasscodeStatus)",
    auth: "OAuth2 Bearer (scope: redemption.status)",
    summary: "在核销前后均可调用，纯只读获取当前 passcode 的状态（如 PENDING / ACTIVE / REDEEMED）、关联产品详情、有效时间窗口及剩余可用时长/次数，不改变核销次数。",
    reqHeaders: `GET https://test-api.prioticket.com/v3.2/supplier/redemption/3001460712961757 HTTP/1.1
Authorization: Bearer <access_token>`,
    bodyTitle: "请求体（HTTP / HTTPS GET 均无 Body，参数仅在 URL 路径）",
    reqBody: null,
    bodyNote: "HTTPS 仅增加了 TLS 加密隧道，协议规则与 HTTP GET 完全相同：规范未定义 requestBody，浏览器禁用 GET Body，网关/代理也会丢弃或报错 400。",
    reqSample: `GET /redemption/3001460712961757`,
    resSample: `{
  "api_version": "3.2",
  "data": {
    "passcode": {
      "passcode": "3001460712961757",
      "supplier_id": "145",
      "supplier_name": "Test Museum 2",
      "redeem_status": "PENDING",
      "redeem_type": "VOUCHER",
      "redeem_has_duration": true,
      "redeem_count": 0,
      "transaction_reference": "EXTERNAL_REFERENCE_123"
    }
  }
}`,
    params: [
      { name: "passcode", pos: "path", type: "string", req: "Yes", desc: "PrioTicket 分配给游客订单的唯一票码字符串（例：3001460712961757）。" }
    ],
    seq: {
      title: "GET /redemption/{passcode} 预检/状态查询时序图",
      subtitle: "只读不扣次",
      actors: ["验票设备 / 上位机", "PrioTicket API (/v3.2/supplier)"],
      steps: [
        { from: 0, to: 1, label: "GET /redemption/3001460712961757 + Bearer Token", type: "req" },
        { from: 1, to: 0, label: "200 OK 返回 PasscodeData (status=PENDING/ACTIVE/EXPIRED 等)", type: "res" }
      ]
    }
  },
  {
    id: "ep-redeem",
    method: "POST",
    path: "/redemption",
    tag: "Redemption",
    title: "扫码执行核销入园 (redeemPasscode)",
    auth: "OAuth2 Bearer (scope: redemption.redeem)",
    summary: "核心核销接口：支持 application/json; charset=utf-8 与 application/xml。游客扫码入闸时发起请求，若在有效游玩日且未超限，系统将其状态变更为 REDEEMED/CHARGED/CHECKED_IN 并返回完整交易详情；若为开启 redeem_has_duration 的通票，将在首次核销起开始倒计时。",
    reqHeaders: `POST https://test-api.prioticket.com/v3.2/supplier/redemption HTTP/1.1
Authorization: Bearer <access_token>
Content-Type: application/json; charset=utf-8`,
    bodyTitle: "纯 JSON 请求体（可直接一键复制作为 POST Body）",
    reqBody: `{
  "api_version": "3.2",
  "data": {
    "kind": "redemption",
    "redemption": {
      "passcode": "3001460712961757",
      "user_id": "3636322",
      "force_entry": false,
      "group_checkin": false,
      "transaction_reference": "GATE_A_20261202_0001",
      "location": { "location_id": "102345343" }
    }
  }
}`,
    bodyNote: "",
    reqSample: `passcode force_entry group_checkin`,
    resSample: `{
  "api_version": "3.2",
  "data": {
    "passcode": {
      "passcode": "3001460712961757",
      "redeem_status": "REDEEMED",
      "redeem_type": "VOUCHER",
      "redeem_count": 1,
      "redeem_date_time_first": "2026-12-02T17:55:00+08:00",
      "redeem_date_time_latest": "2026-12-02T17:55:00+08:00",
      "transaction_reference": "GATE_A_20261202_0001"
    }
  }
}`,
    params: [
      { name: "data.redemption.passcode", pos: "body", type: "string", req: "Yes", desc: "待核销的唯一票码。" },
      { name: "user_id", pos: "body", type: "string", req: "条件必填", desc: "收银员或闸机终端标识，redeem_type=CITYCARD 时强制必填。" },
      { name: "force_entry", pos: "body", type: "boolean", req: "No", desc: "默认 false；当遇到 TOO_EARLY 或 TOO_LATE 需人工破例放行时置为 true 重发（对其他失败态无效）。" },
      { name: "group_checkin", pos: "body", type: "boolean", req: "No", desc: "默认 false；true=单次扫码将同组所有人数一次全核销；false=逐人每次核销 1 位。" },
      { name: "transaction_reference", pos: "body", type: "string", req: "No", desc: "供应商侧生成的唯一交易流水号，Prio 会落库并原样回传以便对账。" },
      { name: "alternative_redemption_time", pos: "body", type: "string", req: "No", desc: "离线/补录核销专用真实时间（RFC 3339），只能等于或早于当前服务器时间。" },
      { name: "location", pos: "body", type: "Location", req: "No", desc: "包含 location_id (POS核销点ID) 或经纬度 latitude / longitude。" }
    ],
    seq: {
      title: "POST /redemption 正常核销与 TOO_EARLY 人工覆盖时序图",
      subtitle: "含例外放行逻辑",
      actors: ["闸机扫码端", "供应商业务网关", "PrioTicket /redemption"],
      steps: [
        { from: 0, to: 1, label: "上送扫码 passcode (如 3001460712961757)", type: "req" },
        { from: 1, to: 2, label: "POST /redemption (force_entry=false)", type: "req" },
        { from: 2, to: 1, label: "若有效：返回 REDEEMED/CHARGED -> 放行开门", type: "res" },
        { note: "异常处理：若返回 TOO_EARLY / TOO_LATE 且现场批准破例放行" },
        { from: 1, to: 2, label: "重发 POST /redemption (force_entry=true)", type: "warn" },
        { from: 2, to: 1, label: "忽略时间窗口限制返回 REDEEMED，完成入账", type: "res" }
      ]
    }
  }
];

const GLOSSARY_TERMS = [
  { id: "pt-supplier", term: "Supplier（供应商）", aliases: ["Supplier", "供应商"], cat: "核心业务", full: "实体景点 / 场馆 / 乐园运营商（履约与开门放行方）", desc: "PrioTicket 分销网络中的资产与实体闸机拥有方（如 Test Museum 2、Burj Khalifa）。不直接托管全渠道售票总账，而是作为现场检票端主动调用 Prio 的 Redemption API 验票销账并决定是否开闸。" },
  { id: "pt-distributor", term: "Distributor（分销商）", aliases: ["Distributor", "分销商"], cat: "核心业务", full: "OTA / 代理售票平台（用 Distributor API 买票）", desc: "面向终端游客卖票下单的上游代理渠道（使用同站 swagger.prioticket.com 中的 Distributor API V3.2~V3.8），卖出的电子票由游客带去 Supplier 门前闸机扫码核销。" },
  { id: "pt-passcode", term: "passcode", aliases: ["passcode", "票码"], cat: "核心业务", full: "PrioTicket 唯一凭证编码", desc: "由 PrioTicket 系统为订单生成并激活的唯一电子票码（常呈现为 QR 二维码或条形码，如 3001460712961757），是查状态与核销的核心入参。" },
  { id: "pt-redemption", term: "Redemption", aliases: ["Redemption", "核销"], cat: "核心业务", full: "Supplier Redemption Process（门票核销履约）", desc: "游客到达场馆扫码入园时，供应商向 Prio 发起核销扣减可用次数/启动时长倒计时，并成为双方月底财务对账与开票依据的核心操作。" },
  { id: "pt-oauth", term: "Client Credentials", aliases: ["Client Credentials", "client_credentials", "OAuth2"], cat: "认证与协议", full: "OAuth 2.0 客户端凭证模式", desc: "服务间（Machine-to-Machine）授权模式。供应商接入端携带 client_id 与 client_secret 经 Basic Auth 访问 /oauth2/token 获取有效期 3600 秒的 JWT，代表检票系统/机器身份而非单个游客。" },
  { id: "pt-jwt", term: "JWT / Bearer Token", aliases: ["JWT", "Bearer Token", "access_token"], cat: "认证与协议", full: "JSON Web Token（业务接口Bearer鉴权凭证）", desc: "POST /oauth2/token 返回的三段式 JWT（expires_in=3600s），供 GET/POST /redemption 使用。必须按“接入端机器/上位机服务”级缓存在本地至接近过期后再异步刷新，不可按游客请求现换，以防 RTT 翻倍拖慢过闸及触发 429 限流。" },
  { id: "pt-apikey", term: "ApiKeyAuth", aliases: ["ApiKeyAuth", "key"], cat: "认证与协议", full: "Query String API Key (?key=...)", desc: "OpenAPI securitySchemes 中定义的工程识别密钥，随 Query 参数传递用于标识接入项目或应用。" },
  { id: "pt-scope", term: "Scope", aliases: ["Scope", "scope", "redemption.status", "redemption.redeem"], cat: "认证与协议", full: "OAuth2 接口授权范围边界", desc: "V3.2 定义了只读查状态（redemption.status）与执行核销（redemption.redeem）两类精细化权限标识。" },
  { id: "pt-httpbody", term: "Form Body / HTTPS GET", aliases: ["x-www-form-urlencoded", "HTTPS GET", "HTTP GET", "requestBody"], cat: "认证与协议", full: "HTTP 请求体承载规则（HTTPS 与 HTTP 一致）", desc: "HTTPS 只是 HTTP 外加 TLS 加密层，不改变方法规则：OAuth2 换 Token 端点按规范仅接受 x-www-form-urlencoded 表单而非 JSON；GET 请求只走 URL Path/Query 传参，不应携带 JSON Body（浏览器报错、代理常丢弃或返回 400）。" },
  { id: "pt-rfc3339", term: "RFC 3339", aliases: ["RFC 3339", "时区偏移"], cat: "格式规范", full: "带有本地时区偏移的标准日期时间格式", desc: "PrioTicket 强约束：时间字符串必须体现活动举办地真实当地时间与 UTC 偏移（如迪拜 14:00 必须传 2016-05-12T14:00:00+04:00，换算成 +08:00 或 Z 均视为错误）。" },
  { id: "pt-iso4217", term: "ISO-4217", aliases: ["ISO-4217"], cat: "格式规范", full: "国际三位字母货币代码", desc: "如 EUR、USD、SGD、AED，用于 booking_currency 与 product_currency 字段。" },
  { id: "pt-iso639", term: "ISO-639-1", aliases: ["ISO-639-1"], cat: "格式规范", full: "国际两位字母语言代码", desc: "如 en、zh、nl，用于 booking_language 标识游客下单语言。" },
  { id: "pt-force", term: "force_entry", aliases: ["force_entry"], cat: "核心参数", full: "时间窗越界强制放行标志", desc: "仅对 TOO_EARLY 或 TOO_LATE 有效。当运营人员现场特批允许提前/延后入园时，重发置为 true 的核销请求；对 ALREADY_REDEEMED/EXPIRED/CANCELLED 等状态无效。" },
  { id: "pt-group", term: "group_checkin", aliases: ["group_checkin"], cat: "核心参数", full: "团体整单核销开关", desc: "true 表示单次扫码将团体票下所有成员一次全部核销；false（默认）表示单人扫码仅核销 1 个名额。" },
  { id: "pt-alttime", term: "alternative_redemption_time", aliases: ["alternative_redemption_time"], cat: "核心参数", full: "离线/补录真实核销时间戳", desc: "针对网络中断本地缓存离线扫码后的延时上报补录，传入的 RFC 3339 时间必须等于或早于当前系统时间，否则返回 INVALID_ALTERNATIVE_REDEMPTION_TIME。" },
  { id: "pt-txref", term: "transaction_reference", aliases: ["transaction_reference"], cat: "核心参数", full: "供应商侧外部交易流水号", desc: "由供应商业务端在核销请求中传入的幂等/对账参考号，将被持久化存储在 PrioTicket 数据库中并在响应体及账单中回传。" },
  { id: "pt-citycard", term: "CITYCARD", aliases: ["CITYCARD", "VOUCHER", "PASS", "LOYALTY"], cat: "票种与模型", full: "RedeemType 票种分类枚举", desc: "包含普通兑换券 VOUCHER、通票 PASS、城市通卡 CITYCARD（强制要求传 user_id 收银/终端ID）以及会员积分卡 LOYALTY。" },
  { id: "pt-duration", term: "redeem_has_duration", aliases: ["redeem_has_duration", "RedeemDurationDetails"], cat: "票种与模型", full: "固定时长倒计时通票标记", desc: "为 true 时表示该票自首次核销一刻（redeem_duration_start）开始计算可用秒数，过期后状态转为 EXPIRED 且 redeem_duration_remaining <= 0。" },
  { id: "pt-postpaid", term: "Postpaid / CHARGED", aliases: ["Postpaid", "CHARGED", "后付费"], cat: "票种与模型", full: "后付费门票首刷扣费状态", desc: "仅针对后付费模式门票，首次成功核销返回 CHARGED 表示完成扣费，之后同票再检票则返回 REDEEMED。" },
  { id: "pt-mirror", term: "Mirror API / OCTO", aliases: ["OCTO", "Mirror API"], cat: "生态衔接", full: "PrioTicket 镜像架构与开放旅游标准", desc: "除扫描 Prio 自有票码的 Redemption API 外，Prio 亦通过 Mirror API 对接景区自研票库，并在近年全面推荐供应商采用标准化 OCTO 规范。" },
  { id: "pt-egate", term: "eGate", aliases: ["eGate", "IPC", "EV"], cat: "生态衔接", full: "现场智能互锁闸机体系", desc: "与本项目笔记 01 对应的实体通道硬件：游客在闸机端扫码后，EV(33) 将码传给上位机 IPC(1)，IPC 调用本篇 PrioTicket API 完成线上真伪与有效期核验再放行。" }
];

const state = { view: "prereq", seqIdx: 0, epIdx: 0, modelPage: 0, query: "" };

function esc(s) { return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

function copyBoxText(btn) {
  const text = btn.parentElement.querySelector("pre").innerText;
  navigator.clipboard?.writeText(text).then(() => {
    const old = btn.textContent; btn.textContent = "已复制"; setTimeout(() => btn.textContent = old, 1200);
  });
}

function renderCode(txt) {
  return `<div class="code-box"><button type="button" class="copy-btn" onclick="copyBoxText(this)">复制</button><pre>${esc(txt)}</pre></div>`;
}

function renderSidebar() {
  const sections = [
    { num: "00", title: "前置概念与核销闭环", view: "prereq", items: [
      { label: "环境地址与核心格式规范", sub: "RFC 3339" },
      { label: "全流程时序图浏览器 (4张)", sub: "图1-图4" }
    ]},
    { num: "01", title: "接口层级详细手册", view: "endpoints", items: ENDPOINTS_DATA.map((e, i) => ({ label: `${e.method} ${e.path}`, epIdx: i })) },
    { num: "02", title: "状态决策与25个Schema", view: "models", items: [
      { label: "16种 redeem_status 矩阵", modelPage: 0 },
      { label: "25个 OpenAPI Schema 全解", modelPage: 1 },
      { label: "OAuth与BadRequest异常码", modelPage: 2 }
    ]},
    { num: "03", title: "与eGate闸机联动架构", view: "egate", items: [
      { label: "扫码验票-开门放行全链路", sub: "实战映射" }
    ]},
    { num: "04", title: "Wiki (UIDEQ) 附录", view: "wiki", items: [
      { label: "Confluence 阻塞事实与生态上下文", sub: "已并入" }
    ]}
  ];
  document.getElementById("sidebarTree").innerHTML = sections.map(s => `
    <div class="tree-l1" data-nav-view="${s.view}">
      <button class="tree-l1-btn ${s.view === state.view ? "active" : ""}" onclick="switchView('${s.view}')">
        <span class="tree-l1-left"><span class="tree-num">${s.num}</span><span>${esc(s.title)}</span></span>
        <span class="tree-caret">▾</span>
      </button>
      <div class="tree-l2-group">
        ${s.items.map(it => `<button class="tree-l3-link" onclick="jumpNav('${s.view}', ${it.epIdx ?? 'null'}, ${it.modelPage ?? 'null'})"><span>${esc(it.label)}</span>${it.sub ? `<span class="tree-pg">${esc(it.sub)}</span>` : ""}</button>`).join("")}
      </div>
    </div>
  `).join("");
}

function jumpNav(view, epIdx, modelPage) {
  if (epIdx !== null) state.epIdx = epIdx;
  if (modelPage !== null) state.modelPage = modelPage;
  switchView(view);
}

function switchView(view) {
  state.view = view;
  document.querySelectorAll(".view-tab").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  document.querySelectorAll(".view-panel").forEach(p => p.classList.toggle("active", p.id === "view-" + view));
  renderSidebar();
  if (view === "prereq") renderPrereq();
  if (view === "endpoints") renderEndpoints();
  if (view === "models") renderModels();
  if (view === "egate") renderEgate();
  if (view === "wiki") renderWiki();
}

function renderPrereq() {
  const el = document.getElementById("view-prereq");
  const seqSpecs = [
    { title: "图1 · 鉴权缓存与单张电子票扫码核销标准流", subtitle: "常规正向流程", actors: ["游客手机/扫码枪", "场馆上位机 (Supplier)", "Prio /oauth2/token", "Prio /redemption"], steps: [
      { from: 1, to: 2, label: "启动或Token将到期时：Basic Auth 申请 Bearer Token", type: "req" },
      { from: 2, to: 1, label: "返回 access_token (有效期3600s) 并本地缓存", type: "res" },
      { note: "进入日常游客检票核销" },
      { from: 0, to: 1, label: "扫描二维码 passcode (例: 3001460712961757)", type: "req" },
      { from: 1, to: 3, label: "POST /redemption (携带 Bearer + transaction_reference)", type: "req" },
      { from: 3, to: 1, label: "返回 REDEEMED / CHARGED / CHECKED_IN 详情", type: "res" },
      { from: 1, to: 0, label: "触发闸机开门并记录交易对账数据", type: "res" }
    ]},
    { title: "图2 · TOO_EARLY / TOO_LATE 时间越界与 force_entry 例外放行", subtitle: "人工特批机制", actors: ["扫码游客", "检票上位机", "Prio /redemption"], steps: [
      { from: 0, to: 1, label: "早于/晚于预订游玩日扫码", type: "req" },
      { from: 1, to: 2, label: "POST /redemption (force_entry=false)", type: "req" },
      { from: 2, to: 1, label: "拒绝核销：返回 redeem_status = TOO_EARLY / TOO_LATE", type: "err" },
      { note: "现场人工核实同意特批放行（若为 EXPIRED/ALREADY_REDEEMED 则不可覆盖）" },
      { from: 1, to: 2, label: "重发 POST /redemption (force_entry=true)", type: "warn" },
      { from: 2, to: 1, label: "覆盖日期校验并返回 REDEEMED，允许通行", type: "res" }
    ]},
    { title: "图3 · 团队套票检票（group_checkin=true vs false）", subtitle: "多人核销", actors: ["导游/团队成员", "检票端", "Prio /redemption"], steps: [
      { from: 0, to: 1, label: "场景A：团队整团一次入园，扫主码", type: "req" },
      { from: 1, to: 2, label: "POST /redemption (group_checkin=true)", type: "req" },
      { from: 2, to: 1, label: "全员名额一次性全部扣减并置 REDEEMED", type: "res" },
      { from: 0, to: 1, label: "场景B：散客/分批进出，逐人刷同一订单码", type: "req" },
      { from: 1, to: 2, label: "POST /redemption (group_checkin=false)", type: "req" },
      { from: 2, to: 1, label: "仅扣减1人次数，返回最新剩余次数", type: "res" }
    ]},
    { title: "图4 · 离线核销延时补录 (alternative_redemption_time)", subtitle: "弱网/断网容灾", actors: ["闸机离线本地队列", "业务补录任务", "Prio /redemption"], steps: [
      { from: 0, to: 0, label: "断网时记录真实扫码当地时间 (RFC 3339，如 2026-12-02T14:00:00+08:00)", type: "warn" },
      { from: 0, to: 1, label: "网络恢复后读取待补录清单", type: "req" },
      { from: 1, to: 2, label: "POST /redemption (传 alternative_redemption_time，不得晚于当前时间)", type: "req" },
      { from: 2, to: 1, label: "按补录发生时间完成入账，并返回 PasscodeData", type: "res" }
    ]}
  ];
  const curIdx = Math.max(0, Math.min(seqSpecs.length - 1, state.seqIdx));
  el.innerHTML = `
    <div class="hero-card">
      <div class="hero-eyebrow">PRIOTICKET SUPPLIER REDEMPTION API · OPENAPI 3.0.0</div>
      <h1 class="hero-title">PrioTicket Supplier API V3.2 (Preview) 工程全解笔记</h1>
      <p class="hero-desc">
        整理自官方 OpenAPI 定义 <code>supplier.json</code>（文档内版本标题为 Prioticket Redemption API v3.2），定义景点供应商（Supplier）闸机/验票端向 PrioTicket 发起 OAuth2 鉴权、状态查询与实时扫码核销的完整交互契约。
      </p>
      <div class="kpi-grid">
        <div class="kpi-box"><div class="kpi-label">API 环境基准地址</div><div class="kpi-val" style="font-size:12.5px;word-break:break-all;line-height:1.3">api.prioticket.com/v3.2/supplier</div><div class="kpi-sub">测试环境：test-api.prioticket.com</div></div>
        <div class="kpi-box"><div class="kpi-label">授权模式</div><div class="kpi-val">OAuth2 + Basic</div><div class="kpi-sub">Client Credentials 换取 JWT Bearer</div></div>
        <div class="kpi-box"><div class="kpi-label">接口与数据规模</div><div class="kpi-val">3 APIs · 25 Schemas</div><div class="kpi-sub">16 种核销状态 · JSON / XML 双支持</div></div>
        <div class="kpi-box"><div class="kpi-label">时间与格式铁律</div><div class="kpi-val">RFC 3339 当地时区</div><div class="kpi-sub">UTF-8 · ISO-4217 货币 · ISO-639-1 语言</div></div>
      </div>
    </div>

    <div class="seq-pager-bar">
      <div class="seq-pager-top">
        <div style="font-weight:800;font-size:13.5px">🔄 核心核销链路时序图分页浏览</div>
        <div style="display:flex;align-items:center;gap:6px">
          <button type="button" class="btn-icon" onclick="state.seqIdx=(state.seqIdx+3)%4; renderPrereq()">◀ 上一页</button>
          <span class="seq-counter">${curIdx + 1} / 4</span>
          <button type="button" class="btn-icon" onclick="state.seqIdx=(state.seqIdx+1)%4; renderPrereq()">下一页 ▶</button>
        </div>
      </div>
      <div class="seq-tabs">
        ${seqSpecs.map((s, i) => `<button type="button" class="seq-tab-btn ${i===curIdx?"active":""}" onclick="state.seqIdx=${i}; renderPrereq()">${esc(s.title.split(" · ")[0] + " · " + s.subtitle)}</button>`).join("")}
      </div>
    </div>
    ${renderSeqDiagram(seqSpecs[curIdx])}

    <div class="card" style="margin-top:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
        <h3 style="margin:0">PrioTicket Supplier 本质是什么？（生态定位 × 现场销账端 × 三套协议区别）</h3>
        <span class="badge b-green">Prioticket Redemption API</span>
      </div>
      <div class="grid-2">
        <div>
          <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary)">
            <li><strong>商业角色本质（谁是 Supplier？）</strong>：实际开门迎客的<strong>景点场馆/博物馆/游乐设施老板</strong>（如规范里的 <em>Test Museum 2</em>、<em>Burj Khalifa</em>），而非卖票的 OTA 代理平台。</li>
            <li><strong>技术通信本质（干什么用？）</strong>：PrioTicket 云端扮演“分销总账本与发码中心”，但云端没有物理闸机、不知道人究竟哪天入园；因此由场馆上位机做 <code>Initiator</code> 主动请求 <code>Receiver: Prio</code> <strong>问真伪、完成扣次销账并记录财务结算依据</strong>（所以官方完整标题直接叫 <em>Redemption API</em>）。</li>
          </ul>
        </div>
        <div class="tbl-wrap"><table>
          <thead><tr><th>PrioTicket 协议线</th><th>你扮演谁</th><th>核心动作与主动方</th></tr></thead>
          <tbody>
            <tr><td class="mono" style="font-weight:700">Distributor API</td><td>买票代理 / App</td><td>查库存价格并下单买票（你 → Prio）</td></tr>
            <tr><td class="mono" style="font-weight:700;color:var(--accent-blue)">Supplier API (本笔记)</td><td><strong>景区闸机端</strong></td><td><strong>扫 Prio 码入园时验票销账</strong>（你的上位机 → Prio）</td></tr>
            <tr><td class="mono" style="font-weight:700">Mirror API / OCTO</td><td>已有自研票库场馆</td><td>让 Prio 来问你余票与生码，或按标准双向同步（Prio ↔ 你）</td></tr>
          </tbody>
        </table></div>
      </div>
    </div>

    <div class="card" style="margin-top:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
        <h3 style="margin:0">JWT 鉴权原理、为什么禁止每次扫码现换、以及按机器缓存原则</h3>
        <span class="badge b-blue">OAuth2 + Bearer JWT</span>
      </div>
      <div class="grid-2">
        <div>
          <p style="font-size:13px;color:var(--text-secondary);margin:0 0 8px">
            <strong>1. 两步认证：业务接口确为 JWT 鉴权</strong><br/>
            先凭 <code>HTTP Basic Auth (client_id:client_secret)</code> + <code>?key=</code> 调用 <code>POST /oauth2/token</code>（<code>grant_type=client_credentials</code>），换取三段式 <strong>JWT</strong>（<code>token_type: "Bearer"</code>，默认寿命 <code>expires_in = 3600s</code>）；随后所有 <code>GET /redemption/{passcode}</code> 与 <code>POST /redemption</code> 均在请求头携带 <code>Authorization: Bearer &lt;JWT&gt;</code>。
          </p>
          <p style="font-size:13px;color:var(--text-secondary);margin:0">
            <strong>2. 为什么必须本地缓存，不能每次扫码都换一次？</strong>
          </p>
          <ul style="margin:4px 0 0;padding-left:18px;font-size:12.5px;color:var(--text-secondary)">
            <li><strong>防过闸延迟翻倍</strong>：扫码一次先取 Token 再核销等于 2 次跨公网往返，游客站在门前可能多等 1~2 秒引发重复扫码拥堵（规范明示 <em>to reduce roundtrips and overall latency</em>）。</li>
            <li><strong>防打爆触发 <code>HTTP 429</code></strong>：高人流每进一人都打一次认证接口极易撞上限流阈值，导致全园通道瘫痪。</li>
            <li><strong>支持无感续期</strong>：文档明确允许 <em>Multiple tokens can be active at once</em>，到期前后台异步换新覆盖即可零感切换。</li>
          </ul>
        </div>
        <div>
          <p style="font-size:13px;color:var(--text-secondary);margin:0 0 8px">
            <strong>3. 缓存粒度：按「机器 / 接入端服务」，绝非按「游客」</strong><br/>
            <code>client_credentials</code> 鉴权的是<strong>景区供应商上位机</strong>而非个人。同一台闸机进出成千上万名游客全部共用同一份后端 JWT，在请求体里另行区分业务维度：
          </p>
          <div class="tbl-wrap"><table>
            <thead><tr><th>区分维度</th><th>对应字段 / 机制</th></tr></thead>
            <tbody>
              <tr><td>哪个游客的门票</td><td><code>passcode</code>（单次扫码电子票号）</td></tr>
              <tr><td>哪台闸机/点位</td><td><code>user_id</code>（终端 ID）与 <code>location.location_id</code></td></tr>
              <tr><td>一机一网关部署</td><td>每台上位机进程各缓 1 份（多 Token 并存互不踢下线）</td></tr>
              <tr><td>多门集中后端部署</td><td>总控后端（或 Redis）统一缓存复用 1 份，请求效率最优</td></tr>
            </tbody>
          </table></div>
          <div class="callout callout-warn" style="margin:8px 0 0;font-size:12px">
            <strong>安全边界：</strong>JWT 拥有整个账号下的查询与核销权，严禁下发给游客手机前端或不可信客户端。
          </div>
        </div>
      </div>
    </div>

    <div class="card" style="margin-top:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
        <h3 style="margin:0">HTTP / HTTPS 请求体格式规范（为什么前 2 个接口不传 JSON？）</h3>
        <span class="badge b-slate">HTTP = 应用层规则 · TLS 不改变语法</span>
      </div>
      <div class="grid-2">
        <div>
          <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary)">
            <li><strong><code>HTTPS GET</code> 与 <code>HTTP GET</code> 规则完全一致</strong>：HTTPS 只是在 HTTP 外面套了 TLS 加密层，不会让 GET 变成可传 JSON Body 的方法。</li>
            <li><strong>为什么 GET 不应传 JSON Body？</strong>RFC 规范规定 GET 按 URL 定位资源、不定义 Body 语义；浏览器（<code>fetch</code>/<code>XHR</code>）会直接报错禁用，CDN/WAF 与多数网关常丢弃 GET Body 或返回 <code>400</code>，且 OpenAPI 的 <code>GET /redemption/{passcode}</code> 本身就没有 <code>requestBody</code>。</li>
          </ul>
        </div>
        <div class="tbl-wrap"><table>
          <thead><tr><th>接口</th><th>传参位置与格式</th><th>为何这样设计</th></tr></thead>
          <tbody>
            <tr><td class="mono">POST /oauth2/token</td><td><strong>Form 表单</strong>（<code>x-www-form-urlencoded</code>）</td><td>OAuth2 (RFC 6749) 规定，严禁发 JSON</td></tr>
            <tr><td class="mono">GET /redemption/{passcode}</td><td><strong>无 Body</strong>，仅 URL Path + Header</td><td>只读查状态，合法位置为 Path/Query/Header</td></tr>
            <tr><td class="mono" style="color:var(--accent-blue);font-weight:700">POST /redemption</td><td><strong>纯 JSON Body</strong>（亦支持 XML）</td><td>需携带多字段对象，Header 与 JSON 已在详情页拆分</td></tr>
          </tbody>
        </table></div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3 style="margin-top:0">三大通用规范与时间陷阱</h3>
        <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary)">
          <li><strong>字符与大小写</strong>：全量 UTF-8，<strong>所有字段名均严格区分大小写</strong>；未设置的可选字段在响应中省略不返回。</li>
          <li><strong>RFC 3339 必须传活动所在地时间</strong>：如迪拜 14:00 应传 <code>2016-05-12T14:00:00+04:00</code>；换算成 <code>+08:00</code> 或 <code>+00:00</code> 均会被判无效！</li>
          <li><strong>缺鉴权头的安全静默</strong>：若请求完全缺失合法认证，服务端按规范可能不附带详细错误码。</li>
        </ul>
      </div>
      <div class="card">
        <h3 style="margin-top:0">计费与对账闭环机制</h3>
        <ol style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary)">
          <li>游客下单后从 PrioTicket 或其分销商获得激活状态的 <code>passcode</code>；</li>
          <li>入场扫码发起核销请求，务必附带供应商本地 <code>transaction_reference</code> 流水号；</li>
          <li>通过后供应商入库凭证记录并放行入园；</li>
          <li>PrioTicket 按月向供应商发送交易明细报表与税务发票结算款项。</li>
        </ol>
      </div>
    </div>
  `;
  annotateGlossaryTerms(el);
}

function renderEndpoints() {
  const el = document.getElementById("view-endpoints");
  const q = state.query.trim().toLowerCase();
  const matched = ENDPOINTS_DATA.filter(ep => !q || (ep.method + ep.path + ep.title + ep.summary + ep.reqSample).toLowerCase().includes(q));
  const curIdx = Math.max(0, Math.min(ENDPOINTS_DATA.length - 1, state.epIdx));
  const list = q ? matched : [ENDPOINTS_DATA[curIdx]];

  el.innerHTML = `
    <div class="section-head" style="margin-top:0">
      <h2><span>Supplier API V3.2 全部端点层级解析</span> <span class="section-tag">3 ENDPOINTS</span></h2>
    </div>
    ${q ? "" : `
      <div class="seq-pager-bar">
        <div class="seq-pager-top">
          <div style="font-weight:800;font-size:13.5px">📡 接口详情分页浏览</div>
          <div style="display:flex;align-items:center;gap:6px">
            <button type="button" class="btn-icon" onclick="state.epIdx=(state.epIdx+2)%3; renderEndpoints()">◀ 上一接口</button>
            <span class="seq-counter">${curIdx + 1} / 3</span>
            <button type="button" class="btn-icon" onclick="state.epIdx=(state.epIdx+1)%3; renderEndpoints()">下一接口 ▶</button>
          </div>
        </div>
        <div class="seq-tabs">
          ${ENDPOINTS_DATA.map((e, i) => `<button type="button" class="seq-tab-btn ${i===curIdx?"active":""}" onclick="state.epIdx=${i}; renderEndpoints()">${e.method} ${e.path}</button>`).join("")}
        </div>
      </div>
    `}
    ${list.length ? list.map(ep => `
      <div class="cmd-card open">
        <div class="cmd-header" onclick="this.parentElement.classList.toggle('open')">
          <div class="cmd-title-left">
            <span class="badge ${ep.method === "GET" ? "b-blue" : "b-green"}">${ep.method}</span>
            <span class="cmd-name">${esc(ep.path)}</span>
            <span class="cmd-cn">${esc(ep.title)}</span>
          </div>
          <span class="badge b-slate">${esc(ep.auth)}</span>
        </div>
        <div class="cmd-body">
          <p style="font-size:13.5px;color:var(--text-secondary);margin:12px 0">${esc(ep.summary)}</p>
          ${renderSeqDiagram(ep.seq)}
          <div class="cmd-sub-title">请求参数清单</div>
          <div class="tbl-wrap"><table>
            <thead><tr><th>参数名</th><th>位置</th><th>类型</th><th>必填</th><th>说明</th></tr></thead>
            <tbody>${ep.params.map(p => `<tr><td class="mono" style="font-weight:700">${esc(p.name)}</td><td class="mono">${esc(p.pos)}</td><td class="mono">${esc(p.type)}</td><td>${esc(p.req)}</td><td>${esc(p.desc)}</td></tr>`).join("")}</tbody>
          </table></div>
          <div class="cmd-sub-title">请求目标与请求头 (URL &amp; Headers)</div>
          ${renderCode(ep.reqHeaders)}
          <div class="cmd-sub-title">${esc(ep.bodyTitle || "请求体 (Body)")}</div>
          ${ep.reqBody ? renderCode(ep.reqBody) : `<div class="callout callout-info" style="margin:6px 0">${esc(ep.bodyNote)}</div>`}
          ${ep.reqBody && ep.bodyNote ? `<div class="callout callout-warn" style="margin:6px 0">${esc(ep.bodyNote)}</div>` : ""}
          <div class="cmd-sub-title">HTTP 200 响应示例 (JSON)</div>
          ${renderCode(ep.resSample)}
        </div>
      </div>
    `).join("") : `<div class="card">未搜索到匹配的接口。</div>`}
  `;
  annotateGlossaryTerms(el);
}

function renderModels() {
  const el = document.getElementById("view-models");
  const q = state.query.trim().toLowerCase();
  const page = state.modelPage;

  const statusHtml = `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">
        <h3 style="margin:0">RedeemStatus 全部 16 种核销判定状态</h3>
        <span class="badge b-amber">仅 TOO_EARLY / TOO_LATE 支持 force_entry:true 覆盖</span>
      </div>
      <div class="tbl-wrap"><table>
        <thead><tr><th>状态枚举 (redeem_status)</th><th>处置类别</th><th>强制放行</th><th>业务语义与处理建议</th></tr></thead>
        <tbody>${REDEEM_STATUSES.filter(s => !q || (s.code + s.desc + s.group).toLowerCase().includes(q)).map(s => `
          <tr>
            <td class="mono" style="font-weight:700">${esc(s.code)}</td>
            <td><span class="badge ${s.level}">${esc(s.group)}</span></td>
            <td class="mono" style="font-size:12px">${esc(s.force)}</td>
            <td>${esc(s.desc)}</td>
          </tr>
        `).join("")}</tbody>
      </table></div>
    </div>`;

  const schemasFiltered = SCHEMAS_DATA.filter(s => !q || (s.name + s.desc + JSON.stringify(s.props)).toLowerCase().includes(q));
  const schemasHtml = schemasFiltered.map((s, idx) => `
    <div class="cmd-card ${q || idx < 3 ? "open" : ""}">
      <div class="cmd-header" onclick="this.parentElement.classList.toggle('open')">
        <div class="cmd-title-left">
          <span class="cmd-sec">#${idx + 1}</span>
          <span class="cmd-name">${esc(s.name)}</span>
          <span class="badge b-slate">${esc(s.type)}</span>
        </div>
        <span class="badge b-blue">${s.props.length ? s.props.length + " 字段" : (s.enum.length ? s.enum.length + " 枚举" : "模型")}</span>
      </div>
      <div class="cmd-body">
        ${s.desc ? `<p style="font-size:13px;color:var(--text-secondary);margin:10px 0">${esc(s.desc)}</p>` : ""}
        ${s.enum.length ? `<div class="callout callout-info"><strong>枚举值：</strong><span class="mono">${s.enum.map(esc).join(" | ")}</span></div>` : ""}
        ${s.props.length ? `<div class="tbl-wrap"><table>
          <thead><tr><th>字段名</th><th>类型</th><th>必填</th><th>示例</th><th>说明</th></tr></thead>
          <tbody>${s.props.map(p => `<tr>
            <td class="mono" style="font-weight:700">${esc(p.name)}</td>
            <td class="mono" style="font-size:12px">${esc(p.type)}</td>
            <td>${p.req ? '<span class="badge b-rose">Yes</span>' : 'No'}</td>
            <td class="mono" style="font-size:11.5px">${esc(p.example)}</td>
            <td>${esc(p.desc)}${p.enum.length ? ` <span class="mono">[${p.enum.join(", ")}]</span>` : ""}</td>
          </tr>`).join("")}</tbody>
        </table></div>` : ""}
      </div>
    </div>
  `).join("");

  const errorsHtml = `
    <div class="grid-2">
      <div class="card">
        <h3 style="margin-top:0">OAuth2 授权错误 (OAuthErrorCodes)</h3>
        <div class="tbl-wrap"><table>
          <thead><tr><th>error</th><th>HTTP</th><th>说明</th></tr></thead>
          <tbody>${ERROR_CODES.oauth.map(e => `<tr><td class="mono" style="font-weight:700;color:var(--accent-rose)">${esc(e.code)}</td><td class="mono">${esc(e.http)}</td><td>${esc(e.desc)}</td></tr>`).join("")}</tbody>
        </table></div>
      </div>
      <div class="card">
        <h3 style="margin-top:0">核销业务 Bad Request (BadRequestTypes)</h3>
        <div class="tbl-wrap"><table>
          <thead><tr><th>error</th><th>触发场景说明</th></tr></thead>
          <tbody>${ERROR_CODES.badReq.map(e => `<tr><td class="mono" style="font-weight:700;color:var(--accent-amber)">${esc(e.code)}</td><td>${esc(e.desc)}</td></tr>`).join("")}</tbody>
        </table></div>
      </div>
    </div>`;

  el.innerHTML = `
    <div class="section-head" style="margin-top:0">
      <h2><span>状态码决策矩阵 · 25个 OpenAPI 模型 · 错误体系</span> <span class="section-tag">MODELS</span></h2>
    </div>
    ${q ? "" : `
      <div class="seq-pager-bar">
        <div class="seq-pager-top">
          <div style="font-weight:800;font-size:13.5px">📦 数据模型与状态分页</div>
          <div style="display:flex;align-items:center;gap:6px">
            <button type="button" class="btn-icon" onclick="state.modelPage=(state.modelPage+2)%3; renderModels()">◀ 上一页</button>
            <span class="seq-counter">${page + 1} / 3</span>
            <button type="button" class="btn-icon" onclick="state.modelPage=(state.modelPage+1)%3; renderModels()">下一页 ▶</button>
          </div>
        </div>
        <div class="seq-tabs">
          <button type="button" class="seq-tab-btn ${page===0?"active":""}" onclick="state.modelPage=0; renderModels()">1. 16种核销状态判定表</button>
          <button type="button" class="seq-tab-btn ${page===1?"active":""}" onclick="state.modelPage=1; renderModels()">2. 全部 25 个 Schema 模型结构</button>
          <button type="button" class="seq-tab-btn ${page===2?"active":""}" onclick="state.modelPage=2; renderModels()">3. 异常码 (OAuth &amp; BadRequest)</button>
        </div>
      </div>
    `}
    ${q ? statusHtml + schemasHtml + errorsHtml : (page === 0 ? statusHtml : page === 1 ? schemasHtml : errorsHtml)}
  `;
  annotateGlossaryTerms(el);
}

function renderEgate() {
  const el = document.getElementById("view-egate");
  el.innerHTML = `
    <div class="section-head" style="margin-top:0">
      <h2><span>PrioTicket V3.2 与 eGate 智能闸机联调方案映射</span> <span class="section-tag">INTEGRATION</span></h2>
      <a class="btn-icon" href="./eGate业务与技术资料库笔记.html">📘 查看 eGate 协议详情 ↗</a>
    </div>
    ${renderSeqDiagram({
      title: "游客持 PrioTicket 门票二维码通过 eGate 双门互锁闸机全流程",
      subtitle: "TCP + HTTPS 双协议串联",
      actors: ["游客 / 闸机 QR 读头", "eGate 主控 EV(33)", "上位机业务后端 IPC(1)", "PrioTicket 云端 (/v3.2/supplier)"],
      steps: [
        { from: 0, to: 1, label: "扫描 PrioTicket 电子门票二维码 (passcode)", type: "req" },
        { from: 1, to: 2, label: "TCP :18002 上报 EVENT_QR_CODE (data.qr_code_content)", type: "req" },
        { from: 2, to: 3, label: "HTTPS POST /redemption (携带缓存 Bearer JWT + user_id + txRef)", type: "req" },
        { from: 3, to: 2, label: "返回 200 OK (redeem_status=REDEEMED / CHARGED / CHECKED_IN)", type: "res" },
        { from: 2, to: 1, label: "TCP 下发 OPEN_DOOR(door=1, status=1) + SET_LED_STATUS 绿灯", type: "res" },
        { from: 1, to: 0, label: "单门直接穿过关门复位；双门进核验区再由 B 门离开", type: "res" }
      ]
    })}
    <div class="grid-2">
      <div class="card">
        <h3 style="margin-top:0">工程集成必查清单</h3>
        <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary)">
          <li><strong>机器级 JWT 缓存器</strong>：由上位机接入端（单台网关或集中后端共享）缓存 3600s Bearer JWT，提前数分钟异步续期，全游客共用、严禁每次扫码现换或下发到不可信前端。</li>
          <li><strong>设备映射</strong>：将每条闸机通道编号写入 <code>user_id</code>（尤其遇到 <code>CITYCARD</code> 必填校验）与 <code>location.location_id</code>。</li>
          <li><strong>幂等流水追踪</strong>：用 <code>eGate</code> 信封的 <code>billno</code> 或拼接 <code>门号+时间戳</code> 填入 <code>transaction_reference</code>，方便双方对账定位。</li>
        </ul>
      </div>
      <div class="card">
        <h3 style="margin-top:0">防错与交互体验</h3>
        <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary)">
          <li>返回 <code>TOO_EARLY</code>/<code>TOO_LATE</code> 时切勿直接强制放行：由上位机 UI 弹出提示，待工作人员核实确认后再通过后台勾选 <code>force_entry=true</code> 重发。</li>
          <li>遇到 <code>ALREADY_REDEEMED</code> 或 <code>EXPIRED</code> 时，上位机下发 <code>SET_LED_STATUS</code> 红灯及 <code>PLAY_BUZZER</code> 告警音，严禁开门。</li>
        </ul>
      </div>
    </div>
  `;
  annotateGlossaryTerms(el);
}

const WIKI_STORAGE_KEY = "prioticket_wiki_uideq_imported_v1";

function renderWiki() {
  const el = document.getElementById("view-wiki");
  const saved = localStorage.getItem(WIKI_STORAGE_KEY) || "";
  el.innerHTML = `
    <div class="section-head" style="margin-top:0">
      <h2><span>Confluence Wiki (UIDEQ) 附录（原独立笔记已并入）</span> <span class="section-tag">MERGED</span></h2>
      <a class="btn-icon" target="_blank" rel="noopener" href="https://prioticket.atlassian.net/wiki/x/UIDEQ?atlOrigin=eyJpIjoiMGUyOWE3YmUwYmRkNDQ2NWJkZGI1MDBiODY3NjNjYjQiLCJwIjoiYyJ9">🌐 浏览器打开原链接 ↗</a>
    </div>
    <div class="card">
      <div class="callout callout-warn" style="margin-top:0">
        <strong>客观阻塞记录：</strong>目标短链 <code>/wiki/x/UIDEQ</code> 跳转至 <code>/wiki/pages/tinyurl.action?urlIdentifier=UIDEQ</code>，因 CloudFront 部署了 <code>AWS WAF</code> 挑战（返回 <code>HTTP 202</code> + <code>x-amzn-waf-action: challenge</code>），未由自动化工具求解或绕过。需在常规浏览器人工访问后手动导入。
      </div>
      <div class="grid-2" style="margin-top:12px">
        <div class="tbl-wrap"><table>
          <thead><tr><th>探测项</th><th>观测结果</th></tr></thead>
          <tbody>
            <tr><td class="mono" style="font-weight:700">短链标识</td><td class="mono">UIDEQ（Atlassian Confluence TinyURL）</td></tr>
            <tr><td class="mono" style="font-weight:700">状态与响应头</td><td class="mono">HTTP 202 · CloudFront · x-amzn-waf-action: challenge</td></tr>
            <tr><td class="mono" style="font-weight:700">正文可用度</td><td>待人工从浏览器粘贴或导入</td></tr>
          </tbody>
        </table></div>
        <div>
          <h3 style="margin-top:0">已从官方公开资源核实的生态上下文</h3>
          <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-secondary)">
            <li><strong>Supplier API V3.2</strong>（本手册前 4 页）：已无阻塞完整解析 OpenAPI 3.0.0（含 OAuth2、查状态、核销及 25 个 Schema）。</li>
            <li><strong>公开动向</strong>：PrioTicket 供应商连接侧主推标准化 <strong>OCTO</strong> 规范；分销商采用 Distributor API（Swagger 列表已到 V3.8），保留 Supplier Redemption V3.1 / V3.2 供现场设备核销。</li>
          </ul>
        </div>
      </div>
    </div>
    <div class="card">
      <h3 style="margin-top:0">离线正文粘贴与本地持久化（沿用原 localStorage 键，旧数据无缝保留）</h3>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;align-items:center">
        <input type="file" id="wikiFileInput" accept=".txt,.md,.html,.htm" style="font-size:12px" />
        <button type="button" class="btn-icon" onclick="saveWikiText()">💾 保存并预览</button>
        <button type="button" class="btn-icon" onclick="clearWikiText()">🗑 清空缓存</button>
      </div>
      <textarea id="wikiPasteBox" style="width:100%;min-height:130px;border-radius:8px;border:1px solid var(--border-strong);background:var(--bg-surface-alt);color:var(--text-primary);padding:10px;font-family:var(--font-sans);font-size:13px" placeholder="在这里粘贴从浏览器复制的 Wiki 页面正文...">${esc(saved)}</textarea>
      <div id="wikiPreviewBody" style="margin-top:10px;padding:10px;border:1px solid var(--border-subtle);border-radius:8px;background:var(--bg-surface-alt);font-size:13px;white-space:pre-wrap;color:var(--text-secondary)">${saved ? esc(saved) : "尚未导入任何本地正文。"}</div>
    </div>
  `;
  document.getElementById("wikiFileInput")?.addEventListener("change", e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = () => { document.getElementById("wikiPasteBox").value = r.result; saveWikiText(); };
    r.readAsText(file, "utf-8");
  });
  annotateGlossaryTerms(el);
}

function saveWikiText() {
  const val = document.getElementById("wikiPasteBox")?.value || "";
  localStorage.setItem(WIKI_STORAGE_KEY, val);
  const pv = document.getElementById("wikiPreviewBody");
  if (pv) pv.textContent = val || "尚未导入任何本地正文。";
}

function clearWikiText() {
  localStorage.removeItem(WIKI_STORAGE_KEY);
  const box = document.getElementById("wikiPasteBox");
  if (box) box.value = "";
  const pv = document.getElementById("wikiPreviewBody");
  if (pv) pv.textContent = "已清空缓存，尚未导入本地正文。";
}

function init() {
  renderSidebar();
  renderPrereq();
  initGlossarySystem(GLOSSARY_TERMS, ["核心业务", "认证与协议", "格式规范", "核心参数", "票种与模型", "生态衔接"]);

  document.querySelectorAll(".view-tab").forEach(b => b.addEventListener("click", () => switchView(b.dataset.view)));
  const searchEl = document.getElementById("globalSearch");
  searchEl.addEventListener("input", e => {
    state.query = e.target.value;
    document.getElementById("searchClear").classList.toggle("visible", !!state.query.trim());
    if (state.view === "endpoints") renderEndpoints();
    else if (state.view === "models") renderModels();
    else switchView("models");
  });
  document.getElementById("searchClear").addEventListener("click", () => { searchEl.value = ""; state.query = ""; document.getElementById("searchClear").classList.remove("visible"); switchView(state.view); });
  document.getElementById("themeToggle").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    document.getElementById("themeToggle").textContent = next === "dark" ? "☀ 浅色" : "🌙 主题";
  });
  const toggleSidebar = () => {
    if (window.innerWidth <= 980) document.getElementById("sidebar").classList.toggle("open");
    else {
      const collapsed = document.body.classList.toggle("sidebar-collapsed");
      document.getElementById("mobileMenuBtn").textContent = collapsed ? "☰ 展开目录" : "☰ 收起目录";
    }
  };
  document.getElementById("mobileMenuBtn").addEventListener("click", toggleSidebar);
  document.getElementById("sidebarInnerCloseBtn").addEventListener("click", toggleSidebar);
}

init();

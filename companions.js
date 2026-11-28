const syncCompanions = (() => {
  const page = document.querySelector("#companions");
  const joinForm = page.querySelector("#companionsJoin");
  const joinButton = joinForm.querySelector("button");
  const controls = page.querySelector("#companionsControls");
  const nickname = page.querySelector("#companionsNickname");
  const shareButton = page.querySelector("#companionsShare");
  const shareState = page.querySelector("#companionsShareState");
  const leaveButton = page.querySelector("#companionsLeave");
  const feedback = page.querySelector("#companionsFeedback");
  const mapElement = page.querySelector("#companionsMap");
  const mapState = page.querySelector("#companionsMapState");
  const fitButton = page.querySelector("#companionsFit");
  const empty = page.querySelector("#companionsEmpty");
  const memberList = page.querySelector("#companionsMembers");
  const memberKey = "winter-journal:companion-member:public";
  const sharingKey = "winter-journal:companion-share:public";
  const colors = ["#3d6884", "#8a586f", "#4c7068", "#865c37", "#5e638c"];
  const pollInterval = 15_000;
  const updateInterval = 20_000;
  const staleAfter = 120_000;
  const removeAfter = 300_000;
  const messages = {
    invalid_nickname: "昵称请输入 1–24 个字符。",
    not_joined: "昵称已失效，请重新设置。",
    public_confirmation_required: "请刷新同行地图，再开启公开共享。",
    unconfigured: "同行地图的共享服务尚未配置。",
    unavailable: "暂时连不上位置共享服务，请稍后重试。"
  };
  let member = load("localStorage", memberKey);
  let sharing = load("sessionStorage", sharingKey);
  if (sharing?.memberId !== member?.id) sharing = null;
  let active = false;
  let pageUnloaded = false;
  let busy = false;
  let listTimer, positionTimer;
  let listRun = 0;
  let positionRun = 0;
  let positions = [];
  let leaflet, map, tiles, mapLoader;
  let centered = false;
  const markers = new Map();

  function load(storage, key) {
    try { return JSON.parse(window[storage].getItem(key)); }
    catch { return null; }
  }

  function save(storage, key, value) {
    try {
      if (value) window[storage].setItem(key, JSON.stringify(value));
      else window[storage].removeItem(key);
    } catch {}
  }

  function setSharing(value) {
    sharing = value;
    save("sessionStorage", sharingKey, value);
    updateControls();
  }

  function setMember(value, persist = true) {
    member = value;
    if (persist) save("localStorage", memberKey, value);
    setSharing(null);
    renderPositions();
    schedulePosition();
    refreshList();
  }

  function showMessage(message) {
    feedback.textContent = message;
    feedback.hidden = !message;
  }

  function updateControls() {
    joinForm.hidden = Boolean(member);
    controls.hidden = !member;
    nickname.textContent = member?.nickname ?? "";
    joinButton.disabled = shareButton.disabled = leaveButton.disabled = busy;
    shareButton.dataset.sharing = String(Boolean(sharing));
    shareButton.textContent = sharing?.paused ? "重试停止" : sharing ? "停止共享" : "公开共享我的位置";
    shareState.textContent = sharing?.paused ? "位置上报已暂停" : sharing ? "位置共享中" : "位置共享已关闭";
  }

  async function request(action, details = {}, currentMember = member) {
    const response = await fetch("./api/companions", {
      method: action ? "POST" : "GET",
      headers: {
        ...(action && { "Content-Type": "application/json" }),
        ...(action && currentMember && { Authorization: "Bearer " + currentMember.token })
      },
      ...(action && { body: JSON.stringify({ action, ...details }) }),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }

  function report(error) {
    if (error.message === "not_joined") setMember(null);
    showMessage(messages[error.message] ?? messages.unavailable);
  }

  function loadMap() {
    if (map) {
      map.invalidateSize({ pan: false });
      return;
    }
    if (mapLoader) return;
    mapState.hidden = false;
    mapState.textContent = "正在载入地图…";
    const script = document.createElement("script");
    script.src = "./assets/leaflet-1.9.4.js";
    mapLoader = script;
    script.addEventListener("load", () => {
      leaflet = window.L;
      map = leaflet.map(mapElement, { scrollWheelZoom: false, attributionControl: false, zoomControl: false });
      leaflet.control.zoom({ zoomInTitle: "放大", zoomOutTitle: "缩小" }).addTo(map);
      leaflet.control.attribution({ prefix: false }).addTo(map);
      map.setView([35.39, 139.43], 9);
      tiles = leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
        maxZoom: 19
      });
      tiles.on("tileload", () => { mapState.hidden = true; });
      tiles.on("tileerror", () => {
        if (!mapState.hidden) mapState.textContent = "底图暂时无法载入";
      });
      if (active) tiles.addTo(map);
      renderPositions();
    }, { once: true });
    script.addEventListener("error", () => {
      script.remove();
      mapLoader = null;
      mapState.textContent = "地图暂时无法载入";
    }, { once: true });
    document.head.append(script);
  }

  function avatar(position) {
    const badge = document.createElement("span");
    badge.className = "companions-avatar";
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = Array.from(position.nickname)[0];
    badge.style.setProperty("--avatar-color", colors[parseInt(position.id.slice(0, 2), 16) % colors.length]);
    badge.dataset.stale = String(Date.now() - position.updatedAt >= staleAfter);
    return badge;
  }

  function recency(position) {
    const minutes = Math.max(0, Math.floor((Date.now() - position.updatedAt) / 60_000));
    return minutes === 0 ? "刚刚" : minutes + " 分钟前";
  }

  function fitPositions() {
    if (map && positions.length > 0) {
      map.fitBounds(positions.map(({ latitude, longitude }) => [latitude, longitude]), {
        padding: [36, 36],
        maxZoom: 15,
        animate: false
      });
      centered = true;
    }
  }

  function renderMarkers() {
    if (!map) return;
    const visible = new Set();
    for (const position of positions) {
      const point = [position.latitude, position.longitude];
      let marker = markers.get(position.id);
      if (!marker) {
        const label = document.createElement("span");
        label.textContent = position.nickname;
        const icon = leaflet.divIcon({
          className: "companions-marker", html: avatar(position),
          iconSize: [34, 34], iconAnchor: [17, 17]
        });
        marker = leaflet.marker(point, { icon, title: position.nickname })
          .bindTooltip(label, { className: "companions-member-label", direction: "top", offset: [0, -16], permanent: true })
          .addTo(map);
        markers.set(position.id, marker);
      }
      marker.setLatLng(point);
      const badge = marker.getElement()?.firstElementChild;
      if (badge) badge.dataset.stale = String(Date.now() - position.updatedAt >= staleAfter);
      visible.add(position.id);
    }
    for (const [id, marker] of markers) {
      if (visible.has(id)) continue;
      marker.remove();
      markers.delete(id);
    }
    if (active && !centered) fitPositions();
  }

  function renderPositions(error = "") {
    positions = positions.filter((position) => Date.now() - position.updatedAt < removeAfter);
    fitButton.hidden = !map || !positions.length;
    empty.hidden = !error && positions.length > 0;
    empty.textContent = error || "还没有人共享位置。";
    memberList.replaceChildren(...positions.map((position) => {
      const row = document.createElement("li");
      const button = document.createElement("button");
      const name = document.createElement("strong");
      const time = document.createElement("small");
      button.type = "button";
      button.className = "companions-member";
      button.disabled = !map;
      name.textContent = position.nickname + (position.id === member?.id ? "（我）" : "");
      time.textContent = recency(position);
      button.append(avatar(position), name, time);
      button.addEventListener("click", () => {
        const marker = markers.get(position.id);
        if (!marker) return;
        map.setView(marker.getLatLng(), Math.max(15, map.getZoom()), { animate: false });
        marker.openTooltip();
        mapElement.scrollIntoView({ block: "nearest" });
      });
      row.append(button);
      return row;
    }));
    renderMarkers();
  }

  async function refreshList() {
    clearTimeout(listTimer);
    const run = ++listRun;
    if (!active) return;
    try {
      const result = await request();
      if (run !== listRun) return;
      positions = result.positions;
      renderPositions();
    } catch (error) {
      if (run !== listRun) return;
      renderPositions(messages[error.message] ?? "暂时无法刷新位置。");
    } finally {
      if (run === listRun) listTimer = setTimeout(refreshList, pollInterval);
    }
  }

  function schedulePosition(delay = 0) {
    clearTimeout(positionTimer);
    const run = ++positionRun;
    if (sharing && sharing.until <= Date.now()) setSharing(null);
    if (active && member && sharing && !sharing.paused) {
      positionTimer = setTimeout(() => publishPosition(run), delay);
    }
  }

  async function publishPosition(run) {
    if (!active || document.hidden || run !== positionRun) return;
    const current = sharing;
    if (current.until <= Date.now()) {
      setSharing(null);
      return;
    }
    try {
      const { coords } = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, maximumAge: 0, timeout: 9_000 });
      });
      if (!active || document.hidden || run !== positionRun) return;
      const { latitude, longitude, accuracy } = coords;
      const result = await request("update", { share: current.share, latitude, longitude, accuracy });
      if (run !== positionRun) return;
      showMessage("");
      positions = [result.position, ...positions.filter((position) => position.id !== member.id)];
      renderPositions();
    } catch (error) {
      if (run !== positionRun) return;
      if (error.code === 1) {
        await perform(async () => {
          await stopSharing();
          if (!sharing) showMessage("未获得定位权限，可以在浏览器设置里允许后重试。");
        });
      } else if (error.message === "sharing_ended") {
        setSharing(null);
        showMessage("这次共享已结束，可以重新开启。");
      } else if (error.code === 2 || error.code === 3) {
        showMessage("暂时无法定位，地图保持打开时会重试。");
      } else {
        report(error);
      }
    } finally {
      if (run === positionRun) schedulePosition(updateInterval);
    }
  }

  async function stopSharing() {
    const currentMember = member;
    setSharing({ ...sharing, paused: true });
    schedulePosition();
    try {
      await request("stop", { share: sharing.share });
      if (member !== currentMember) return;
      setSharing(null);
      positions = positions.filter((position) => position.id !== member.id);
      renderPositions();
      refreshList();
    } catch (error) {
      report(error);
    }
  }

  async function perform(action) {
    if (busy) return;
    busy = true;
    showMessage("");
    updateControls();
    try { await action(); }
    catch (error) { report(error); }
    finally {
      busy = false;
      updateControls();
    }
  }

  joinForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(joinForm);
    void perform(async () => {
      setMember(await request("join", { nickname: data.get("nickname") }, null));
      joinForm.reset();
    });
  });

  shareButton.addEventListener("click", () => void perform(async () => {
    if (sharing) {
      await stopSharing();
      return;
    }
    if (!navigator.geolocation) {
      showMessage("当前浏览器无法定位，请通过 HTTPS 打开同行地图。");
      return;
    }
    const currentMember = member;
    const session = await request("start", { visibility: "public" });
    if (member !== currentMember) return;
    setSharing({ ...session, memberId: member.id });
    schedulePosition();
  }));

  leaveButton.addEventListener("click", () => void perform(async () => {
    const departingMember = member;
    if (sharing) setSharing({ ...sharing, paused: true });
    schedulePosition();
    await request("leave");
    if (member !== departingMember) return;
    positions = positions.filter((position) => position.id !== departingMember.id);
    setMember(null);
  }));

  fitButton.addEventListener("click", fitPositions);

  function sync() {
    const visible = !page.hidden && !document.hidden && !pageUnloaded;
    if (active === visible) return;
    active = visible;
    if (active) {
      loadMap();
      tiles?.addTo(map);
    } else {
      tiles?.remove();
    }
    refreshList();
    schedulePosition();
  }

  document.addEventListener("visibilitychange", sync);
  window.addEventListener("storage", (event) => {
    if (event.key !== memberKey) return;
    const saved = load("localStorage", memberKey);
    if (saved?.id !== member?.id) setMember(saved, false);
  });
  window.addEventListener("pagehide", () => { pageUnloaded = true; sync(); });
  window.addEventListener("pageshow", () => { pageUnloaded = false; sync(); });
  window.addEventListener("online", () => {
    if (!active) return;
    loadMap();
    refreshList();
    schedulePosition();
  });
  updateControls();
  return sync;
})();

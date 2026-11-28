const syncCompanions = (() => {
  const page = document.querySelector("#companions");
  const profileView = page.querySelector("#companionsProfile");
  const form = page.querySelector("#companionsJoin");
  const shareButton = page.querySelector("#companionsShare");
  const stopButton = page.querySelector("#companionsStop");
  const profileFeedback = page.querySelector("#companionsFeedback");
  const mapFeedback = page.querySelector("#companionsMapFeedback");
  const mapView = page.querySelector("#companionsMapView");
  const mapElement = page.querySelector("#companionsMap");
  const mapState = page.querySelector("#companionsMapState");
  const centerButton = page.querySelector("#companionsCenter");
  const fitButton = page.querySelector("#companionsFit");
  const roster = page.querySelector(".companions-roster");
  const count = page.querySelector("#companionsCount");
  const empty = page.querySelector("#companionsEmpty");
  const memberList = page.querySelector("#companionsMembers");
  const memberKey = "winter-journal:companion-member:public";
  const profileKey = "winter-journal:companion-profile";
  const avatars = ["blue", "peach", "mint"];
  const pollInterval = 15_000;
  const updateInterval = 20_000;
  const staleAfter = 120_000;
  const removeAfter = 300_000;
  const messages = {
    invalid_nickname: "昵称请输入 1–24 个字符。",
    invalid_avatar: "请选择一个头像。",
    not_joined: "共享身份已失效，请重新开启共享。",
    public_confirmation_required: "请刷新同行地图，再开启共享。",
    unconfigured: "同行地图的共享服务尚未配置。",
    unavailable: "暂时连不上位置共享服务，请稍后重试。"
  };
  let member = load(memberKey);
  let sharing = null;
  let active = false;
  let pageUnloaded = false;
  let busy = false;
  let tabVersion = 0;
  let listTimer, positionTimer;
  let listRun = 0;
  let positionRun = 0;
  let positions = [];
  let ownPosition;
  let leaflet, map, tiles, mapLoader;
  let centered = false;
  const markers = new Map();

  function load(key) {
    try { return JSON.parse(localStorage.getItem(key)); }
    catch { return null; }
  }

  function save(key, value) {
    try {
      if (value) localStorage.setItem(key, JSON.stringify(value));
      else localStorage.removeItem(key);
    } catch {}
  }

  function fillProfile(profile) {
    form.elements.nickname.value = profile?.nickname ?? "";
    form.elements.avatar.value = profile?.avatar ?? "";
  }

  function showMessage(message) {
    const feedback = mapView.hidden ? profileFeedback : mapFeedback;
    feedback.textContent = message;
    feedback.hidden = !message;
  }

  function setMapView(open) {
    if (open === !mapView.hidden) return;
    showMessage("");
    mapView.hidden = !open;
    profileView.hidden = open;
    if (open) {
      positions = [];
      ownPosition = null;
      centered = false;
      renderPositions("正在读取成员位置…");
      roster.querySelector("summary").focus({ preventScroll: true });
    } else {
      roster.open = false;
      if (!page.hidden) profileView.querySelector("h1").focus({ preventScroll: true });
    }
    sync();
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
    if (error.message === "not_joined") {
      member = null;
      sharing = null;
      save(memberKey, null);
      setMapView(false);
    }
    showMessage(messages[error.message] ?? messages.unavailable);
  }

  function loadMap() {
    if (map) {
      map.invalidateSize({ pan: false });
      renderPositions();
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
    const image = document.createElement("img");
    image.className = "companions-avatar";
    image.alt = "";
    const color = avatars.includes(position.avatar) ? position.avatar : "blue";
    image.src = "./assets/lucky-map-" + color + ".jpg";
    image.dataset.stale = String(Date.now() - position.updatedAt >= staleAfter);
    return image;
  }

  function recency(position) {
    const minutes = Math.max(0, Math.floor((Date.now() - position.updatedAt) / 60_000));
    return minutes === 0 ? "刚刚" : minutes + " 分钟前";
  }

  function centerOn(position) {
    if (!map || !position) return;
    centered = true;
    map.setView([position.latitude, position.longitude], Math.max(15, map.getZoom()), { animate: false });
  }

  function fitPositions() {
    if (!map || !positions.length) return;
    roster.open = false;
    centered = true;
    map.fitBounds(positions.map(({ latitude, longitude }) => [latitude, longitude]), {
      paddingTopLeft: [48, 90],
      paddingBottomRight: [72, 97],
      maxZoom: 15,
      animate: false
    });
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
    if (active && !centered) centerOn(ownPosition);
  }

  function renderPositions(error = "") {
    positions = positions.filter((position) => Date.now() - position.updatedAt < removeAfter);
    ownPosition = positions.find((position) => position.id === member?.id);
    centerButton.disabled = !map || !ownPosition;
    fitButton.disabled = !map || !positions.length;
    count.textContent = positions.length + " 人";
    empty.hidden = !error && positions.length > 0;
    empty.textContent = error || "还没有人共享位置。";
    const focusedId = memberList.contains(document.activeElement) ? document.activeElement.dataset.id : null;
    memberList.replaceChildren(...positions.map((position) => {
      const row = document.createElement("li");
      const button = document.createElement("button");
      const name = document.createElement("strong");
      const time = document.createElement("small");
      button.type = "button";
      button.className = "companions-member";
      button.dataset.id = position.id;
      button.disabled = !map;
      name.textContent = position.nickname + (position.id === member?.id ? "（我）" : "");
      time.textContent = recency(position);
      button.append(avatar(position), name, time);
      button.addEventListener("click", () => {
        roster.open = false;
        roster.querySelector("summary").focus({ preventScroll: true });
        centerOn(position);
      });
      row.append(button);
      return row;
    }));
    if (focusedId) {
      const row = [...memberList.children].find((item) => item.firstChild.dataset.id === focusedId);
      (row?.firstChild ?? roster.querySelector("summary")).focus({ preventScroll: true });
    }
    renderMarkers();
  }

  async function refreshList() {
    clearTimeout(listTimer);
    const run = ++listRun;
    if (!active) return;
    const previousOwnPosition = ownPosition;
    try {
      const result = await request();
      if (run !== listRun) return;
      positions = result.positions;
      if (ownPosition && ownPosition !== previousOwnPosition) {
        positions = [ownPosition, ...positions.filter((position) => position.id !== member.id)];
      }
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
    if (!active || !sharing) return;
    const remaining = sharing.until - Date.now();
    positionTimer = setTimeout(() => publishPosition(run), Math.max(0, Math.min(delay, remaining)));
  }

  async function publishPosition(run) {
    if (!active || document.hidden || run !== positionRun) return;
    const current = sharing;
    if (current.until <= Date.now()) {
      sharing = null;
      setMapView(false);
      showMessage("这次共享已结束，可以重新开启。");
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
          showMessage("未获得定位权限，可以在浏览器设置里允许后重试。");
        });
      } else if (error.message === "sharing_ended") {
        sharing = null;
        setMapView(false);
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
    const current = sharing;
    sharing = null;
    setMapView(false);
    if (!current) return;
    try {
      await request("stop", { share: current.share });
    } catch (error) {
      if (error.message === "not_joined") {
        member = null;
        save(memberKey, null);
      }
      showMessage("位置更新已停止。网络未确认撤回，最后一次位置最多保留 5 分钟。");
    }
  }

  async function perform(action) {
    if (busy) return;
    busy = true;
    shareButton.disabled = stopButton.disabled = true;
    showMessage("");
    try { await action(); }
    catch (error) { report(error); }
    finally {
      busy = false;
      shareButton.disabled = stopButton.disabled = false;
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const version = tabVersion;
    const values = new FormData(form);
    const profile = { nickname: values.get("nickname").trim(), avatar: values.get("avatar") };
    if (!profile.nickname) {
      showMessage(messages.invalid_nickname);
      return;
    }
    save(profileKey, profile);
    void perform(async () => {
      if (!navigator.geolocation) {
        showMessage("当前浏览器无法定位，请通过 HTTPS 打开同行地图。");
        return;
      }

      const previous = member;
      if (!previous || previous.until <= Date.now() ||
          previous.nickname !== profile.nickname || previous.avatar !== profile.avatar) {
        const next = await request("join", profile, null);
        if (previous?.until > Date.now()) {
          await request("leave", {}, previous);
        }
        member = next;
        save(memberKey, next);
      }

      if (page.hidden || version !== tabVersion) return;
      const session = await request("start", { visibility: "public" });
      sharing = session;
      if (page.hidden || version !== tabVersion) {
        await stopSharing();
        return;
      }
      setMapView(true);
    });
  });

  stopButton.addEventListener("click", () => void perform(stopSharing));
  centerButton.addEventListener("click", () => {
    roster.open = false;
    centerOn(ownPosition);
  });
  fitButton.addEventListener("click", fitPositions);

  function sync() {
    if (page.hidden) {
      tabVersion++;
      if (!mapView.hidden) void perform(stopSharing);
    }

    const visible = !page.hidden && !mapView.hidden && !document.hidden && !pageUnloaded;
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
    if (event.key === profileKey && mapView.hidden && !busy) fillProfile(load(profileKey));
    if (event.key === memberKey && mapView.hidden && !busy) member = load(memberKey);
  });
  window.addEventListener("pagehide", () => { pageUnloaded = true; sync(); });
  window.addEventListener("pageshow", () => { pageUnloaded = false; sync(); });
  window.addEventListener("online", () => {
    if (!active) return;
    loadMap();
    refreshList();
    schedulePosition();
  });
  fillProfile(load(profileKey) ?? member);
  return sync;
})();

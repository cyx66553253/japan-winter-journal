const storageKey = "winter-journal-v1";
const checkboxes = [...document.querySelectorAll("[data-check]")];
const dialog = document.querySelector("#planDialog");
const form = document.querySelector("#planForm");
const placeInput = document.querySelector("#placeInput");
const dateInput = document.querySelector("#dateInput");
const noteInput = document.querySelector("#noteInput");
const planList = document.querySelector("#planList");
const emptyState = document.querySelector("#emptyState");
const toast = document.querySelector("#toast");
let toastTimer;
let installPrompt;

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    return {
      plans: Array.isArray(saved.plans) ? saved.plans : [],
      checks: saved.checks && typeof saved.checks === "object" ? saved.checks : {}
    };
  } catch {
    return { plans: [], checks: {} };
  }
}

let state = readState();

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}

function formatDate(dateValue) {
  if (!dateValue) return { top: "待定", bottom: "日期" };
  const date = new Date(dateValue + "T00:00:00");
  if (Number.isNaN(date.getTime())) return { top: "待定", bottom: "日期" };
  return {
    top: new Intl.DateTimeFormat("zh-CN", { month: "short" }).format(date),
    bottom: new Intl.DateTimeFormat("zh-CN", { day: "numeric" }).format(date)
  };
}

function renderPlans() {
  planList.replaceChildren();
  emptyState.hidden = state.plans.length > 0;
  state.plans.forEach((plan) => {
    const card = document.createElement("article");
    card.className = "plan-card";
    const date = formatDate(plan.date);
    const dateBox = document.createElement("div");
    dateBox.className = "plan-date";
    dateBox.innerHTML = "<span>" + date.top + "</span><strong>" + date.bottom + "</strong>";
    const details = document.createElement("div");
    details.className = "plan-details";
    const title = document.createElement("strong");
    title.textContent = plan.place;
    details.append(title);
    if (plan.note) {
      const note = document.createElement("p");
      note.textContent = plan.note;
      details.append(note);
    }
    const remove = document.createElement("button");
    remove.className = "delete-plan";
    remove.type = "button";
    remove.setAttribute("aria-label", "删除 " + plan.place);
    remove.textContent = "×";
    remove.addEventListener("click", () => {
      state.plans = state.plans.filter((item) => item.id !== plan.id);
      saveState();
      render();
      showToast("已从行程中移除");
    });
    card.append(dateBox, details, remove);
    planList.append(card);
  });
  document.querySelector("#planCount").textContent = String(state.plans.length);
}

function renderChecks() {
  let checked = 0;
  checkboxes.forEach((checkbox) => {
    checkbox.checked = Boolean(state.checks[checkbox.dataset.check]);
    if (checkbox.checked) checked += 1;
  });
  document.querySelector("#checkCount").innerHTML = checked + '<span class="stat-total"> / 5</span>';
  document.querySelector("#checkProgress").style.width = (checked / checkboxes.length * 100) + "%";
  document.querySelector("#listCountLabel").textContent = checked + " / " + checkboxes.length + " 完成";
}

function render() {
  renderPlans();
  renderChecks();
}

function openDialog() {
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
  setTimeout(() => placeInput.focus(), 30);
}

["#addPlanTop", "#addPlanInline", "#addPlanEmpty"].forEach((selector) => {
  document.querySelector(selector).addEventListener("click", openDialog);
});

document.querySelector("#closeDialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const place = placeInput.value.trim();
  if (!place) return;
  state.plans.unshift({
    id: (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()),
    place,
    date: dateInput.value,
    note: noteInput.value.trim()
  });
  saveState();
  render();
  form.reset();
  dialog.close();
  showToast("已保存到你的行程");
});

checkboxes.forEach((checkbox) => {
  checkbox.addEventListener("change", () => {
    state.checks[checkbox.dataset.check] = checkbox.checked;
    saveState();
    renderChecks();
  });
});

document.querySelectorAll(".nav-item").forEach((item) => {
  item.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((nav) => nav.classList.remove("active"));
    item.classList.add("active");
  });
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  document.querySelector("#installBtn").hidden = false;
});

document.querySelector("#installBtn").addEventListener("click", async () => {
  if (!installPrompt) {
    showToast("可通过浏览器菜单选择“添加到主屏幕”");
    return;
  }
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  document.querySelector("#installBtn").hidden = true;
});

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

render();

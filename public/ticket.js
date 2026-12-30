// The ticket demo: a timeline of the ticket and notes that post themselves. All data is made up.
(() => {
  const $ = (id) => document.getElementById(id);
  const names = { open: "Open", pending: "Pending", hold: "On-hold", solved: "Solved" };

  const messages = [
    { who: "Mara Quist", at: "09:02", text: "The lamp came today and the base is cracked. Can I get a new one?" },
    { who: "Dev Arroyo", at: "09:31", text: "Sorry about that, Mara. Could you send a photo of the base and the box?" },
    { who: "Mara Quist", at: "11:47", text: "Photo attached. The box had a dent on one side too." },
  ];
  const events = [
    { at: "09:02", kind: "reply", text: "Mara wrote by email" },
    { at: "09:05", kind: "assign", text: "Assigned to Dev, Returns" },
    { at: "09:05", kind: "status", status: "open" },
    { at: "09:31", kind: "reply", text: "Dev replied" },
    { at: "09:31", kind: "status", status: "pending" },
    { at: "11:47", kind: "reply", text: "Mara replied, 1 file" },
    { at: "11:47", kind: "status", status: "open" },
  ];
  let filter = "all";
  let queue = [];

  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const chip = (status) => {
    const node = el("span", { className: "chip", textContent: names[status] });
    node.dataset.status = status;
    return node;
  };
  const clock = () => new Date().toTimeString().slice(0, 5);

  function addMessage({ who, at, text, isPrivate }) {
    const name = el("span", {}, who);
    if (isPrivate) name.append(" ", el("em", { textContent: "private note" }));
    const item = el("li", { className: isPrivate ? "private" : "" },
      el("div", { className: "who" }, name, el("time", { textContent: at })),
      el("div", { textContent: text }));
    $("thread").append(item);
    $("thread").scrollTop = $("thread").scrollHeight;
  }

  function drawEvents() {
    const shown = events.filter((e) => filter === "all" || e.kind === filter);
    $("events").replaceChildren(...shown.map((e) => el("li", {},
      el("time", { textContent: e.at }),
      e.status ? el("span", {}, "Status set to ", chip(e.status)) : el("span", { textContent: e.text }))));
  }

  function drawQueue() {
    $("queue").replaceChildren(...queue.map((n) => el("li", {},
      el("span", { textContent: n.text }), el("b", { textContent: `${n.left} s` }))));
  }

  function post(note) {
    const at = clock();
    addMessage({ who: "Dev Arroyo", at, text: note.text, isPrivate: true });
    events.push({ at, kind: "reply", text: "Scheduled note posted" });
    if (note.status) {
      $("status").textContent = names[note.status];
      $("status").dataset.status = note.status;
      events.push({ at, kind: "status", status: note.status });
    }
    drawEvents();
  }

  setInterval(() => {
    if (!queue.length) return;
    queue.forEach((n) => { n.left -= 1; });
    queue.filter((n) => n.left <= 0).forEach(post);
    queue = queue.filter((n) => n.left > 0);
    drawQueue();
  }, 1000);

  $("note-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const text = $("note-text").value.trim();
    if (!text) return;
    queue.push({ text, left: Number($("note-wait").value), status: $("note-status").value });
    drawQueue();
  });

  $("filters").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    filter = button.dataset.kind;
    $("filters").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b === button));
    drawEvents();
  });

  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const show = (tab) => tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute("aria-selected", on);
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute("aria-controls")).hidden = !on;
  });
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => show(tab));
    tab.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      const next = tabs[(i + 1) % tabs.length];
      show(next);
      next.focus();
    });
  });

  messages.forEach(addMessage);
  drawEvents();
})();

// The grader: Claude Code grades the work, a second pass looks for prompt injections, and the teacher decides.
(() => {
  const $ = (id) => document.getElementById(id);
  const canvas = $("grader"), ctx = canvas.getContext("2d"), box = brush(ctx), H = 58;
  const parts = [{ id: "part-classes", got: 8, of: 10 }, { id: "part-style", got: 5, of: 5 }];
  const ORDER = ["idle", "grade", "review", "draft", "done"], STOPS = [0.12, 0.36, 0.62, 0.88, 0.88];
  let step = "idle", since = 0, planted = false, now = 0;

  function go(next) {
    step = next;
    since = now;
    const caught = planted && next === "draft";
    if (caught) $("paper").classList.add("caught");
    $("grader-say").textContent = {
      idle: "One student's work, waiting for a grade.",
      grade: "Claude Code grades it against the rubric.",
      review: "A second pass looks for hidden instructions.",
      draft: caught ? "Injection caught and flagged. The score did not move. Your call, teacher." : "The draft is ready. Your call, teacher.",
      done: "Filled in as a draft in Google Classroom.",
    }[next];
    $("grader-go").textContent = { draft: "Accept the draft", done: "Grade another" }[next] || "Grade it";
    $("grader-go").disabled = next === "grade" || next === "review";
    $("grader-trick").disabled = next !== "idle";
  }

  function meters(part) {
    let total = 0;
    parts.forEach((p, i) => {
      const got = Math.round(p.got * Math.max(0, Math.min(1, part * 2 - i)));
      total += got;
      $(p.id).style.width = `${got / p.of * 100}%`;
      $(`${p.id}-n`).textContent = `${got} / ${p.of}`;
    });
    $("grader-total").textContent = `${total} / 15`;
  }

  $("grader-go").addEventListener("click", () => {
    if (step === "idle") go("grade");
    else if (step === "draft") go("done");
    else {
      planted = false;
      $("paper").classList.remove("planted", "caught");
      go("idle");
    }
  });
  $("grader-trick").addEventListener("click", () => {
    planted = true;
    $("paper").classList.add("planted");
    $("grader-trick").disabled = true;
    $("grader-say").textContent = "You hid a line in the work. Now grade it.";
  });

  fitCanvas(canvas, H);
  whileVisible(canvas, (dt, t) => {
    now = t;
    const past = t - since, W = canvas.width, F = H - 17, at = ORDER.indexOf(step);
    if (step === "grade" && past > 3) go("review");
    else if (step === "review" && past > 2.4) go("draft");
    meters(step === "idle" ? 0 : step === "grade" ? past / 3 : 1);

    const from = STOPS[Math.max(0, at - 1)], slide = Math.min(1, past / 0.7), x = W * (from + (STOPS[at] - from) * slide);
    box(0, 0, W, H, "#f3d9a8"); box(0, F, W, H, "#d9a66c");
    drawNimp(ctx, W * 0.36, F + 1, "slate", t, { mood: step === "grade" ? "type" : "" });
    drawNimp(ctx, W * 0.62, F + 1, "plum", t, { mood: step === "review" ? "type" : "" });
    drawNimp(ctx, W * 0.88, F + 1, "shan", t, { mood: step === "done" && past < 2 ? "wave" : "" });
    box(6, F + 8, W - 12, 5, "#5a5270");
    for (let k = 0; k < Math.floor((W - 18) / 9); k++) box(8 + (k * 9 + (slide < 1 ? t * 40 : 0)) % (W - 18), F + 10, 3, 1, "#a49dba");
    box(x - 6, F - 3, 12, 12, "#fffaf0"); [2, 4, 6].forEach((k) => box(x - 4, F - 3 + k, 8 - k % 4, 1, "#a49dba"));
    if (planted) box(x - 4, F + 5, 8, 2, "#e2574c");
    if (planted && at > 2) { box(x + 5, F - 12, 1, 10, "#231a35"); box(x + 6, F - 12, 7, 5, "#e2574c"); }
    if (step === "done") box(x - 2, F, 5, 5, "#4c9f70");
  });
  go("idle");
})();

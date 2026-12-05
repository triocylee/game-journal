(() => {
  "use strict";

  const STORAGE_KEY = "playTrace.records.v1";
  const PREF_KEY = "playTrace.preferences.v1";
  const seedRecords = Array.isArray(window.PLAY_TRACE_SEEDS)
    ? JSON.parse(JSON.stringify(window.PLAY_TRACE_SEEDS))
    : [];
  const mobileQueue = Array.isArray(window.PLAY_TRACE_MOBILE_QUEUE)
    ? JSON.parse(JSON.stringify(window.PLAY_TRACE_MOBILE_QUEUE))
    : [];
  const mobileDetails =
    window.PLAY_TRACE_MOBILE_DETAILS &&
    typeof window.PLAY_TRACE_MOBILE_DETAILS === "object"
      ? window.PLAY_TRACE_MOBILE_DETAILS
      : {};

  const elements = {
    recordGrid: document.querySelector("#recordGrid"),
    emptyState: document.querySelector("#emptyState"),
    filterChips: document.querySelector("#filterChips"),
    resultCount: document.querySelector("#resultCount"),
    searchInput: document.querySelector("#searchInput"),
    statusFilter: document.querySelector("#statusFilter"),
    sortSelect: document.querySelector("#sortSelect"),
    favoriteFilter: document.querySelector("#favoriteFilter"),
    statRecords: document.querySelector("#statRecords"),
    statGenres: document.querySelector("#statGenres"),
    statScore: document.querySelector("#statScore"),
    mobileQueue: document.querySelector("#mobileQueue"),
    mobileQueueCount: document.querySelector("#mobileQueueCount"),
    mobileDetailDialog: document.querySelector("#mobileDetailDialog"),
    mobileDetailContent: document.querySelector("#mobileDetailContent"),
    mobileDetailCloseBtn: document.querySelector("#mobileDetailCloseBtn"),
    topTags: document.querySelector("#topTags"),
    latestQuestion: document.querySelector("#latestQuestion"),
    latestQuestionSource: document.querySelector("#latestQuestionSource"),
    detailDialog: document.querySelector("#detailDialog"),
    detailContent: document.querySelector("#detailContent"),
    detailCloseBtn: document.querySelector("#detailCloseBtn"),
    editorDialog: document.querySelector("#editorDialog"),
    editorTitle: document.querySelector("#editorTitle"),
    recordId: document.querySelector("#recordId"),
    editorCloseBtn: document.querySelector("#editorCloseBtn"),
    cancelEditBtn: document.querySelector("#cancelEditBtn"),
    recordForm: document.querySelector("#recordForm"),
    deleteRecordBtn: document.querySelector("#deleteRecordBtn"),
    newRecordBtn: document.querySelector("#newRecordBtn"),
    emptyNewBtn: document.querySelector("#emptyNewBtn"),
    randomRecordBtn: document.querySelector("#randomRecordBtn"),
    importBtn: document.querySelector("#importBtn"),
    importInput: document.querySelector("#importInput"),
    exportBtn: document.querySelector("#exportBtn"),
    themeToggle: document.querySelector("#themeToggle"),
    score: document.querySelector("#score"),
    scoreOutput: document.querySelector("#scoreOutput"),
    toast: document.querySelector("#toast")
  };

  const state = {
    query: "",
    genre: "全部",
    status: "全部",
    sort: "updated",
    favoritesOnly: false,
    activeRecordId: null,
    activeMobileId: null,
    records: loadRecords()
  };

  let toastTimer = 0;

  function loadRecords() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.map(normalizeRecord);
        }
      }
    } catch (error) {
      console.warn("无法读取本地拆解记录，已载入示例数据。", error);
    }
    return seedRecords.map(normalizeRecord);
  }

  function normalizeRecord(record) {
    const now = new Date().toISOString();
    return {
      id: String(record.id || createId()),
      title: String(record.title || "未命名拆解"),
      originalTitle: String(record.originalTitle || ""),
      year: Number(record.year) || new Date().getFullYear(),
      genres: asArray(record.genres),
      platforms: asArray(record.platforms),
      score: clamp(Number(record.score) || 0, 0, 10),
      status: ["已拆完", "进行中", "灵感库"].includes(record.status)
        ? record.status
        : "进行中",
      theme: ["cards", "loop", "map", "farm", "space", "ink"].includes(record.theme)
        ? record.theme
        : "ink",
      summary: String(record.summary || ""),
      coreLoop: String(record.coreLoop || ""),
      hook: String(record.hook || ""),
      emotion: String(record.emotion || ""),
      business: String(record.business || ""),
      takeaway: String(record.takeaway || ""),
      question: String(record.question || ""),
      notes: String(record.notes || ""),
      favorite: Boolean(record.favorite),
      createdAt: validDateOrNow(record.createdAt, now),
      updatedAt: validDateOrNow(record.updatedAt, now)
    };
  }

  function asArray(value) {
    if (Array.isArray(value)) {
      return value.map((item) => String(item).trim()).filter(Boolean);
    }
    return String(value || "")
      .split(/[,，、]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function validDateOrNow(value, fallback) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? fallback : date.toISOString();
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `record-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function saveRecords() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records));
  }

  function escapeHTML(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function formatDate(value, includeYear = false) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "刚刚";
    return new Intl.DateTimeFormat("zh-CN", {
      year: includeYear ? "numeric" : undefined,
      month: "2-digit",
      day: "2-digit"
    }).format(date);
  }

  function cleanTitle(title) {
    return title.replace(/[《》·\s]/g, "").slice(0, 1) || "游";
  }

  function getSearchText(record) {
    return [
      record.title,
      record.originalTitle,
      record.summary,
      record.coreLoop,
      record.hook,
      record.emotion,
      record.business,
      record.takeaway,
      record.question,
      record.notes,
      ...record.genres,
      ...record.platforms
    ]
      .join(" ")
      .toLocaleLowerCase("zh-CN");
  }

  function getVisibleRecords() {
    const query = state.query.trim().toLocaleLowerCase("zh-CN");
    return state.records
      .filter((record) => {
        if (query && !getSearchText(record).includes(query)) return false;
        if (state.genre !== "全部" && !record.genres.includes(state.genre)) return false;
        if (state.status !== "全部" && record.status !== state.status) return false;
        if (state.favoritesOnly && !record.favorite) return false;
        return true;
      })
      .sort((a, b) => {
        if (state.sort === "score") return b.score - a.score;
        if (state.sort === "title") return a.title.localeCompare(b.title, "zh-CN");
        if (state.sort === "year") return b.year - a.year;
        return new Date(b.updatedAt) - new Date(a.updatedAt);
      });
  }

  function render() {
    renderStats();
    renderFilters();
    renderCards();
    renderMobileQueue();
    renderFieldNotes();
  }

  function renderStats() {
    const genres = new Set(state.records.flatMap((record) => record.genres));
    const average = state.records.length
      ? state.records.reduce((sum, record) => sum + record.score, 0) / state.records.length
      : 0;

    animateNumber(elements.statRecords, state.records.length);
    animateNumber(elements.statGenres, genres.size);
    animateNumber(elements.statScore, average, 1);
  }

  function animateNumber(element, target, digits = 0) {
    if (!element) return;
    const current = Number(element.textContent) || 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      element.textContent = target.toFixed(digits);
      return;
    }
    const start = performance.now();
    const duration = 420;
    const tick = (time) => {
      const progress = Math.min((time - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = (current + (target - current) * eased).toFixed(digits);
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function renderFilters() {
    const counts = new Map();
    state.records.forEach((record) => {
      record.genres.forEach((genre) => counts.set(genre, (counts.get(genre) || 0) + 1));
    });

    if (state.genre !== "全部" && !counts.has(state.genre)) {
      state.genre = "全部";
    }

    const sortedGenres = [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"))
      .slice(0, 8);
    const chips = [
      `<button class="filter-chip ${state.genre === "全部" ? "is-active" : ""}" data-genre="全部" type="button">全部 <span>${state.records.length}</span></button>`,
      ...sortedGenres.map(
        ([genre, count]) =>
          `<button class="filter-chip ${state.genre === genre ? "is-active" : ""}" data-genre="${escapeHTML(genre)}" type="button">${escapeHTML(genre)} <span>${count}</span></button>`
      )
    ];
    elements.filterChips.innerHTML = chips.join("");
  }

  function renderCards() {
    const records = getVisibleRecords();
    elements.resultCount.textContent = `显示 ${records.length} / ${state.records.length} 份记录`;
    elements.emptyState.hidden = records.length > 0;
    elements.recordGrid.hidden = records.length === 0;

    elements.recordGrid.innerHTML = records
      .map((record, index) => {
        const genres = record.genres
          .slice(0, 3)
          .map((genre) => `<span>${escapeHTML(genre)}</span>`)
          .join("");
        const originalTitle = record.originalTitle
          ? `<span class="record-original-title">${escapeHTML(record.originalTitle)}</span>`
          : "";

        return `
          <article class="record-card" style="--card-delay:${Math.min(index * 55, 330)}ms">
            <a class="record-link" href="#record/${encodeURIComponent(record.id)}" data-record-id="${escapeHTML(record.id)}">
              <div class="record-cover theme-${record.theme}">
                <span class="cover-index">FILE / ${String(index + 1).padStart(3, "0")}</span>
                <span class="cover-year">${record.year}</span>
                <span class="cover-glyph" aria-hidden="true">${escapeHTML(cleanTitle(record.title))}</span>
                <span class="cover-title">${escapeHTML(record.title)}</span>
                <span class="cover-edge" aria-hidden="true"></span>
              </div>
              <div class="record-body">
                <div class="record-heading">
                  <div>
                    <h3>${escapeHTML(record.title)}</h3>
                    ${originalTitle}
                  </div>
                  <span class="score-badge">${record.score.toFixed(1)}</span>
                </div>
                <p class="record-summary">${escapeHTML(record.summary)}</p>
                <div class="record-tags">${genres}</div>
                <div class="record-meta">
                  <span class="record-status status-${statusClass(record.status)}">
                    <i></i>${escapeHTML(record.status)}
                  </span>
                  <span>更新于 ${formatDate(record.updatedAt)}</span>
                </div>
              </div>
            </a>
            <button
              class="card-favorite ${record.favorite ? "is-active" : ""}"
              type="button"
              data-favorite-id="${escapeHTML(record.id)}"
              aria-label="${record.favorite ? "取消收藏" : "收藏"} ${escapeHTML(record.title)}"
              aria-pressed="${record.favorite}"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m12 3 2.78 5.63L21 9.53l-4.5 4.39 1.06 6.2L12 17.2l-5.56 2.92 1.06-6.2L3 9.53l6.22-.9L12 3Z" />
              </svg>
            </button>
          </article>
        `;
      })
      .join("");
  }

  function statusClass(status) {
    return { 已拆完: "done", 进行中: "progress", 灵感库: "idea" }[status] || "idea";
  }

  function renderMobileQueue() {
    if (!elements.mobileQueue || !elements.mobileQueueCount) return;
    elements.mobileQueueCount.textContent = `${mobileQueue.length} 款待拆解`;

    elements.mobileQueue.innerHTML = mobileQueue
      .map((game, index) => {
        const theme = ["gossip", "travel", "studio"].includes(game.theme)
          ? game.theme
          : "gossip";
        const lenses = asArray(game.lenses)
          .map((lens) => `<span>${escapeHTML(lens)}</span>`)
          .join("");
        const prompts = asArray(game.prompts)
          .map(
            (prompt, promptIndex) =>
              `<li><span>${String(promptIndex + 1).padStart(2, "0")}</span><p>${escapeHTML(prompt)}</p></li>`
          )
          .join("");
        const hasDetail = Boolean(mobileDetails[game.id]);

        return `
          <article class="mobile-card mobile-theme-${theme}">
            <div class="mobile-cover">
              <div class="mobile-cover-top">
                <span>PRIORITY / ${String(game.priority || index + 1).padStart(2, "0")}</span>
                <span>${escapeHTML(game.status || "待体验")}</span>
              </div>
              <span class="mobile-cover-mark" aria-hidden="true">${escapeHTML(cleanTitle(game.title))}</span>
              <div class="mobile-cover-title">
                <h3>${escapeHTML(game.title)}</h3>
                <p>${escapeHTML(game.subtitle || "MOBILE TEARDOWN")}</p>
              </div>
            </div>
            <div class="mobile-body">
              <p class="mobile-focus">${escapeHTML(game.focus)}</p>
              <div class="mobile-lens-chips" aria-label="拆解维度">${lenses}</div>
              <details class="mobile-prompts">
                <summary>查看五维拆解问题 <span aria-hidden="true">＋</span></summary>
                <ol>${prompts}</ol>
              </details>
              <button
                class="mobile-open-detail"
                type="button"
                data-mobile-detail-id="${escapeHTML(game.id)}"
                ${hasDetail ? "" : "disabled"}
              >
                ${hasDetail ? "阅读完整拆解" : "拆解整理中"}
                <span aria-hidden="true">↗</span>
              </button>
              <div class="mobile-card-footer">
                <span>${hasDetail ? "公共资料版 · 待实测" : "等待体验记录"}</span>
                <span>${escapeHTML(game.title.toUpperCase())}</span>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function openMobileDetail(gameId) {
    const game = mobileQueue.find((item) => item.id === gameId);
    const detail = mobileDetails[gameId];
    if (!game || !detail) {
      showToast("这款游戏的完整拆解还在整理中。");
      return;
    }

    state.activeMobileId = gameId;
    const theme = ["gossip", "travel", "studio"].includes(game.theme)
      ? game.theme
      : "gossip";
    const sections = (detail.sections || [])
      .map((section, index) => {
        const paragraphs = (section.paragraphs || [])
          .map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`)
          .join("");
        const points = (section.points || [])
          .map(
            (point) => `
              <div class="mobile-article-point">
                <strong>${escapeHTML(point.label)}</strong>
                <p>${escapeHTML(point.text)}</p>
              </div>
            `
          )
          .join("");
        const steps = (section.steps || [])
          .map(
            (step, stepIndex) => `
              <li>
                <span>${String(stepIndex + 1).padStart(2, "0")}</span>
                <p>${escapeHTML(step)}</p>
              </li>
            `
          )
          .join("");

        return `
          <section class="mobile-article-section" id="mobile-section-${escapeHTML(section.key)}">
            <div class="mobile-article-section-head">
              <span>${String(index + 1).padStart(2, "0")}</span>
              <div>
                <small>${escapeHTML(section.label)}</small>
                <h3>${escapeHTML(section.title)}</h3>
              </div>
            </div>
            <div class="mobile-article-text">${paragraphs}</div>
            ${points ? `<div class="mobile-article-points">${points}</div>` : ""}
            ${steps ? `<ol class="mobile-article-steps">${steps}</ol>` : ""}
          </section>
        `;
      })
      .join("");
    const conclusion = detail.conclusion || {};
    const takeaways = (conclusion.takeaways || [])
      .map((item) => `<li>${escapeHTML(item)}</li>`)
      .join("");
    const sources = (detail.sources || [])
      .map(
        (source) =>
          `<a href="${escapeHTML(source.url)}" target="_blank" rel="noreferrer">${escapeHTML(source.label)} <span aria-hidden="true">↗</span></a>`
      )
      .join("");

    elements.mobileDetailContent.innerHTML = `
      <article class="mobile-article">
        <header class="mobile-article-hero mobile-theme-${theme}">
          <div class="mobile-article-topline">
            <span>${escapeHTML(detail.label || "MOBILE TEARDOWN")}</span>
            <span>v${escapeHTML(detail.version || "—")} · ${escapeHTML(detail.researchDate || "")}</span>
          </div>
          <span class="mobile-article-mark" aria-hidden="true">${escapeHTML(cleanTitle(game.title))}</span>
          <div class="mobile-article-heading">
            <p>${escapeHTML(game.subtitle || "MOBILE TEARDOWN")}</p>
            <h2>${escapeHTML(game.title)}</h2>
          </div>
        </header>

        <div class="mobile-article-body">
          <div class="mobile-research-note">
            <strong>资料边界</strong>
            <p>${escapeHTML(detail.disclaimer || "当前为公共资料整理版，具体数值以实测为准。")}</p>
          </div>

          <blockquote class="mobile-article-summary">${escapeHTML(detail.summary || "")}</blockquote>

          <nav class="mobile-article-nav" aria-label="拆解目录">
            ${(detail.sections || [])
              .map(
                (section) =>
                  `<button type="button" data-mobile-section="${escapeHTML(section.key)}">${escapeHTML(section.label)}</button>`
              )
              .join("")}
          </nav>

          ${sections}

          <section class="mobile-article-conclusion">
            <span>CONCLUSION / 可复用结论</span>
            ${(conclusion.paragraphs || [])
              .map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`)
              .join("")}
            ${takeaways ? `<ol>${takeaways}</ol>` : ""}
          </section>

          <section class="mobile-article-sources">
            <div>
              <span>SOURCES</span>
              <h3>参考来源</h3>
            </div>
            <div class="mobile-source-links">${sources}</div>
          </section>
        </div>
      </article>
    `;

    elements.mobileDetailDialog.showModal();
    document.body.classList.add("modal-open");
    window.history.replaceState(null, "", `#mobile/${encodeURIComponent(gameId)}`);
  }

  function closeMobileDetail() {
    if (elements.mobileDetailDialog.open) elements.mobileDetailDialog.close();
    if (!elements.detailDialog.open && !elements.editorDialog.open) {
      document.body.classList.remove("modal-open");
    }
    if (location.hash.startsWith("#mobile/")) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  function renderFieldNotes() {
    const counts = new Map();
    state.records.forEach((record) => {
      record.genres.forEach((genre) => counts.set(genre, (counts.get(genre) || 0) + 1));
    });

    const topTags = [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"))
      .slice(0, 5);

    elements.topTags.innerHTML = topTags.length
      ? topTags
          .map(
            ([genre, count], index) =>
              `<div class="obsession-item"><span>${String(index + 1).padStart(2, "0")}</span><strong>${escapeHTML(genre)}</strong><i style="--weight:${Math.max(14, (count / topTags[0][1]) * 100)}%"></i><small>${count}</small></div>`
          )
          .join("")
      : `<p class="muted-copy">添加记录后，这里会浮现你的关注方向。</p>`;

    const latest = [...state.records].sort(
      (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
    )[0];
    if (latest && latest.question) {
      elements.latestQuestion.textContent = `“${latest.question}”`;
      elements.latestQuestionSource.textContent = `来自《${latest.title}》`;
    } else {
      elements.latestQuestion.textContent = "“最有价值的设计问题，往往没有标准答案。”";
      elements.latestQuestionSource.textContent = "等待下一条记录";
    }
  }

  function openRecord(recordId) {
    const record = state.records.find((item) => item.id === recordId);
    if (!record) {
      showToast("没有找到这条记录，可能已经被删除。");
      return;
    }

    state.activeRecordId = record.id;
    const steps = parseLoop(record.coreLoop);
    const tags = [...record.genres, ...record.platforms]
      .map((tag) => `<span>${escapeHTML(tag)}</span>`)
      .join("");
    const loopMarkup = steps.length
      ? steps
          .map(
            (step, index) =>
              `${index ? '<span class="loop-arrow" aria-hidden="true">→</span>' : ""}<span class="loop-step"><small>${String(index + 1).padStart(2, "0")}</small>${escapeHTML(step)}</span>`
          )
          .join("")
      : `<p class="empty-copy">还没有记录核心循环。</p>`;

    elements.detailContent.innerHTML = `
      <section class="detail-hero theme-${record.theme}">
        <div class="detail-hero-top">
          <span>TEARDOWN FILE / ${record.year}</span>
          <span>${escapeHTML(record.status)}</span>
        </div>
        <span class="detail-watermark" aria-hidden="true">${escapeHTML(cleanTitle(record.title))}</span>
        <div class="detail-title-row">
          <div>
            <p>${escapeHTML(record.originalTitle || "PERSONAL GAME STUDY")}</p>
            <h2>${escapeHTML(record.title)}</h2>
          </div>
          <div class="detail-score">
            <strong>${record.score.toFixed(1)}</strong>
            <span>/ 10</span>
          </div>
        </div>
      </section>

      <div class="detail-body">
        <div class="detail-meta-row">
          <div class="detail-tags">${tags}</div>
          <span>最后更新 ${formatDate(record.updatedAt, true)}</span>
        </div>

        <blockquote class="detail-summary">${escapeHTML(record.summary)}</blockquote>

        <section class="detail-section">
          <div class="detail-section-label">
            <span>01</span>
            <h3>核心循环</h3>
          </div>
          <div class="loop-track">${loopMarkup}</div>
        </section>

        <div class="detail-analysis-grid">
          ${detailCard("02", "上手钩子", record.hook)}
          ${detailCard("03", "情绪节奏", record.emotion)}
          ${detailCard("04", "商业设计", record.business)}
          ${detailCard("05", "可借鉴之处", record.takeaway)}
        </div>

        <section class="detail-question">
          <span>OPEN QUESTION</span>
          <h3>${escapeHTML(record.question || "这次拆解之后，还想继续验证什么？")}</h3>
        </section>

        ${
          record.notes
            ? `<section class="detail-notes">
                <div class="detail-section-label"><span>06</span><h3>补充笔记</h3></div>
                <p>${escapeHTML(record.notes).replaceAll("\n", "<br>")}</p>
              </section>`
            : ""
        }

        <div class="detail-actions">
          <button class="button button-ghost" id="detailFavoriteBtn" type="button">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m12 3 2.78 5.63L21 9.53l-4.5 4.39 1.06 6.2L12 17.2l-5.56 2.92 1.06-6.2L3 9.53l6.22-.9L12 3Z" />
            </svg>
            ${record.favorite ? "已收藏" : "加入收藏"}
          </button>
          <button class="button button-dark" id="detailEditBtn" type="button">编辑这份拆解</button>
        </div>
      </div>
    `;

    elements.detailDialog.showModal();
    document.body.classList.add("modal-open");
    window.history.replaceState(null, "", `#record/${encodeURIComponent(record.id)}`);
  }

  function detailCard(index, title, content) {
    return `
      <section class="detail-analysis">
        <div class="detail-section-label"><span>${index}</span><h3>${title}</h3></div>
        <p>${escapeHTML(content || "还没有记录这一部分。")}</p>
      </section>
    `;
  }

  function parseLoop(loop) {
    return String(loop || "")
      .split(/\s*(?:→|->|➜|\r?\n)\s*/)
      .map((step) => step.trim())
      .filter(Boolean)
      .slice(0, 8);
  }

  function closeDetail() {
    if (elements.detailDialog.open) elements.detailDialog.close();
    document.body.classList.remove("modal-open");
    if (location.hash.startsWith("#record/")) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  function openEditor(recordId = null) {
    if (elements.detailDialog.open) elements.detailDialog.close();
    const record = recordId
      ? state.records.find((item) => item.id === recordId)
      : null;
    elements.recordForm.reset();
    elements.recordId.value = record?.id || "";
    elements.editorTitle.textContent = record ? "编辑拆解" : "新建拆解";
    elements.deleteRecordBtn.hidden = !record;
    setFormValue("title", record?.title);
    setFormValue("originalTitle", record?.originalTitle);
    setFormValue("year", record?.year || new Date().getFullYear());
    setFormValue("score", record?.score ?? 8.5);
    elements.scoreOutput.value = String(record?.score ?? 8.5);
    setFormValue("status", record?.status || "进行中");
    setFormValue("theme", record?.theme || "cards");
    setFormValue("genres", record?.genres?.join(", "));
    setFormValue("platforms", record?.platforms?.join(", "));
    setFormValue("summary", record?.summary);
    setFormValue("coreLoop", record?.coreLoop);
    setFormValue("hook", record?.hook);
    setFormValue("emotion", record?.emotion);
    setFormValue("business", record?.business);
    setFormValue("takeaway", record?.takeaway);
    setFormValue("question", record?.question);
    setFormValue("notes", record?.notes);
    elements.editorDialog.showModal();
    document.body.classList.add("modal-open");
    window.setTimeout(() => elements.recordForm.elements.title.focus(), 80);
  }

  function setFormValue(name, value) {
    const field = elements.recordForm.elements[name];
    if (field) field.value = value ?? "";
  }

  function closeEditor() {
    if (elements.editorDialog.open) elements.editorDialog.close();
    if (!elements.detailDialog.open) document.body.classList.remove("modal-open");
    const params = new URLSearchParams(location.search);
    if (location.hash === "#new" || params.get("view") === "new") {
      params.delete("view");
      const query = params.toString();
      history.replaceState(null, "", `${location.pathname}${query ? `?${query}` : ""}`);
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    const formData = new FormData(elements.recordForm);
    const id = String(formData.get("recordId") || "");
    const existing = state.records.find((record) => record.id === id);
    const now = new Date().toISOString();
    const record = normalizeRecord({
      id: id || createId(),
      title: formData.get("title"),
      originalTitle: formData.get("originalTitle"),
      year: formData.get("year"),
      genres: formData.get("genres"),
      platforms: formData.get("platforms"),
      score: formData.get("score"),
      status: formData.get("status"),
      theme: formData.get("theme"),
      summary: formData.get("summary"),
      coreLoop: formData.get("coreLoop"),
      hook: formData.get("hook"),
      emotion: formData.get("emotion"),
      business: formData.get("business"),
      takeaway: formData.get("takeaway"),
      question: formData.get("question"),
      notes: formData.get("notes"),
      favorite: existing?.favorite || false,
      createdAt: existing?.createdAt || now,
      updatedAt: now
    });

    if (existing) {
      state.records = state.records.map((item) => (item.id === id ? record : item));
    } else {
      state.records.unshift(record);
    }

    saveRecords();
    render();
    closeEditor();
    showToast(existing ? "拆解已更新。" : "新的拆解已经收进档案。");
  }

  function deleteActiveRecord() {
    const id = elements.recordId.value;
    const record = state.records.find((item) => item.id === id);
    if (!record) return;
    if (!window.confirm(`确定删除《${record.title}》吗？这个操作无法撤销。`)) return;

    state.records = state.records.filter((item) => item.id !== id);
    saveRecords();
    render();
    closeEditor();
    showToast("记录已删除。");
  }

  function toggleFavorite(recordId) {
    state.records = state.records.map((record) =>
      record.id === recordId
        ? { ...record, favorite: !record.favorite, updatedAt: new Date().toISOString() }
        : record
    );
    saveRecords();
    render();
    if (elements.detailDialog.open && state.activeRecordId === recordId) {
      const current = state.records.find((record) => record.id === recordId);
      elements.detailDialog.close();
      openRecord(recordId);
      if (current) showToast(current.favorite ? "已加入收藏。" : "已取消收藏。");
    }
  }

  function exportRecords() {
    const payload = {
      app: "PLAY TRACE",
      version: 1,
      exportedAt: new Date().toISOString(),
      records: state.records
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const date = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `play-trace-backup-${date}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("备份文件已导出。");
  }

  async function importRecords(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const source = Array.isArray(parsed) ? parsed : parsed.records;
      if (!Array.isArray(source)) throw new Error("文件中没有 records 数组。");

      const imported = source
        .filter((record) => record && typeof record === "object")
        .map(normalizeRecord);
      const merged = new Map(state.records.map((record) => [record.id, record]));
      imported.forEach((record) => merged.set(record.id, record));
      state.records = [...merged.values()];
      saveRecords();
      render();
      showToast(`已导入 ${imported.length} 条记录。`);
    } catch (error) {
      console.error(error);
      showToast("导入失败，请选择 PLAY TRACE 导出的 JSON 文件。", true);
    } finally {
      elements.importInput.value = "";
    }
  }

  function showToast(message, isError = false) {
    window.clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.classList.toggle("is-error", isError);
    elements.toast.classList.add("is-visible");
    toastTimer = window.setTimeout(() => {
      elements.toast.classList.remove("is-visible");
    }, 2600);
  }

  function restorePreferences() {
    try {
      const preferences = JSON.parse(localStorage.getItem(PREF_KEY) || "{}");
      if (preferences.theme === "dark") {
        document.documentElement.dataset.theme = "dark";
        elements.themeToggle.setAttribute("aria-label", "切换浅色模式");
        elements.themeToggle.setAttribute("title", "切换浅色模式");
      }
    } catch (error) {
      console.warn("无法恢复主题设置。", error);
    }
  }

  function toggleTheme() {
    const dark = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    elements.themeToggle.setAttribute("aria-label", dark ? "切换浅色模式" : "切换深色模式");
    localStorage.setItem(PREF_KEY, JSON.stringify({ theme: dark ? "dark" : "light" }));
  }

  function openRandomRecord() {
    if (!state.records.length) {
      openEditor();
      return;
    }
    const candidates = getVisibleRecords().length ? getVisibleRecords() : state.records;
    const random = candidates[Math.floor(Math.random() * candidates.length)];
    openRecord(random.id);
  }

  function bindEvents() {
    elements.searchInput.addEventListener("input", (event) => {
      state.query = event.target.value;
      renderCards();
    });

    elements.statusFilter.addEventListener("change", (event) => {
      state.status = event.target.value;
      renderCards();
    });

    elements.sortSelect.addEventListener("change", (event) => {
      state.sort = event.target.value;
      renderCards();
    });

    elements.favoriteFilter.addEventListener("click", () => {
      state.favoritesOnly = !state.favoritesOnly;
      elements.favoriteFilter.classList.toggle("is-active", state.favoritesOnly);
      elements.favoriteFilter.setAttribute("aria-pressed", String(state.favoritesOnly));
      renderCards();
    });

    elements.filterChips.addEventListener("click", (event) => {
      const chip = event.target.closest("[data-genre]");
      if (!chip) return;
      state.genre = chip.dataset.genre;
      renderFilters();
      renderCards();
    });

    elements.recordGrid.addEventListener("click", (event) => {
      const favoriteButton = event.target.closest("[data-favorite-id]");
      if (favoriteButton) {
        event.preventDefault();
        event.stopPropagation();
        toggleFavorite(favoriteButton.dataset.favoriteId);
        return;
      }
      const link = event.target.closest("[data-record-id]");
      if (link) {
        event.preventDefault();
        openRecord(link.dataset.recordId);
      }
    });

    elements.mobileQueue.addEventListener("click", (event) => {
      const button = event.target.closest("[data-mobile-detail-id]");
      if (button) openMobileDetail(button.dataset.mobileDetailId);
    });

    elements.mobileDetailContent.addEventListener("click", (event) => {
      const button = event.target.closest("[data-mobile-section]");
      if (!button) return;
      const section = document.querySelector(
        `#mobile-section-${CSS.escape(button.dataset.mobileSection)}`
      );
      if (section) {
        section.scrollIntoView({
          block: "start",
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth"
        });
      }
    });

    elements.detailContent.addEventListener("click", (event) => {
      if (event.target.closest("#detailEditBtn")) {
        openEditor(state.activeRecordId);
      }
      if (event.target.closest("#detailFavoriteBtn")) {
        toggleFavorite(state.activeRecordId);
      }
    });

    elements.newRecordBtn.addEventListener("click", () => openEditor());
    elements.emptyNewBtn.addEventListener("click", () => openEditor());
    elements.randomRecordBtn.addEventListener("click", openRandomRecord);
    elements.detailCloseBtn.addEventListener("click", closeDetail);
    elements.mobileDetailCloseBtn.addEventListener("click", closeMobileDetail);
    elements.editorCloseBtn.addEventListener("click", closeEditor);
    elements.cancelEditBtn.addEventListener("click", closeEditor);
    elements.recordForm.addEventListener("submit", handleFormSubmit);
    elements.deleteRecordBtn.addEventListener("click", deleteActiveRecord);
    elements.score.addEventListener("input", (event) => {
      elements.scoreOutput.value = event.target.value;
    });
    elements.exportBtn.addEventListener("click", exportRecords);
    elements.importBtn.addEventListener("click", () => elements.importInput.click());
    elements.importInput.addEventListener("change", (event) => {
      importRecords(event.target.files?.[0]);
    });
    elements.themeToggle.addEventListener("click", toggleTheme);

    elements.detailDialog.addEventListener("click", (event) => {
      if (event.target === elements.detailDialog) closeDetail();
    });
    elements.mobileDetailDialog.addEventListener("click", (event) => {
      if (event.target === elements.mobileDetailDialog) closeMobileDetail();
    });
    elements.editorDialog.addEventListener("click", (event) => {
      if (event.target === elements.editorDialog) closeEditor();
    });
    elements.detailDialog.addEventListener("close", () => {
      if (!elements.editorDialog.open && !elements.mobileDetailDialog.open) {
        document.body.classList.remove("modal-open");
      }
    });
    elements.mobileDetailDialog.addEventListener("close", () => {
      if (!elements.detailDialog.open && !elements.editorDialog.open) {
        document.body.classList.remove("modal-open");
      }
    });
    elements.editorDialog.addEventListener("close", () => {
      if (!elements.detailDialog.open) document.body.classList.remove("modal-open");
    });

    document.addEventListener("keydown", (event) => {
      if (
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)
      ) {
        event.preventDefault();
        elements.searchInput.focus();
      }
      if (event.key === "Escape") {
        if (elements.editorDialog.open) closeEditor();
        else if (elements.mobileDetailDialog.open) closeMobileDetail();
        else if (elements.detailDialog.open) closeDetail();
      }
    });

    window.addEventListener("hashchange", openFromHash);
  }

  function openFromHash() {
    const params = new URLSearchParams(location.search);
    if (location.hash === "#new" || params.get("view") === "new") {
      if (!elements.editorDialog.open) openEditor();
      return;
    }
    const mobileMatch = location.hash.match(/^#mobile\/(.+)$/);
    if (mobileMatch) {
      const mobileId = decodeURIComponent(mobileMatch[1]);
      if (!elements.mobileDetailDialog.open) openMobileDetail(mobileId);
      return;
    }
    const match = location.hash.match(/^#record\/(.+)$/);
    if (!match) return;
    const recordId = decodeURIComponent(match[1]);
    if (!elements.detailDialog.open) openRecord(recordId);
  }

  restorePreferences();
  bindEvents();
  render();
  openFromHash();
})();

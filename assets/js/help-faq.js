(function () {
  const items = Array.from(document.querySelectorAll("[data-faq-item]"));
  const groups = Array.from(document.querySelectorAll("[data-faq-group]"));
  const chips = Array.from(document.querySelectorAll("[data-faq-topic-chip]"));
  const results = document.querySelector("[data-faq-results-count]");
  const emptyState = document.querySelector("[data-faq-empty]");

  if (items.length === 0) return;

  const params = new URLSearchParams(window.location.search);
  let activeTopic = (params.get("topic") || "all").trim();

  const normalize = (value) => value.toLowerCase().trim();

  function syncUrl() {
    const nextParams = new URLSearchParams(window.location.search);

    if (activeTopic && normalize(activeTopic) !== "all") {
      nextParams.set("topic", activeTopic);
    } else {
      nextParams.delete("topic");
    }

    const nextSearch = nextParams.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
    window.history.replaceState({}, "", nextUrl);
  }

  function syncChips() {
    chips.forEach((chip) => {
      const isActive = normalize(chip.dataset.faqTopic || "all") === normalize(activeTopic);
      chip.setAttribute("aria-pressed", isActive ? "true" : "false");
      chip.classList.toggle("is-active", isActive);
    });
  }

  function applyFilters() {
    const normalizedTopic = normalize(activeTopic || "all");
    let visibleCount = 0;

    items.forEach((item) => {
      const topic = normalize(item.dataset.faqTopic || "");
      const visible = activeTopic === "all" || topic === normalize(activeTopic);
      item.hidden = !visible;
      if (visible) visibleCount += 1;
    });

    groups.forEach((group) => {
      const visibleItems = group.querySelectorAll("[data-faq-item]:not([hidden])");
      group.hidden = visibleItems.length === 0;
    });

    if (results) {
      results.innerHTML = visibleCount === 1 ? "<strong>1</strong> answer" : `<strong>${visibleCount}</strong> answers`;
    }

    if (emptyState) {
      emptyState.classList.toggle("is-visible", visibleCount === 0);
    }

    syncChips();
  }

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      activeTopic = chip.dataset.faqTopic || "all";
      applyFilters();
      syncUrl();
    });
  });

  function openLinkedAnswer() {
    const id = location.hash.slice(1);
    if (!/^answer-\d+$/.test(id)) return;
    const answer = document.getElementById(id);
    if (!answer) return;
    activeTopic = 'all';
    applyFilters();
    answer.open = true;
    answer.scrollIntoView();
  }
  window.addEventListener('hashchange', openLinkedAnswer);
  applyFilters();
  openLinkedAnswer();
})();

import { pageView } from './page-view.js';
import { mountLectures } from './lecture-view.js';
import { cleanRules, defaults, RULES_KEY, SEARCH_URL } from './settings.js';
import { coverURL, keywordGroups, matchesKeywords, normalize, parseSearchResults, searchURL, terms } from './search.js';
import { clearRules as resetRules, fillRules, mountPresets, readRules } from './preset-ui.js';

export async function installContent(settings, connect) {
  const isSearchHost = location.hostname === 'search.bilibili.com';
  const isEntryPath = () => location.pathname === '/' || location.pathname === '/index.html';
  const goToSearch = () => {
    if (isSearchHost || !isEntryPath()) return false;
    location.replace(SEARCH_URL);
    return true;
  };

  if (goToSearch()) return;
  if (document.readyState === 'loading') {
    await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
  }

  const videoAttribute = 'data-bili-rec-toggle-video';
  const controlId = 'bili-rec-toggle-control';
  const root = document.documentElement;
  if (document.getElementById(controlId)) return;

  const style = document.createElement('style');
  style.textContent = `
    html[${videoAttribute}] .right-container :is(
      .recommend-list-v1 .rec-list,
      .recommend-list-v1 .rec-footer,
      .recommend-list-v1 .next-play :is(.video-page-card-small, .video-page-operator-card-small, .split-line),
      .recommend-list-container .rec-list,
      .recommend-list-container .rec-footer,
      .recommend-list-container .recommend-video-card,
      #reco_list .rec-list,
      #reco_list .rec-footer,
      #reco_list .next-play :is(.video-page-card-small, .video-page-operator-card-small, .split-line)
    ) {
      display: none !important;
    }

    .search-entry-page:has(> #${controlId}) {
      box-sizing: border-box;
      height: auto;
      min-height: calc(100vh - 64px);
      padding: clamp(55px, 14vh, 145px) 14px 32px;
    }

    .search-entry-page:has(> #${controlId}) .search-center {
      position: relative;
      top: auto;
      left: auto;
      transform: none;
      width: min(100%, 680px);
      margin: 0 auto;
      z-index: 2;
    }

    #${controlId} {
      display: block;
      width: min(100%, 900px);
      margin: 18px auto 0;
      position: relative;
      z-index: 1;
    }
  `;
  (document.head || root).append(style);

  function watchPage(update) {
    new MutationObserver(update).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('popstate', update);
    window.addEventListener('pageshow', update);
    window.navigation?.addEventListener('currententrychange', update);
    update();
  }

  if (!isSearchHost) {
    watchPage(() => {
      if (goToSearch()) return;
      root.toggleAttribute(videoAttribute, /^\/video\/(?:BV[\w]+|av\d+)\/?$/i.test(location.pathname));
    });
    return;
  }

  const control = document.createElement('div');
  control.id = controlId;
  const shadow = control.attachShadow({ mode: 'open' });
  shadow.innerHTML = pageView;
  mountLectures(shadow);
  const button = shadow.querySelector('.toggle');
  const label = shadow.querySelector('.label');
  let hidden = true;
  const discovery = installDiscovery();

  function updatePage() {
    const blankSearch = (isEntryPath() || location.pathname === '/all')
      && !new URLSearchParams(location.search).get('keyword')?.trim();
    const entry = blankSearch ? document.querySelector('.search-entry-page') : null;
    if (entry && control.parentNode !== entry) {
      entry.append(control);
      if (!hidden) discovery.show();
    } else if (!entry && control.isConnected) {
      setHidden(true);
      control.remove();
    }
  }

  function render() {
    button.setAttribute('aria-pressed', String(!hidden));
    label.textContent = hidden ? '推荐：关' : '推荐：开';
    button.title = hidden ? '点击显示随机推荐' : '点击隐藏随机推荐';
    if (hidden) {
      discovery.panel.hidden = true;
    } else if (control.isConnected) {
      discovery.show();
    }
  }

  // 搜索结果和空白搜索页可在同一文档内切换。
  watchPage(updatePage);

  function setHidden(value) {
    hidden = value;
    render();
  }

  render();
  button.disabled = false;
  button.addEventListener('click', () => setHidden(!hidden));
  window.addEventListener('pageshow', event => {
    if (event.persisted) setHidden(true);
  });
  connect?.(value => {
    if (!control.isConnected) return undefined;
    if (typeof value === 'boolean') setHidden(!value);
    return !hidden;
  });

  function installDiscovery() {
    const panel = shadow.querySelector('.discovery');
    const form = panel.querySelector('form');
    const filters = panel.querySelector('details');
    const results = panel.querySelector('.cards');
    const message = panel.querySelector('.discovery-status');
    const reroll = panel.querySelector('.reroll');
    const save = form.querySelector('[type="submit"]');
    const clearRules = form.querySelector('.clear-rules');
    const regions = [1, 3, 4, 36, 129, 160, 188, 202, 211];
    const cache = new Map();
    const seen = new Set();
    let rules = { ...defaults };
    let loading = false;
    let loaded = false;
    let pendingDraw;

    const ready = settings.getRules().then(value => {
      rules = value;
      fillRules(form, rules);
    }).catch(() => {});

    function shuffled(items) {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function selectVideos(pool) {
      const include = keywordGroups(rules.include);
      const exclude = keywordGroups(rules.exclude);
      const allow = new Set(terms(rules.allow));
      const block = new Set(terms(rules.block));
      const min = rules.min === '' ? 0 : Number(rules.min) * 60;
      const max = rules.max === '' ? Infinity : Number(rules.max) * 60;
      return shuffled(pool.filter(video => {
        const author = normalize(video.author);
        const matches = names => names.has(author) || names.has(video.uid);
        return (video.duration === null ? min === 0 && max === Infinity : video.duration >= min && video.duration <= max)
          && (!include.length || matchesKeywords(video.title, include))
          && !matchesKeywords(video.title, exclude)
          && (!allow.size || matches(allow))
          && !matches(block);
      }));
    }

    function toVideo(item, source) {
      if (!/^BV[A-Za-z0-9]{10}$/.test(item?.bvid)
          || typeof item.title !== 'string'
          || typeof item.owner?.name !== 'string'
          || !Number.isFinite(item.duration)) return null;

      return {
        id: item.bvid,
        title: item.title,
        author: item.owner.name,
        uid: String(item.owner.mid ?? ''),
        duration: item.duration,
        category: typeof item.tname === 'string' ? item.tname : '',
        cover: coverURL(item.pic),
        source,
      };
    }

    async function fetchVideos(url, parse) {
      const cached = cache.get(url);
      if (cached && Date.now() - cached.time < 180_000) return cached.videos;

      const response = await fetch(url, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const videos = await parse(response);
      if (cache.size >= 48) cache.delete(cache.keys().next().value);
      cache.set(url, { time: Date.now(), videos });
      return videos;
    }

    function fetchFeed(path, source) {
      return fetchVideos('https://api.bilibili.com/x/web-interface/' + path, async response => {
        const payload = await response.json();
        const items = payload.data?.archives ?? payload.data?.list;
        if (payload.code !== 0 || !Array.isArray(items)) throw new Error('Invalid video list');
        return items.map(item => toVideo(item, source)).filter(Boolean);
      });
    }

    function searchVideos(keyword, page) {
      return fetchVideos(searchURL(keyword, page), async response => parseSearchResults(await response.text()));
    }

    function candidateJobs(currentRules) {
      const groups = shuffled(keywordGroups(currentRules.include)).slice(0, 3);
      if (groups.length) {
        const queries = new Map();
        function add(keyword, page) {
          if (queries.size < 5) queries.set(searchURL(keyword, page), { keyword, page });
        }

        for (const group of groups) add(group.join(' '), 1);
        for (const group of groups) {
          if (group.length > 1) add(shuffled(group)[0], 1);
        }
        const extraPages = shuffled([2, 3, 4, 5]);
        for (const group of groups.slice(0, 2)) add(group.join(' '), extraPages.pop());
        if (groups.length === 1) add(groups[0].join(' '), extraPages.pop());

        return [...queries.values()].map(({ keyword, page }) => searchVideos(keyword, page));
      }

      const jobs = [];
      if (currentRules.source !== 'popular') {
        const count = currentRules.source === 'recent' ? 5 : 4;
        for (const rid of shuffled(regions).slice(0, count)) {
          const page = 1 + Math.floor(Math.random() * 8);
          jobs.push(fetchFeed('newlist?rid=' + rid + '&pn=' + page + '&ps=24', '新投稿'));
        }
      }
      if (currentRules.source !== 'recent') {
        const count = currentRules.source === 'popular' ? 4 : 1;
        for (const page of shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, count)) {
          jobs.push(fetchFeed('popular?pn=' + page + '&ps=24', '热门'));
        }
      }
      return jobs;
    }

    function formatDuration(seconds) {
      const minutes = Math.floor(seconds / 60);
      const tail = String(seconds % 60).padStart(2, '0');
      if (minutes < 60) return minutes + ':' + tail;
      return Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0') + ':' + tail;
    }

    function videoCard(video) {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.className = 'card';
      link.href = 'https://www.bilibili.com/video/' + video.id + '/';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.innerHTML = '<div class="cover"><span class="duration"></span></div>'
        + '<div class="card-body"><div class="card-title"></div><div class="card-meta"></div></div>';
      const duration = link.querySelector('.duration');
      duration.hidden = video.duration === null;
      if (!duration.hidden) duration.textContent = formatDuration(video.duration);
      link.querySelector('.card-title').textContent = video.title;
      link.querySelector('.card-meta').textContent = [video.author, video.category, video.source].filter(Boolean).join(' · ');
      if (video.cover) {
        const image = document.createElement('img');
        image.alt = '';
        image.loading = 'lazy';
        image.referrerPolicy = 'no-referrer';
        image.crossOrigin = 'anonymous';
        image.addEventListener('error', () => image.remove(), { once: true });
        image.src = video.cover;
        link.querySelector('.cover').prepend(image);
      }
      li.append(link);
      return li;
    }

    async function draw(note = '') {
      if (loading) {
        pendingDraw = note;
        return;
      }
      loading = true;
      reroll.disabled = save.disabled = clearRules.disabled = true;
      results.setAttribute('aria-busy', 'true');
      results.replaceChildren();
      message.textContent = '正在抽样…';

      try {
        await ready;
        const currentRules = rules;
        const usingKeywords = keywordGroups(currentRules.include).length > 0;
        message.textContent = usingKeywords ? '正在按关键词查找…' : '正在抽样…';
        const responses = await Promise.allSettled(candidateJobs(currentRules));
        if (rules !== currentRules) return;
        const available = responses.filter(response => response.status === 'fulfilled');
        const pool = new Map(available.flatMap(response => response.value).map(video => [video.id, video]));
        const matches = selectVideos([...pool.values()]).filter(video => !seen.has(video.id));
        const batch = matches.slice(0, 12);
        if (!available.length) {
          message.textContent = '暂时取不到公开视频，可以再点一次「换一批」。';
        } else if (!batch.length) {
          message.textContent = usingKeywords
            ? '这一批搜索结果没有符合全部条件的新视频。可以再换一批，或放宽筛选规则。'
            : '这批没有符合条件的新视频。可以再抽一批，或放宽筛选规则。';
        } else {
          results.append(...batch.map(videoCard));
          batch.forEach(video => seen.add(video.id));
          if (seen.size > 240) [...seen].slice(0, seen.size - 240).forEach(id => seen.delete(id));
          message.textContent = (usingKeywords ? '找到 ' : '抽到 ') + batch.length + ' 条视频';
          if (available.length < responses.length) message.textContent += '，部分来源暂不可用';
          message.textContent += '。';
        }
        if (note) message.textContent += ' ' + note;
        loaded = true;
      } finally {
        results.removeAttribute('aria-busy');
        reroll.disabled = save.disabled = clearRules.disabled = false;
        loading = false;
        if (pendingDraw !== undefined) {
          const nextNote = pendingDraw;
          pendingDraw = undefined;
          void draw(nextNote);
        }
      }
    }

    function show() {
      panel.hidden = false;
      if (!loaded) void draw();
    }
    reroll.addEventListener('click', () => void draw());
    clearRules.addEventListener('click', () => resetRules(form));

    function changeRules(next, note = '') {
      rules = next;
      fillRules(form, rules);
      seen.clear();
      loaded = false;
      filters.open = false;
      if (!panel.hidden && control.isConnected) void draw(note);
    }

    async function apply(next) {
      await ready;
      next = cleanRules(next);
      let note = '';
      try {
        // Set the current value before the extension's storage event arrives.
        rules = next;
        await settings.setRules(next);
      } catch {
        note = '规则仅在当前页面生效，未能保存。';
      }
      changeRules(next, note);
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (loading) return;
      try {
        void apply(readRules(form));
      } catch (error) {
        message.textContent = error.message;
      }
    });
    mountPresets(shadow, form, settings, async next => {
      await apply(next);
      if (hidden) setHidden(false);
    });
    settings.subscribe(changes => {
      if (!changes[RULES_KEY]) return;
      const next = cleanRules(changes[RULES_KEY].newValue);
      if (JSON.stringify(next) !== JSON.stringify(rules)) changeRules(next);
    });
    return { panel, show };
  }
}

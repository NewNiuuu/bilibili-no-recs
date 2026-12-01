import { SEARCH_URL } from './settings.js';

export function normalize(value) { return value.normalize('NFKC').trim().toLowerCase(); }

export function terms(value) {
  return [...new Set(value.split(/[\n,，、]+/u).map(normalize).filter(Boolean))];
}

export function keywordGroups(value) {
  return terms(value).map(term => {
    const pieces = term.split('&&').map(piece => piece.trim());
    return pieces.every(Boolean) ? [...new Set(pieces)] : [term];
  });
}

// Each group is AND; comma-separated groups are OR.
export function matchesKeywords(title, groups) {
  const normalized = normalize(title);
  return groups.some(group => group.every(term => normalized.includes(term)));
}

export function durationInSeconds(value) {
  const text = value.trim();
  if (!/^\d{1,4}(?::[0-5]\d){1,2}$/.test(text)) return null;
  return text.split(':').reduce((total, part) => 60 * total + Number(part), 0);
}

export function coverURL(value) {
  if (!/^(?:https?:)?\/\/i[0-9]+\.hdslb\.com\//.test(value ?? '')) return '';
  return new URL(value.replace(/^http:/, 'https:'), SEARCH_URL).href;
}

export function searchURL(keyword, page) {
  const url = new URL(SEARCH_URL);
  url.searchParams.set('keyword', keyword);
  if (page > 1) url.searchParams.set('page', page);
  return url.href;
}

export function parseSearchResults(html, doc = document) {
  const template = doc.createElement('template');
  // Template contents stay inert. Only fields from matching video cards are copied.
  template.innerHTML = html;
  const videos = [];
  for (const card of template.content.querySelectorAll('.bili-video-card')) {
    const heading = card.querySelector('.bili-video-card__info--tit');
    const href = heading?.closest('a')?.getAttribute('href') ?? '';
    const id = href.match(/(?:^|bilibili\.com)\/video\/(BV[A-Za-z0-9]{10})(?=[/?#]|$)/)?.[1];
    const title = (heading?.getAttribute('title') || heading?.textContent || '').trim();
    if (!id || !title) continue;

    const author = card.querySelector('.bili-video-card__info--author');
    const profile = author?.closest('a')?.getAttribute('href') ?? '';
    const duration = card.querySelector('.bili-video-card__stats__duration')?.textContent ?? '';
    const cover = card.querySelector('.bili-video-card__cover img');
    const picture = cover?.getAttribute('src') || cover?.getAttribute('data-src')
      || card.querySelector('.bili-video-card__cover source')?.getAttribute('srcset');
    videos.push({
      id,
      title,
      author: author?.textContent.trim() ?? '',
      uid: profile.match(/space\.bilibili\.com\/(\d+)(?=[/?#]|$)/)?.[1] ?? '',
      duration: durationInSeconds(duration),
      category: '',
      cover: coverURL(picture),
      source: '关键词搜索',
    });
  }
  return videos;
}

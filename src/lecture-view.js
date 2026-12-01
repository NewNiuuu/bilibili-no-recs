import { lectures, lectureTotals } from './lecture-catalog.js';

function element(tag, className, value) {
  const node = document.createElement(tag);
  node.className = className;
  if (value) node.textContent = value;
  return node;
}

function courseCard(lecture) {
  const { count, hours } = lectureTotals(lecture);
  const card = element('li', 'lecture-card');
  const details = element('div', 'lecture-details');
  details.append(
    element('h3', 'lecture-title', lecture.title),
    element('p', 'lecture-meta', [lecture.school, lecture.lecturer, lecture.language].filter(Boolean).join(' · ')),
    element('p', 'lecture-duration', `${lecture.subject} · 约 ${hours} 小时 · ${count} 节`),
  );

  const links = element('div', 'lecture-actions');
  for (const part of lecture.parts) {
    const link = element('a', 'lecture-link', part.label ?? '看课程');
    link.href = 'https://www.bilibili.com/video/' + part.id + '/';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', lecture.title + ' · ' + link.textContent);
    links.append(link);
  }
  card.append(details, links);
  return card;
}

export function mountLectures(shadow) {
  const toggle = shadow.querySelector('.sleep-toggle');
  const panel = shadow.querySelector('.lecture-library');
  const discovery = shadow.querySelector('.discovery-feed');
  const filters = panel.querySelector('.lecture-filters');
  const list = panel.querySelector('.lecture-list');
  const subjects = ['全部', ...new Set(lectures.map(course => course.subject))];

  function showSubject(subject) {
    for (const button of filters.children) {
      button.setAttribute('aria-pressed', String(button.textContent === subject));
    }
    list.replaceChildren(...lectures.filter(course => subject === '全部' || course.subject === subject).map(courseCard));
  }

  for (const subject of subjects) {
    const button = element('button', 'lecture-filter', subject);
    button.type = 'button';
    button.addEventListener('click', () => showSubject(subject));
    filters.append(button);
  }
  showSubject('全部');

  toggle.addEventListener('click', () => {
    const open = panel.hidden;
    panel.hidden = !open;
    discovery.hidden = open;
    toggle.setAttribute('aria-expanded', String(open));
  });
}

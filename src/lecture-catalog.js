export const lectures = [
  {
    subject: '历史',
    title: '中国古代史',
    school: '北京大学',
    lecturer: '阎步克、邓小南、张帆',
    parts: [
      { label: '上部', id: 'BV1bPnLztEX9', count: 97, seconds: 197040 },
      { label: '下部', id: 'BV1ztn7zSEQi', count: 72, seconds: 86365 },
    ],
  },
  {
    subject: '哲学',
    title: '西方哲学史',
    school: '武汉大学',
    lecturer: '赵林',
    parts: [{ id: 'BV1GP4y1m78b', count: 107, seconds: 217243 }],
  },
  {
    subject: '建筑',
    title: '罗马建筑',
    school: '耶鲁大学',
    lecturer: 'Diana E. E. Kleiner',
    language: '英语 · 双语字幕',
    parts: [{ id: 'BV1ME411N7g7', count: 23, seconds: 99479 }],
  },
  {
    subject: '建筑',
    title: '中国建筑史',
    school: '清华大学',
    lecturer: '王贵祥等',
    parts: [{ id: 'BV1vz4y1X7ZX', count: 114, seconds: 74714 }],
  },
  {
    subject: '美术',
    title: '西方美术欣赏',
    school: '华东师范大学',
    lecturer: '孙乃树',
    parts: [{ id: 'BV1A4411j7g1', count: 60, seconds: 72484 }],
  },
  {
    subject: '数学',
    title: '线性代数',
    school: '麻省理工学院',
    lecturer: 'Gilbert Strang',
    language: '英语 · 双语字幕',
    parts: [{ id: 'BV1hm4y1L7t9', count: 34, seconds: 96708 }],
  },
  {
    subject: '物理学',
    title: '普通物理',
    school: '清华大学',
    lecturer: '杨振宁',
    parts: [{ id: 'BV1enWUziE6U', count: 30, seconds: 153558 }],
  },
  {
    subject: '经济学',
    title: '经济学原理 · 微观',
    school: '台湾大学',
    lecturer: '林明仁',
    parts: [{ id: 'BV1d5411X7XM', count: 26, seconds: 169108 }],
  },
];

export function lectureTotals(lecture) {
  const count = lecture.parts.reduce((total, part) => total + part.count, 0);
  const seconds = lecture.parts.reduce((total, part) => total + part.seconds, 0);
  return { count, hours: Math.round(seconds / 3600) };
}

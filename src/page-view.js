import { presetEditor, ruleFields } from './preset-ui.js';

export const pageView = `
    <style>
      .toolbar { display: flex; justify-content: center; }
      .toolbar button {
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 9px 13px;
        border-radius: 24px;
        border: 1px solid #dedfe4;
        box-shadow: 0 3px 16px #17192624;
        background: #fff;
        color: #262831;
        font: 600 13px/1.25 -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
        cursor: pointer;
      }
      button:focus-visible { outline: 2px solid #007da6; outline-offset: 3px; }
      button:disabled { cursor: wait; }
      .dot { width: 8px; height: 8px; border-radius: 50%; background: #006f91; }
      [aria-pressed="false"] .dot { background: #666b77; }
      [hidden] { display: none !important; }
      :host { color-scheme: light; }
      .discovery {
        box-sizing: border-box;
        width: 100%;
        margin-top: 20px;
        border: 1px solid #e0e9e5;
        border-radius: 20px;
        overflow: hidden;
        background: #f5f8f6;
        color: #142e27;
        font: 14px/1.5 -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
      }
      .cinema {
        padding: 18px 24px;
        background: #fff;
        border-bottom: 1px solid #e0e9e5;
      }
      .cinema h2 { font-size: 17px; margin: 0 0 10px; }
      .cinema-links {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
      }
      .cinema-links :is(a, button.sleep-toggle) {
        padding: 10px;
        color: #155b45;
        background: #edf6f0;
        border: 1px solid #d9e6df;
        border-radius: 9px;
        font-weight: 650;
        text-align: center;
        text-decoration: none;
      }
      .cinema-links :is(a, button.sleep-toggle):hover { border-color: #45816b; }
      .cinema-links button.sleep-toggle[aria-expanded="true"] {
        background: #155b45;
        border-color: #155b45;
        color: #fff;
      }
      .cinema-links a:focus-visible, .lecture-link:focus-visible {
        outline: 2px solid #155b45;
        outline-offset: 2px;
      }
      .cinema-links button.sleep-toggle { font-weight: 650; }
      .lecture-library { padding: 20px 24px 25px; }
      .lecture-library h2 { font-size: 21px; }
      .lecture-filters {
        display: flex;
        gap: 7px;
        flex-wrap: wrap;
        margin: 14px 0;
      }
      .lecture-filters button[aria-pressed="true"] {
        color: #fff;
        background: #155b45;
        border-color: #155b45;
      }
      .lecture-list { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
      .lecture-card {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        align-items: center;
        padding: 12px 14px;
        border: 1px solid #e0e9e5;
        border-radius: 10px;
        background: #fff;
      }
      .lecture-title { margin: 0; font-size: 16px; }
      .lecture-meta, .lecture-duration { margin: 2px 0 0; color: #50655d; font-size: 13px; }
      .lecture-actions { display: flex; flex-wrap: wrap; flex: none; gap: 6px; }
      .lecture-link {
        padding: 6px 9px;
        color: #155b45;
        background: #edf6f0;
        border: 1px solid #d9e6df;
        border-radius: 7px;
        text-decoration: none;
      }
      .lecture-link:hover { border-color: #45816b; }
      .discover-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 25px 24px 18px;
        background: #fff;
        border-bottom: 1px solid #e0e9e5;
      }
      h2 { font-size: 26px; line-height: 1.2; margin: 0 0 6px; }
      .discover-head p { margin: 0; color: #50655d; }
      .preset-quick { margin: 10px 0; justify-content: center; }
      .preset-quick[hidden] { display: none; }
      .preset-message { color: #50655d; margin: 0 0 10px; text-align: center; font: 13px/1.4 -apple-system, sans-serif; }
      .preset-message:empty { display: none; }
      .preset-editor {
        display: grid;
        gap: 8px;
        border-top: 1px solid #d9e6df;
        padding-top: 12px;
        margin-top: 12px;
      }
      .preset-editor label { display: grid; gap: 4px; max-width: 330px; }
      .preset-editor :is(input, select) {
        color: #142e27;
        background: #fafcfb;
        border: 1px solid #c9d9d2;
        border-radius: 7px;
        padding: 6px 8px;
        font: inherit;
      }
      .actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
      .discover-body { padding: 18px 24px 25px; }
      :is(.discovery, .preset-quick) button {
        border: 1px solid #c9d9d2;
        border-radius: 9px;
        background: #fff;
        color: #123b2c;
        padding: 7px 12px;
        font: inherit;
        font-weight: 650;
        cursor: pointer;
      }
      .discovery button:disabled { opacity: .6; }
      .discovery .primary { color: #fff; background: #155b45; border-color: #155b45; }
      .discovery button:hover:not(:disabled) { filter: brightness(.95); }
      .discovery-status { color: #50655d; margin: 0; min-height: 1.5em; }
      details {
        margin-bottom: 13px;
        padding: 10px 13px;
        border: 1px solid #d9e6df;
        background: #fff;
        border-radius: 11px;
      }
      summary { cursor: pointer; font-weight: 650; }
      .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 12px; margin: 12px 0; }
      .form-grid label { display: grid; gap: 4px; align-content: start; }
      .form-grid :is(input, select, textarea) {
        box-sizing: border-box;
        width: 100%;
        color: #142e27;
        background: #fafcfb;
        border: 1px solid #c9d9d2;
        border-radius: 7px;
        padding: 6px 8px;
        font: inherit;
      }
      textarea { resize: vertical; }
      .filter-help { color: #50655d; margin: 9px 0; }
      .cards {
        list-style: none;
        padding: 0;
        margin: 12px 0 0;
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
      }
      .cards li { min-width: 0; }
      .card {
        display: block;
        height: 100%;
        text-decoration: none;
        color: inherit;
        background: #fff;
        border: 1px solid #e0e9e5;
        border-radius: 12px;
        overflow: hidden;
      }
      .card:hover { border-color: #45816b; }
      .card:focus-visible, summary:focus-visible {
        outline: 2px solid #155b45;
        outline-offset: 2px;
      }
      .cover { position: relative; aspect-ratio: 16 / 9; background: #dde9e2; }
      .cover img { display: block; width: 100%; height: 100%; object-fit: cover; }
      .duration {
        position: absolute;
        right: 7px;
        bottom: 7px;
        padding: 1px 6px;
        border-radius: 5px;
        background: #13291fe8;
        color: #fff;
        font-variant-numeric: tabular-nums;
      }
      .card-body { padding: 8px 10px 10px; }
      .card-title {
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        font-weight: 650;
      }
      .card-meta {
        margin-top: 4px;
        color: #50655d;
        font-size: 12px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      @media (max-width: 650px) {
        .cinema, .lecture-library, .discover-head, .discover-body { padding-inline: 14px; }
        .cinema-links { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .lecture-card { flex-wrap: wrap; }
        .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 390px) {
        .cards, .form-grid { grid-template-columns: minmax(0, 1fr); }
      }
    </style>
    <div class="toolbar">
      <button type="button" class="toggle" aria-label="显示随机推荐" aria-pressed="false" aria-controls="bili-discovery" disabled>
        <span class="dot" aria-hidden="true"></span>
        <span class="label">推荐：关</span>
      </button>
    </div>
    <div class="preset-quick actions" aria-label="一键加载筛选预设" hidden></div>
    <p class="preset-message" role="status"></p>
    <section class="discovery" id="bili-discovery" aria-label="推荐内容" hidden>
      <nav class="cinema" aria-label="B 站放映厅">
        <h2>放映厅</h2>
        <div class="cinema-links">
          <a href="https://www.bilibili.com/movie/" target="_blank" rel="noopener noreferrer">电影</a>
          <a href="https://www.bilibili.com/tv/" target="_blank" rel="noopener noreferrer">电视剧</a>
          <a href="https://www.bilibili.com/documentary/" target="_blank" rel="noopener noreferrer">纪录片</a>
          <button type="button" class="sleep-toggle" aria-controls="bili-lecture-library" aria-expanded="false">睡觉💤</button>
        </div>
      </nav>
      <section class="lecture-library" id="bili-lecture-library" aria-labelledby="bili-lecture-title" hidden>
        <h2 id="bili-lecture-title">大学长课</h2>
        <div class="lecture-filters" role="group" aria-label="按学科筛选"></div>
        <ul class="lecture-list" aria-label="课程"></ul>
      </section>
      <div class="discovery-feed">
        <header class="discover-head">
          <div>
            <h2>随机发现</h2>
            <p>按关键词查找，或从公开投稿与热门中抽样</p>
          </div>
        </header>
        <div class="discover-body">
          <details>
            <summary>筛选规则</summary>
            <form>
              ${ruleFields}
              <div class="actions">
                <button type="submit" class="primary">保存并抽样</button>
                <button type="button" class="clear-rules">清空条件</button>
              </div>
            </form>
            ${presetEditor}
          </details>
          <div class="actions">
            <button type="button" class="primary reroll">换一批</button>
            <p class="discovery-status" role="status"></p>
          </div>
          <ul class="cards" aria-label="抽样结果"></ul>
        </div>
      </div>
    </section>
  `;

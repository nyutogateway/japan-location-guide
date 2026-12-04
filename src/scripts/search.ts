/**
 * 施設一覧のクライアントサイド検索。
 * URLパラメータ: s=キーワード, area=, type=, cond=（複数可）, page=
 * 同じ分類内は OR、分類どうしは AND（元のWordPress版 tax_query と同じ挙動）。
 */
const PER_PAGE = 10;
type Key = 'area' | 'type' | 'cond';
const KEYS: Key[] = ['area', 'type', 'cond'];

const norm = (s: string) => s.normalize('NFKC').toLowerCase().trim();

interface State {
  s: string;
  area: string[];
  type: string[];
  cond: string[];
  page: number;
}

function readState(): State {
  const p = new URLSearchParams(location.search);
  // 旧URL互換: area[]=... 形式も受け付ける
  const all = (k: string) => [...p.getAll(k), ...p.getAll(`${k}[]`)].filter(Boolean);
  return {
    s: p.get('s') ?? '',
    area: all('area'),
    type: all('type'),
    cond: all('cond'),
    page: Math.max(1, parseInt(p.get('page') ?? '1', 10) || 1),
  };
}

function writeState(st: State, push: boolean) {
  const p = new URLSearchParams();
  if (st.s) p.set('s', st.s);
  KEYS.forEach((k) => st[k].forEach((v) => p.append(k, v)));
  if (st.page > 1) p.set('page', String(st.page));
  const qs = p.toString();
  const url = location.pathname + (qs ? `?${qs}` : '');
  if (push) history.pushState(null, '', url);
  else history.replaceState(null, '', url);
}

export function initSearch() {
  const form = document.querySelector<HTMLFormElement>('.js-search-form');
  const panel = document.querySelector<HTMLDetailsElement>('.js-search-panel');
  const items = [...document.querySelectorAll<HTMLElement>('.js-result-item')];
  const countEl = document.querySelector('.js-result-count')!;
  const emptyEl = document.querySelector<HTMLElement>('.js-result-empty')!;
  const pager = document.querySelector<HTMLElement>('.js-pager')!;
  const chips = document.querySelector<HTMLElement>('.js-active-filters')!;
  const labels: Record<Key, Record<string, string>> = JSON.parse(
    document.getElementById('search-labels')?.textContent ?? '{}',
  );
  if (!form) return;

  const data = items.map((el) => ({
    el,
    area: (el.dataset.area ?? '').split(' '),
    type: (el.dataset.type ?? '').split(' '),
    cond: (el.dataset.cond ?? '').split(' '),
    text: el.dataset.text ?? '',
  }));

  function syncForm(st: State) {
    const kw = form!.elements.namedItem('s') as HTMLInputElement;
    if (document.activeElement !== kw) kw.value = st.s; // 入力中は上書きしない
    form!.querySelectorAll<HTMLInputElement>('input[type=checkbox]').forEach((cb) => {
      cb.checked = (st[cb.name as Key] ?? []).includes(cb.value);
    });
    // ヘッダーの検索窓にもキーワードを反映
    document.querySelectorAll<HTMLInputElement>('.c-head-search input[name=s]').forEach((i) => (i.value = st.s));
  }

  function stateFromForm(): State {
    const fd = new FormData(form!);
    return {
      s: String(fd.get('s') ?? '').trim(),
      area: fd.getAll('area').map(String),
      type: fd.getAll('type').map(String),
      cond: fd.getAll('cond').map(String),
      page: 1,
    };
  }

  let rendered = false;
  function render(st: State) {
    const words = norm(st.s).split(/\s+/).filter(Boolean);
    const hits = data.filter(
      (d) =>
        KEYS.every((k) => st[k].length === 0 || st[k].some((v) => d[k].includes(v))) &&
        words.every((w) => d.text.includes(w)),
    );
    const pages = Math.max(1, Math.ceil(hits.length / PER_PAGE));
    const page = Math.min(st.page, pages);
    const visible = new Set(hits.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((d) => d.el));
    data.forEach((d) => (d.el.hidden = !visible.has(d.el)));
    // 表示が切り替わったカードを順にふわっと出す（初回表示はスクロール出現に任せる）
    if (rendered) {
      let i = 0;
      data.forEach((d) => {
        d.el.classList.remove('is-refresh');
        if (!visible.has(d.el)) return;
        void d.el.offsetWidth;
        d.el.style.setProperty('--i', String(i++));
        d.el.classList.add('is-refresh');
      });
    }
    rendered = true;

    countEl.textContent = String(hits.length);
    emptyEl.hidden = hits.length > 0;

    // 適用中の条件をチップで表示（クリックで解除）
    chips.innerHTML = '';
    const addChip = (text: string, remove: () => void) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'c-tag is-removable';
      b.textContent = text;
      b.setAttribute('aria-label', `${text} の条件を解除`);
      b.addEventListener('click', remove);
      li.append(b);
      chips.append(li);
    };
    if (st.s) addChip(`「${st.s}」`, () => update({ ...st, s: '', page: 1 }));
    KEYS.forEach((k) =>
      st[k].forEach((v) =>
        addChip(labels[k]?.[v] ?? v, () => update({ ...st, [k]: st[k].filter((x) => x !== v), page: 1 })),
      ),
    );

    // ページャー
    pager.hidden = pages <= 1;
    pager.innerHTML = '';
    if (pages > 1) {
      const mk = (label: string, p: number, cls: string, active = false) => {
        const a = document.createElement('a');
        a.href = '#';
        a.textContent = label;
        a.className = cls + (active ? ' is-active' : '');
        if (active) a.setAttribute('aria-current', 'page');
        a.addEventListener('click', (e) => {
          e.preventDefault();
          update({ ...st, page: p }, true);
          document.querySelector('.js-result-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        return a;
      };
      if (page > 1) pager.append(mk('←', page - 1, 'c-pager-arrow'));
      const ul = document.createElement('ul');
      ul.className = 'c-pager-item-list';
      for (let i = 1; i <= pages; i++) {
        const li = document.createElement('li');
        li.append(mk(String(i), i, 'c-pager-item', i === page));
        ul.append(li);
      }
      pager.append(ul);
      if (page < pages) pager.append(mk('→', page + 1, 'c-pager-arrow'));
    }
  }

  function update(st: State, push = true) {
    writeState(st, push);
    syncForm(st);
    render(st);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    update(stateFromForm());
    if (panel) panel.open = false;
  });
  // チェックを変えた時点で即時に結果を更新（URLは置き換えのみ）
  form.addEventListener('change', (e) => {
    if ((e.target as HTMLElement).matches('input[type=checkbox]')) update(stateFromForm(), false);
  });
  form.addEventListener('input', (e) => {
    if ((e.target as HTMLElement).matches('input[name=s]')) update(stateFromForm(), false);
  });
  form.addEventListener('reset', (e) => {
    e.preventDefault();
    update({ s: '', area: [], type: [], cond: [], page: 1 });
  });

  // ヘッダーの検索窓は、このページではページ遷移せずに絞り込む
  document.querySelectorAll<HTMLFormElement>('.c-head-search form').forEach((f) =>
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const s = String(new FormData(f).get('s') ?? '').trim();
      update({ ...readState(), s, page: 1 });
      if (document.body.classList.contains('js-gmenu-active')) {
        document.querySelector<HTMLElement>('.js-gmenu-trigger')?.click(); // メニューを閉じる
      }
    }),
  );

  window.addEventListener('popstate', () => {
    const st = readState();
    syncForm(st);
    render(st);
  });

  const initial = readState();
  writeState(initial, false); // area[] 形式などを正規化
  syncForm(initial);
  render(initial);
}

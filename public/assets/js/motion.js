/**
 * モーション制御
 * - TARGETS に書いた要素へ data-reveal を付け、画面に入ったら .is-inview を付ける
 * - 同じ親の中で並ぶ要素には --i を振って、順番に出てくるようにする
 * - <head> のインラインスクリプトが html.js-motion を付けたときだけ動く
 */
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('js-motion')) return;

  // [セレクタ, 動きの種類, 兄弟で順番に出すか]
  var TARGETS = [
    // 見出し
    ['.c-section-heading', 'up'],
    ['.p-index-section-heading', 'left'],
    ['.p-index-pick ._title', 'right'],
    ['.c-category-h2', 'up'],
    // トップ
    ['.c-filter-buttons', 'up'],
    ['.p-index-pick-item', 'zoom', true],
    ['.p-index-guide ._col-image', 'curtain'],
    ['.p-index-guide ._col-texts', 'up'],
    ['.c-arrival-cards > .c-arrival-card', 'up', true],
    ['.p-index-news ._box', 'up'],
    ['.c-news-items > li', 'up', true],
    ['.p-index-new-arrival ._btns, .p-index-news ._btns', 'fade'],
    // 一覧・詳細
    ['.c-result-cards > li', 'up', true],
    ['.p-detail-photos', 'fade'],
    ['.c-info-list-items > li', 'up', true],
    ['.p-detail-other', 'up'],
    ['.p-detail-contact', 'up'],
    ['.c-tab-category', 'up'],
    ['.c-search-panel', 'up'],
    // 本文・フォーム
    ['.entry-content > *', 'up', true],
    ['.p-contact-form ._row', 'up', true],
    ['.c-post-nav', 'fade'],
    // サイドバー・フッター
    ['.l-main-right > *', 'right', true],
    ['.l-footer ._inner > :not(:empty)', 'up', true],
  ];
  var MAX_STAGGER = 8;

  function setup() {
    var els = [];
    TARGETS.forEach(function (t) {
      document.querySelectorAll(t[0]).forEach(function (el) {
        if (el.hasAttribute('data-reveal')) return;
        el.setAttribute('data-reveal', t[1]);
        if (t[2]) {
          // 同じ親の中での順番（同じセレクタに一致する兄弟だけ数える）
          var i = 0, s = el.previousElementSibling;
          while (s) { if (s.matches(t[0])) i++; s = s.previousElementSibling; }
          el.style.setProperty('--i', String(i % MAX_STAGGER));
        }
        els.push(el);
      });
    });

    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-inview'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-inview');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });

    // ページ最下部まで来たら残りを全部表示（フッターのコピーライトなど、判定ラインに届かない要素用）
    window.addEventListener('scroll', function onBottom() {
      if (window.innerHeight + window.scrollY < document.documentElement.scrollHeight - 4) return;
      els.forEach(function (el) { el.classList.add('is-inview'); io.unobserve(el); });
      window.removeEventListener('scroll', onBottom);
    }, { passive: true });

    // 念のため：数秒たっても出ていない「画面より上」の要素は表示する（ページ内リンクで飛んだ時など）
    setTimeout(function () {
      els.forEach(function (el) {
        if (!el.classList.contains('is-inview') && el.getBoundingClientRect().bottom < 0) {
          el.classList.add('is-inview');
        }
      });
    }, 1500);
  }

  // 施設詳細：サムネイルで切り替えたメイン写真をフェード
  function photoSwap() {
    var main = document.querySelector('.js-detail-photos-target img');
    if (!main) return;
    document.querySelectorAll('.js-detail-photos-items').forEach(function (item) {
      item.addEventListener('click', function () {
        main.classList.remove('is-swap');
        void main.offsetWidth; // アニメーションを再スタート
        main.classList.add('is-swap');
      });
    });
  }

  // スクロールしたらヘッダーに影
  function headerShadow() {
    var ticking = false;
    function update() {
      document.body.classList.toggle('is-scrolled', window.scrollY > 8);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();
  }

  document.addEventListener('DOMContentLoaded', function () {
    setup();
    photoSwap();
    headerShadow();
  });
})();

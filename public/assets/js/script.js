
//レスポンシブ用
var isWideScreen = function() {
	var _breakPoint = "(max-width: 768px)";
	if(window["matchMedia"]){
		if (window.matchMedia( _breakPoint ).matches) {return false;}
	}
	return true;
};

//スムーススクロール
function smoothScrollTo(position) {
  window.scrollTo({
    top: position,
    behavior: 'smooth'
  });
}
//ページ内リンク初期化
function initPageLink() {
  const offset = 0;
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href === '#') return;
      
      e.preventDefault();
      const target = document.querySelector(href);
      if (target) {
        smoothScrollTo(target.offsetTop - offset);
      }
    });
  });
}


function initIndexSlider () {
//check .js-index-slider
  if(! document.querySelector('.js-index-slider')) return;
  const slider = new ModSlider('.js-index-slider', {
    autoplay: 2500,
    breakpoints: {
      768: {
        speed: 1200, // PCではゆっくり
        autoplay: 4000
      }
    },
  });
}

function initModalMenu() {
  const body = document.body;
  const trigger = document.querySelector(".js-gmenu-trigger");
  const active = "js-gmenu-active";
  let isOpen = false;
  trigger && trigger.addEventListener('click', () => {
    body.classList.toggle(active);
    isOpen = !isOpen;
    trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });
}

function initDetailPhotos() {
  const targetEl = document.querySelector(".js-detail-photos-target");
  const items = document.querySelectorAll(".js-detail-photos-items");
  if (!targetEl || !items.length) return;

  const targetImg = targetEl.querySelector("img");
  if (!targetImg) return;

  items.forEach(function (item) {
    item.addEventListener("click", function () {
      const img = item.querySelector("img");
      if (!img || !img.src) return;
      targetImg.src = img.src;
      targetImg.alt = img.alt || "";
      items.forEach(function (el) { el.classList.remove("is-active"); });
      item.classList.add("is-active");
    });
  });
}

function initPagetop() {
  const el = document.querySelector('.js-pagetop');
  if (!el) return;
  el.addEventListener('click', function() {
    smoothScrollTo(0);
  });
}

function initTab() {
  // ?tab=place|build|cond で初期タブを指定可能（元サイトでは無視されていた）
  var tabKeys = ['place', 'build', 'cond'];
  var param = new URLSearchParams(location.search).get('tab');
  document.querySelectorAll('.js-tab-search').forEach(function(container) {
    var menus = container.querySelectorAll('.js-tab-menu .js-item');
    var bodies = container.querySelectorAll('.js-tab-body .js-item');
    function show(index) {
      menus.forEach(function(el, i) {
        el.classList.toggle('is-active', i === index);
        el.setAttribute('aria-selected', i === index ? 'true' : 'false');
      });
      bodies.forEach(function(el, i) { el.hidden = i !== index; });
    }
    menus.forEach(function(menu, index) {
      menu.addEventListener('click', function() { show(index); });
    });
    var initial = Math.max(0, tabKeys.indexOf(param));
    show(initial < menus.length ? initial : 0);
  });
}

//DOMツリーの構築が完了したら実行
document.addEventListener("DOMContentLoaded", function () {
  initPageLink();
  initIndexSlider();
  initModalMenu();
  initDetailPhotos();
  initPagetop();
  initTab();
});

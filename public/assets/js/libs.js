/**
 * ModSlider - 自動切替スライダー
 * 軽量・依存なし・自動写真切替特化
 */
class ModSlider {
  constructor(selector, options = {}) {
    this.view = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (!this.view) {
      console.warn('ModSlider: Element not found');
      return;
    }
    const defaultOptions = {
      autoplay: 5000, speed: 800, easing: 'ease-out', zoomScale: 1.2,
      loop: true, pauseOnHover: false, swipe: true, breakpoints: {}
    };
    this.options = { ...defaultOptions, ...options };
    this.initialOptions = { ...this.options };

    this.slides = Array.from(this.view.querySelectorAll('.js-slider-item'));
    this.texts = Array.from(this.view.querySelectorAll('.js-text-item'));
    this.pagers = Array.from(this.view.querySelectorAll('.js-pager-item'));
    this.pagerNo = this.view.querySelector('.js-pager-no');
    this.pagerSum = this.view.querySelector('.js-pager-sum');
    this.pauseBtn = this.view.querySelector('.js-pause');
    this.playBtn = this.view.querySelector('.js-play');
    this.prevBtns = Array.from(this.view.querySelectorAll('.js-prev'));
    this.nextBtns = Array.from(this.view.querySelectorAll('.js-next'));
    
    this.currentIndex = 0;
    this.isPlaying = false;
    this.intervalId = null;
    this.hideTimeoutId = null;
    this.isLocked = false;
    this._events = {};

    this._init();
  }

  _init() {
    this._checkResponsive();
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => this._checkResponsive(), 200);
    });

    this._applyStyles();
    if (this.pagerSum) this.pagerSum.textContent = this.slides.length;
    
    this.pagers.forEach((item, i) => {
      item.addEventListener('click', () => this.goTo(i, true));
    });

    if (this.pauseBtn) this.pauseBtn.addEventListener('click', () => this.pause());
    if (this.playBtn) {
      this.playBtn.addEventListener('click', () => {
        this.next();
        this.play();
      });
    }

    this.prevBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        this.prev();
        this._autoPlayReset();
      });
    });
    this.nextBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        this.next();
        this._autoPlayReset();
      });
    });

    if (this.options.pauseOnHover) {
      this.view.addEventListener('mouseenter', () => this._pauseAutoplay());
      this.view.addEventListener('mouseleave', () => {
        if (this.isPlaying) this._startAutoplay();
      });
    }

    if (this.options.swipe) this._initSwipe();

    this.view.offsetHeight; // Force reflow
    this._isFirstSlide = true;
    this.goTo(0, false);
    
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        this.view.classList.add('is-show');
        if (this.slides[0]) this.slides[0].classList.add('is-animate');
        this._isFirstSlide = false;
      });
    });
    
    if (this.options.autoplay > 0) {
      setTimeout(() => this.play(), this.options.speed + 200);
    }
  }

  _initSwipe() {
    this._swipeData = {
      startX: 0,
      isDown: false
    };

    // Bind handlers to preserve context
    this._handleTouchStart = this._handleTouchStart.bind(this);
    this._handleTouchEnd = this._handleTouchEnd.bind(this);
    this._handleMouseDown = this._handleMouseDown.bind(this);
    this._handleMouseMove = this._handleMouseMove.bind(this);
    this._handleMouseUp = this._handleMouseUp.bind(this);
    this._handleMouseLeave = this._handleMouseLeave.bind(this);

    // Touch Events
    this.view.addEventListener('touchstart', this._handleTouchStart, { passive: true });
    this.view.addEventListener('touchend', this._handleTouchEnd);

    // Mouse Events
    this.view.addEventListener('mousedown', this._handleMouseDown);
    this.view.addEventListener('mousemove', this._handleMouseMove);
    this.view.addEventListener('mouseup', this._handleMouseUp);
    this.view.addEventListener('mouseleave', this._handleMouseLeave);
  }

  _handleTouchStart(e) {
    this._swipeData.startX = e.touches[0].clientX;
    this._pauseAutoplay();
  }

  _handleTouchEnd(e) {
    const endX = e.changedTouches[0].clientX;
    this._processSwipe(endX);
  }

  _handleMouseDown(e) {
    e.preventDefault(); // Prevent text selection
    this._swipeData.isDown = true;
    this._swipeData.startX = e.clientX;
    this._pauseAutoplay();
    this.view.classList.add('is-grabbing');
  }

  _handleMouseMove(e) {
    if (!this._swipeData.isDown) return;
    e.preventDefault();
  }

  _handleMouseUp(e) {
    if (!this._swipeData.isDown) return;
    this._swipeData.isDown = false;
    this.view.classList.remove('is-grabbing');
    this._processSwipe(e.clientX);
  }

  _handleMouseLeave(e) {
    if (this._swipeData.isDown) {
        this._swipeData.isDown = false;
        this.view.classList.remove('is-grabbing');
        if (this.isPlaying) this._startAutoplay();
    }
  }

  _processSwipe(endX) {
    const deltaX = endX - this._swipeData.startX;
      
    if (Math.abs(deltaX) > 50) { // Threshold 50px
      if (deltaX > 0) {
        this.prev();
      } else {
        this.next();
      }
      this._autoPlayReset();
    } else {
      if (this.isPlaying) this._startAutoplay();
    }
  }

  // レスポンシブ判定
  _checkResponsive() {
    const width = window.innerWidth;
    let newOptions = { ...this.initialOptions };

    // ブレークポイント判定 (mobile first or desktop first? -> 上書き方式で実装)
    // 指定width "以下" の場合に適用 (max-width的挙動) と仮定、あるいは "以上" か。
    // 一般的なライブラリ(Swiper等)は "以上" (min-width) が多いが、
    // ここではキーの数値順に評価してマッチしたものをマージする簡易実装にする。
    
    if (this.initialOptions.breakpoints) {
      const breakpoints = Object.keys(this.initialOptions.breakpoints)
        .map(Number)
        .sort((a, b) => a - b); // 小さい順

      // min-width挙動: width以上の設定を全てマージする
      // 例: 768: {...} -> 768px以上なら適用
      breakpoints.forEach(bp => {
        if (width >= bp) {
          Object.assign(newOptions, this.initialOptions.breakpoints[bp]);
        }
      });
      
      // max-width挙動に変えたい場合は逆にする。ここでは「以上」で累積マージとする。
    }

    this._updateOptions(newOptions);
  }

  _updateOptions(newOptions) {
    // 変更があるかチェック
    const prevAutoplay = this.options.autoplay;
    const prevSpeed = this.options.speed;

    this.options = newOptions;

    // スタイル更新 (speedなどが変わった場合)
    if (prevSpeed !== this.options.speed) {
      this._applyStyles();
    }

    // 自動再生設定更新
    if (prevAutoplay !== this.options.autoplay) {
      if (this.options.autoplay > 0) {
        if (this.isPlaying) {
            this._startAutoplay(); // 間隔更新のために再開
        } else if (!this.intervalId) {
             // 以前0で今回正の数になった場合、自動再生開始すべきかどうか？
             // ここでは明示的にplay()されていない限り勝手には再生しない、
             // または _init でのplay呼び出し意図を汲むか。
             // シンプルに「再生中なら間隔更新」のみとする
        }
      } else {
        this._pauseAutoplay(); // 0になったら停止
      }
    }
  }

  _applyStyles() {
    const s = this.view.style;
    s.setProperty('--ms-speed', `${this.options.speed}ms`);
    s.setProperty('--ms-autoplay', `${this.options.autoplay}ms`);
    s.setProperty('--ms-ease', this.options.easing);
    s.setProperty('--ms-scale', this.options.zoomScale);
    
    this.slides.forEach(slide => {
      slide.style.opacity = '';
      slide.style.transitionDuration = '';
      const inner = slide.querySelector('div');
      if (inner) {
        inner.style.transform = '';
        inner.style.transitionDuration = '';
      }
    });
    this.texts.forEach(text => {
      text.style.transitionDuration = '';
    });
  }

  goTo(index, isDirect = false) {
    if (this.isLocked) return;
    this.isLocked = true;
    setTimeout(() => this.isLocked = false, this.options.speed / 2);

    const prevIndex = this.currentIndex;
    this.emit('beforeChange', index, prevIndex);

    this.currentIndex = index;
    if (this.pagerNo) this.pagerNo.textContent = index + 1;

    this.slides.forEach((slide, i) => {
      if (i === index) {
        slide.classList.add('is-current');
        if (!this._isFirstSlide) slide.classList.add('is-animate');
      } else {
        if (slide.classList.contains('is-current')) {
          slide.classList.remove('is-current');
          if (isDirect) {
            slide.classList.remove('is-animate');
          } else {
            slide.classList.add('is-hide');
            if (this.hideTimeoutId) clearTimeout(this.hideTimeoutId);
            this.hideTimeoutId = setTimeout(() => {
              slide.classList.remove('is-hide');
              slide.classList.remove('is-animate');
              this.emit('afterChange', index, prevIndex);
            }, this.options.speed);
          }
        }
      }
    });

    this.texts.forEach((text, i) => {
      if (i === index) {
        text.classList.add('is-current');
      } else {
        text.classList.remove('is-current');
      }
    });

    this.pagers.forEach((pager, i) => {
      if (i === index) pager.classList.add('is-current');
      else pager.classList.remove('is-current');
    });

    Array.from(this.view.classList).forEach(c => {
      if (c.startsWith('is-current-')) this.view.classList.remove(c);
    });
    this.view.classList.add(`is-current-${index}`);
    this.emit('change', index, prevIndex);
  }

  next() {
    const nextIndex = this.options.loop
      ? (this.currentIndex + 1) % this.slides.length
      : Math.min(this.currentIndex + 1, this.slides.length - 1);
    this.goTo(nextIndex, false);
  }

  prev() {
    const prevIndex = this.options.loop
      ? (this.currentIndex - 1 + this.slides.length) % this.slides.length
      : Math.max(this.currentIndex - 1, 0);
    this.goTo(prevIndex, false);
  }

  play() {
    this.isPlaying = true;
    this._updateButtons();
    this._startAutoplay();
    this.emit('play');
  }

  pause() {
    this.isPlaying = false;
    this._updateButtons();
    this._pauseAutoplay();
    
    // ページャーの進捗をリセット
    this.pagers.forEach(pager => pager.classList.remove('is-current'));
    this.emit('pause');
  }

  _startAutoplay() {
    this._pauseAutoplay();
    if (this.options.autoplay > 0) {
      this.intervalId = setInterval(() => this.next(), this.options.autoplay);
    }
  }

  _pauseAutoplay() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  // 手動操作時のタイマーリセット
  _autoPlayReset() {
    if (this.isPlaying) {
      this._startAutoplay();
    }
  }

  _updateButtons() {
    if (this.isPlaying) {
      this.view.classList.add('is-playing');
    } else {
      this.view.classList.remove('is-playing');
    }
  }

  destroy() {
    this._pauseAutoplay();
    if (this.hideTimeoutId) clearTimeout(this.hideTimeoutId);
    this.slides.forEach(slide => {
      slide.style = '';
      slide.classList.remove('is-current', 'is-hide', 'is-animate');
    });
    this.view.classList.remove('is-playing', 'is-grabbing');
    this.texts.forEach(text => {
      text.style = '';
      text.classList.remove('is-current');
    });
    this._events = {}; // イベント解除

    // Remove Swipe Listeners if exists
    if (this._handleTouchStart) {
        this.view.removeEventListener('touchstart', this._handleTouchStart);
        this.view.removeEventListener('touchend', this._handleTouchEnd);
        this.view.removeEventListener('mousedown', this._handleMouseDown);
        this.view.removeEventListener('mousemove', this._handleMouseMove);
        this.view.removeEventListener('mouseup', this._handleMouseUp);
        this.view.removeEventListener('mouseleave', this._handleMouseLeave);
    }
  }

  // イベントシステム
  on(event, callback) {
    if (!this._events[event]) {
      this._events[event] = [];
    }
    this._events[event].push(callback);
    return this;
  }

  off(event, callback) {
    if (!this._events[event]) return this;
    if (!callback) {
      this._events[event] = [];
    } else {
      this._events[event] = this._events[event].filter(cb => cb !== callback);
    }
    return this;
  }

  emit(event, ...args) {
    if (!this._events[event]) return;
    this._events[event].forEach(cb => cb.apply(this, args));
  }

  // Getters
  get index() { return this.currentIndex; }
  get current() { return this.slides[this.currentIndex]; }
  get length() { return this.slides.length; }
}

// エクスポート
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ModSlider;
}

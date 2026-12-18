/**
 * 1112 下载页交互脚本
 *
 * 1. 滚动浮现（IntersectionObserver，错峰入场）
 * 2. 读取 APK 真实体积（HEAD 请求失败则保留页面上的兜底文案）
 * 3. 下载按钮：涟漪反馈 + 状态文案 + 轻提示
 * 4. 常见问题手风琴（一次只展开一条）
 * 5. 桌面端手机示意轻微跟随鼠标倾斜
 */
;(function () {
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  /* ---------- 1. 滚动浮现 ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'))
  if (revealEls.length) {
    if (!('IntersectionObserver' in window) || reduceMotion) {
      revealEls.forEach(function (el) {
        el.classList.add('is-visible')
      })
    } else {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return
            entry.target.classList.add('is-visible')
            io.unobserve(entry.target)
          })
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
      )
      revealEls.forEach(function (el) {
        io.observe(el)
      })
    }
  }

  /* ---------- 2. APK 实际大小 ---------- */
  var dlBtn = document.getElementById('downloadBtn')
  var sizeEl = document.querySelector('[data-apk-size]')
  var apkHref = dlBtn ? dlBtn.getAttribute('href') : null
  if (sizeEl && apkHref && 'fetch' in window) {
    fetch(apkHref, { method: 'HEAD', cache: 'no-store' })
      .then(function (res) {
        return res.ok ? res.headers.get('content-length') : null
      })
      .then(function (len) {
        var bytes = Number(len)
        if (!bytes || !isFinite(bytes)) return
        sizeEl.textContent = (bytes / 1024 / 1024).toFixed(1) + ' MB'
      })
      .catch(function () {
        /* 拿不到就保留兜底文案 */
      })
  }

  /* ---------- 3. 下载按钮反馈 ---------- */
  var toast = document.getElementById('toast')
  var toastTimer = 0
  function showToast(msg, ms) {
    if (!toast) return
    toast.textContent = msg
    toast.classList.add('show')
    window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('show')
    }, ms || 3600)
  }

  if (dlBtn) {
    var labelEl = dlBtn.querySelector('.btn-label')
    var originalLabel = labelEl ? labelEl.textContent : ''
    var resetTimer = 0

    dlBtn.addEventListener('click', function (event) {
      // 涟漪（从点击位置扩散）
      if (!reduceMotion) {
        var rect = dlBtn.getBoundingClientRect()
        var size = Math.max(rect.width, rect.height)
        var ripple = document.createElement('span')
        ripple.className = 'ripple'
        ripple.style.width = size + 'px'
        ripple.style.height = size + 'px'
        ripple.style.left = event.clientX - rect.left - size / 2 + 'px'
        ripple.style.top = event.clientY - rect.top - size / 2 + 'px'
        dlBtn.appendChild(ripple)
        ripple.addEventListener(
          'animationend',
          function () {
            ripple.remove()
          },
          { once: true },
        )
      }

      // 下载本身交给浏览器（<a download>），这里只做状态反馈
      if (labelEl) {
        dlBtn.classList.add('is-downloading')
        labelEl.textContent = '正在下载…'
        window.clearTimeout(resetTimer)
        resetTimer = window.setTimeout(function () {
          dlBtn.classList.remove('is-downloading')
          labelEl.textContent = originalLabel
        }, 5000)
      }
      showToast('已开始下载 · 装好后打开「1112」，用兑换码进门')
    })
  }

  /* ---------- 4. 常见问题：一次只展开一条 ---------- */
  var faqs = Array.prototype.slice.call(document.querySelectorAll('.faq details'))
  faqs.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return
      faqs.forEach(function (other) {
        if (other !== item) other.open = false
      })
    })
  })

  /* ---------- 5. 桌面端手机轻微倾斜 ---------- */
  var phone = document.getElementById('phoneTilt')
  var visual = document.querySelector('.hero-visual')
  var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches
  if (phone && visual && finePointer && !reduceMotion) {
    var raf = 0
    var targetX = 0
    var targetY = 0
    var apply = function () {
      raf = 0
      phone.style.transform =
        'rotate(-2deg) rotateX(' +
        targetX.toFixed(2) +
        'deg) rotateY(' +
        targetY.toFixed(2) +
        'deg)'
    }
    var schedule = function () {
      if (!raf) raf = window.requestAnimationFrame(apply)
    }
    visual.addEventListener('pointermove', function (e) {
      var rect = visual.getBoundingClientRect()
      var px = (e.clientX - rect.left) / rect.width - 0.5
      var py = (e.clientY - rect.top) / rect.height - 0.5
      targetY = px * 10
      targetX = -py * 8
      schedule()
    })
    visual.addEventListener('pointerleave', function () {
      targetX = 0
      targetY = 0
      schedule()
    })
  }
})()

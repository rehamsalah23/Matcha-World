(function () {
       var cart = document.getElementById("shopCart");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        var FLY_ANIMATION = false;   // true: الصنف يطير للسلة | false: بدون طيران (يطلع تنبيه "Added to cart")

    // تنبيه صغير: تمت الإضافة
    var addedToast = null, addedTimer = null;
    function showAdded(name) {
      if (!addedToast) {
        var st = document.createElement("style");
        st.textContent = ".added-toast{position:fixed;left:50%;bottom:28px;transform:translate(-50%,20px);background:#1d2b1c;color:#f8f3e6;font:600 .95rem 'Quicksand',sans-serif;padding:12px 22px;border-radius:999px;box-shadow:0 14px 30px rgba(0,0,0,.25);opacity:0;pointer-events:none;transition:opacity .3s ease,transform .3s ease;z-index:20000;max-width:90vw;text-align:center}.added-toast.show{opacity:1;transform:translate(-50%,0)}";
        document.head.appendChild(st);
        addedToast = document.createElement("div");
        addedToast.className = "added-toast";
        addedToast.setAttribute("role", "status");
        document.body.appendChild(addedToast);
      }
      addedToast.textContent = "\u2713 Added to cart: " + name;
      addedToast.classList.add("show");
      clearTimeout(addedTimer);
      addedTimer = setTimeout(function () { addedToast.classList.remove("show"); }, 1800);
    }

    // ===== غيّري الرقم هنا (كود ليبيا 218 بدون + وبدون صفر) =====
    var WHATSAPP_NUMBER = "218XXXXXXXXX";
    var CURRENCY = "LYD";
    var CART_KEY = "matchaCart";
        var CART_ENABLED = false;   // false: السلة تفتح بس ما تضيف ولا تخزن | true: تخدم عادي

    // ---------- التخزين ----------
    var items = [];
    try {
      var saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
            if (CART_ENABLED && Array.isArray(saved)) {
        items = saved.filter(function (i) {
          return i && typeof i.name === "string" && isFinite(i.price) && i.qty > 0;
        });
      }
    } catch (e) {}
       function save() { if (!CART_ENABLED) return; try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch (e) {} }
    // لو السلة مقفولة: امسح أي سلة قديمة متخزنة
    if (!CART_ENABLED) { try { localStorage.removeItem(CART_KEY); } catch (e) {} }

    function fmt(n) { return (Math.round(n * 100) / 100) + " " + CURRENCY; }
    function totalQty() { return items.reduce(function (s, i) { return s + i.qty; }, 0); }
    function totalPrice() { return items.reduce(function (s, i) { return s + i.price * i.qty; }, 0); }

    // ---------- العدّاد + اللوحة ----------
    var elItems = document.getElementById("cartItems");
    var elTotal = document.getElementById("cartTotal");
    var elOrder = document.getElementById("cartOrder");
    var elNote = document.getElementById("cartNote");

    function renderCart() {
      var n = totalQty();
      cart.textContent = n;
      cart.setAttribute("aria-label", "Cart, " + n + (n === 1 ? " item" : " items"));
      elTotal.textContent = fmt(totalPrice());
      elOrder.disabled = n === 0;
      elItems.textContent = "";
      if (!items.length) {
        var p = document.createElement("p");
        p.className = "cart-empty";
        p.textContent = "Your cart is empty";
        elItems.appendChild(p);
        return;
      }
      items.forEach(function (it) {
        var row = document.createElement("div");
        row.className = "cart-item";
        if (it.img) { var im = document.createElement("img"); im.src = it.img; im.alt = ""; row.appendChild(im); }

        var info = document.createElement("div");
        info.className = "cart-item-info";
        var nm = document.createElement("div"); nm.className = "cart-item-name"; nm.textContent = it.name;
        var pr = document.createElement("div"); pr.className = "cart-item-price"; pr.textContent = fmt(it.price * it.qty);
        info.appendChild(nm); info.appendChild(pr);

        var qty = document.createElement("div");
        qty.className = "cart-qty";
        var minus = document.createElement("button"); minus.type = "button"; minus.textContent = "\u2212"; minus.setAttribute("aria-label", "Decrease " + it.name);
        var num = document.createElement("span"); num.textContent = it.qty;
        var plus = document.createElement("button"); plus.type = "button"; plus.textContent = "+"; plus.setAttribute("aria-label", "Increase " + it.name);
        minus.addEventListener("click", function () { changeQty(it.name, -1); });
        plus.addEventListener("click", function () { changeQty(it.name, 1); });
        qty.appendChild(minus); qty.appendChild(num); qty.appendChild(plus);

        var rm = document.createElement("button");
        rm.type = "button"; rm.className = "cart-remove"; rm.textContent = "\u2715"; rm.setAttribute("aria-label", "Remove " + it.name);
        rm.addEventListener("click", function () { changeQty(it.name, -it.qty); });

        row.appendChild(info); row.appendChild(qty); row.appendChild(rm);
        elItems.appendChild(row);
      });
    }

    function bump() {
      cart.classList.remove("bump");
      void cart.offsetWidth;
      cart.classList.add("bump");
    }

    function addItem(item) {
            if (!CART_ENABLED || !item || !item.name) return;
      var found = items.filter(function (i) { return i.name === item.name; })[0];
      if (found) found.qty += 1;
      else items.push({ name: item.name, price: item.price, img: item.img || "", qty: 1 });
           save(); renderCart(); bump(); showAdded(item.name);
    }
    function changeQty(name, delta) {
      var found = items.filter(function (i) { return i.name === name; })[0];
      if (!found) return;
      found.qty += delta;
      if (found.qty <= 0) items = items.filter(function (i) { return i !== found; });
      save(); renderCart();
    }

    // يقرا اسم/سعر/صورة الصنف من البطاقة
    function itemFromCard(card) {
      if (!card) return null;
      var nameEl = card.querySelector(".shop-name");
      var priceEl = card.querySelector(".shop-price-foot");
      var imgEl = card.querySelector(".shop-icon img");
      if (!nameEl) return null;
      return {
        name: nameEl.textContent.trim(),
        price: priceEl ? parseFloat(priceEl.textContent) || 0 : 0,
        img: imgEl ? imgEl.getAttribute("src") : ""
      };
    }

    // ---------- فتح/قفل اللوحة ----------
    var lastFocus = null;
    function openCart() {
      lastFocus = document.activeElement;
      elNote.textContent = "";
      document.body.classList.add("cart-open");
      document.getElementById("cartClose").focus();
    }
    function closeCart() {
      document.body.classList.remove("cart-open");
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    cart.addEventListener("click", openCart);
          var hcart = document.getElementById("headerCart");
    if (hcart) hcart.addEventListener("click", function (e) { e.preventDefault(); openCart(); });
    document.getElementById("cartClose").addEventListener("click", closeCart);
    document.getElementById("cartOverlay").addEventListener("click", closeCart);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeCart(); });
    document.getElementById("cartClear").addEventListener("click", function () { items = []; save(); renderCart(); });

    // ---------- الطلب عبر واتساب ----------
    elOrder.addEventListener("click", function () {
      if (!items.length) return;
      if (/\D/.test(WHATSAPP_NUMBER)) { elNote.textContent = "WhatsApp number is not set yet."; return; }
      var lines = items.map(function (i) { return "- " + i.qty + " x " + i.name + " (" + fmt(i.price * i.qty) + ")"; });
      var msg = "Hello Matcha World, I'd like to order:\n" + lines.join("\n") + "\nTotal: " + fmt(totalPrice());
      var u = window.matchaGetUser && window.matchaGetUser();
      if (u) msg += "\nName: " + u.name + "\nPhone: " + u.phone;
      window.open("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
    });

    renderCart();

    // ---------- المفضلة على بطاقات الشوب (نفس مفتاح Signature Picks) ----------
    function readFavs() {
      try { return JSON.parse(localStorage.getItem("duoFavs") || "{}") || {}; } catch (e) { return {}; }
    }
    document.querySelectorAll('.icon-btn[aria-label="Favorite"]').forEach(function (btn) {
      var card = btn.closest(".shop-card");
      var it = itemFromCard(card);
      if (!it) return;
      btn.setAttribute("role", "button");
      btn.setAttribute("tabindex", "0");
      function paint() {
        var on = !!readFavs()[it.name];
        btn.classList.toggle("on", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      }
      function toggle() {
        var f = readFavs();
        f[it.name] = !f[it.name];
        try { localStorage.setItem("duoFavs", JSON.stringify(f)); } catch (e) {}
        paint();
      }
      btn.addEventListener("click", toggle);
      btn.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      });
      paint();
    });

    // الصنف يطير من الزر لين السلة
    function flyToCart(btn) {
            if (!CART_ENABLED) return;   // السلة مقفولة: ما فيه طيران
      var card = btn.closest(".shop-card");
      var srcImg = card && card.querySelector(".shop-icon img");
            var srcUrl = btn._imgSrc || (srcImg && srcImg.src);
      var a = btn.getBoundingClientRect();
      var b = cart.getBoundingClientRect();
      var x0 = a.left + a.width / 2 - 28, y0 = a.top + a.height / 2 - 28;
      var x1 = b.left + b.width / 2 - 28, y1 = b.top + b.height / 2 - 28;

      var fly = document.createElement("div");
      fly.className = "fly-item";
            if (srcUrl) { var im = document.createElement("img"); im.src = srcUrl; im.alt = ""; fly.appendChild(im); }
      document.body.appendChild(fly);

      var anim = fly.animate([
        { transform: "translate(" + x0 + "px," + y0 + "px) scale(1)", opacity: 1 },
        { transform: "translate(" + ((x0 + x1) / 2) + "px," + (Math.min(y0, y1) - 110) + "px) scale(.85)", opacity: 1, offset: .45 },
        { transform: "translate(" + x1 + "px," + y1 + "px) scale(.2)", opacity: .5 }
      ], { duration: 750, easing: "cubic-bezier(.45,.05,.55,.95)" });

     var item = btn._item || itemFromCard(card);
      anim.onfinish = function () { fly.remove(); addItem(item); };
    }

    document.querySelectorAll('.icon-btn[aria-label="Add to cart"]').forEach(function (btn) {
      btn.addEventListener("click", function () {
       if (reduce || !btn.animate) { addItem(itemFromCard(btn.closest(".shop-card"))); } else { flyToCart(btn); }
      });
    });
        // للأقسام الثانية (مثل Signature Picks)
   window.matchaAddToCart = function (fromEl, imgSrc, name, price) {
      fromEl._imgSrc = imgSrc;
      fromEl._item = { name: name, price: parseFloat(price) || 0, img: imgSrc };
      if (reduce || !fromEl.animate) { addItem(fromEl._item); } else { flyToCart(fromEl); }
    };
    // ---------- الأسهم: ضغط/لمس + مرور الماوس + سحب بالإصبع ----------
    document.querySelectorAll(".shop-category").forEach(function (cat) {
      var left = cat.querySelector(".arrow-left");
      var right = cat.querySelector(".arrow-right");
      var row = cat.querySelector(".shop-row-cards");
      if (!left || !right || !row) return;

      function go(pos) { cat.setAttribute("data-pos", pos); }

            // true: الصف يبقى مكانه بعد ما تشيل الماوس/الإصبع | false: يرجع لمكانه الأول
      var STAY = true;

      [[left, "start"], [right, "end"]].forEach(function (pair) {
        var el = pair[0], pos = pair[1];
        el.setAttribute("role", "button");
        el.setAttribute("tabindex", "0");

        // بمجرد المرور بالماوس أو التاتش باد (بدون ضغط)
        el.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") go(pos); });
        el.addEventListener("mouseenter", function () { go(pos); });
        // بمجرد لمس الشاشة بالإصبع (بدون ما تكمل الضغطة)
        el.addEventListener("touchstart", function () { go(pos); }, { passive: true });
        // احتياط: الضغط والكيبورد
        el.addEventListener("click", function () { go(pos); });
        el.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(pos); }
        });
        // لو STAY = false يرجع لمكانه لما تشيل الماوس
        el.addEventListener("pointerleave", function (e) {
          if (!STAY && e.pointerType !== "touch") go("start");
        });
      });
      // سحب بالإصبع يمين/يسار
      var startX = null;
      row.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
      row.addEventListener("touchend", function (e) {
        if (startX === null) return;
        var dx = e.changedTouches[0].clientX - startX;
        startX = null;
        if (Math.abs(dx) < 40) return;
        go(dx < 0 ? "end" : "start");
      }, { passive: true });
    });
  })();


  /* Signature Picks: الأصناف على شكل حلقة (دائرة) وتلف بدون توقف */
  (function () {
    var stage = document.getElementById("duoStage");
    if (!stage) return;
    var sec = document.getElementById("duo");
    var cups = [].slice.call(stage.querySelectorAll(".duo-cup"));
    var N = cups.length;
    if (!N) return;

    var info = document.getElementById("duoInfo");
    var nameEl = document.getElementById("duoName");
    var descEl = document.getElementById("duoDesc");
    var priceEl = document.getElementById("duoPrice");
    var addBtn = document.getElementById("duoAdd");
    var favBtn = document.getElementById("duoFav");
    var dotsEl = document.getElementById("duoDots");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var SECONDS_PER_ITEM = 4.5;   // كل كم ثانية يمر صنف جديد قدام (الرقم الأكبر = أبطأ)

    var theta = 0;                // الزاوية الحالية (بوحدة الأصناف)
    var shown = 0;                // الصنف اللي قدام الحين
    var tween = null;
    var hovering = false, pausedUntil = 0, inView = true;

    // المدار: دائرة منقطة ترسم مسار الحلقة
    var orbit = document.createElement("div");
    orbit.className = "duo-orbit";
    orbit.setAttribute("aria-hidden", "true");
    stage.insertBefore(orbit, stage.querySelector(".duo-ring"));

    function mod(n, m) { return ((n % m) + m) % m; }

    // المفضلة (تنحفظ في المتصفح)
   var favs = {};
    function loadFavs() { try { favs = JSON.parse(localStorage.getItem("duoFavs") || "{}") || {}; } catch (e) { favs = {}; } }
    loadFavs();
    function syncFav() {
      loadFavs();
      var on = !!favs[cups[shown].dataset.name];
      favBtn.classList.toggle("on", on);
      favBtn.setAttribute("aria-pressed", on ? "true" : "false");
    }
    function pop(el) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }

    function fillInfo() {
      var d = cups[shown].dataset;
      nameEl.textContent = d.name;
      descEl.textContent = d.desc;
      priceEl.textContent = d.price;
      syncFav();
    }

    var dots = [];
    function buildDots() {
      cups.forEach(function (c, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "duo-dot";
        b.setAttribute("aria-label", "Show " + c.dataset.name);
        b.addEventListener("click", function () { userGo(i); });
        dotsEl.appendChild(b);
        dots.push(b);
      });
    }
    function updateDots() {
      dots.forEach(function (b, i) { b.classList.toggle("on", i === shown); });
    }

    // يرسم كل صنف على الحلقة حسب زاويته
    function render() {
      var w = stage.clientWidth, h = stage.clientHeight;
      var Rx = Math.min(w * 0.34, 340);
      var Ry = Math.min(h * 0.2, 110);
      var step = Math.PI * 2 / N;
      orbit.style.width = (Rx * 2) + "px";
      orbit.style.height = (Ry * 2) + "px";
      cups.forEach(function (el, i) {
        var a = (i - theta) * step;
        var c = Math.cos(a), s = Math.sin(a);
        var k = (c + 1) / 2;                       // 1 = قدام (تحت)، 0 = ورا (فوق)
        var x = s * Rx, y = c * Ry;
        var sc = 0.58 + 0.42 * k, rot = -s * 5;
        el.style.transform = "translate(-50%,-50%) translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) scale(" + sc.toFixed(3) + ") rotate(" + rot.toFixed(1) + "deg)";
        el.style.opacity = (0.6 + 0.4 * k).toFixed(2);
        el.style.filter = "blur(" + ((1 - k) * 1.2).toFixed(2) + "px)";
        el.style.zIndex = Math.round(k * 10) + 1;
      });
    }

    // الوصف والسعر يتبدلوا مع الصنف اللي قدام
    function setShown(i) {
      if (i === shown) return;
      shown = i;
      updateDots();
      if (reduce) { fillInfo(); return; }
      info.classList.add("swap");
      setTimeout(function () { fillInfo(); info.classList.remove("swap"); }, 220);
    }

    function tweenTo(n, dur) {
      pausedUntil = Date.now() + 7000;
      if (reduce) { theta = n; tween = null; return; }
      tween = { from: theta, to: n, t0: performance.now(), dur: dur || 1000 };
    }
    function base() { return tween ? tween.to : Math.round(theta); }
    function userGo(i) {
      var b = base();
      var d = mod(i - mod(b, N), N);
      if (d > N / 2) d -= N;
      tweenTo(b + d);
    }
    function next() { tweenTo(base() + 1); }
    function prev() { tweenTo(base() - 1); }

    // الحلقة الرئيسية: دوران مستمر
    var last = null;
    function loop(now) {
      if (last === null) last = now;
      var dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (tween) {
        var p = Math.min((now - tween.t0) / tween.dur, 1);
        var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        theta = tween.from + (tween.to - tween.from) * e;
        if (p >= 1) tween = null;
      } else if (!reduce && inView && !document.hidden && !hovering && Date.now() > pausedUntil) {
        theta += dt / SECONDS_PER_ITEM;
      }
      setShown(mod(Math.round(theta), N));
      if (inView) render();
      requestAnimationFrame(loop);
    }

    stage.querySelector(".duo-next").addEventListener("click", next);
    stage.querySelector(".duo-prev").addEventListener("click", prev);
    cups.forEach(function (el, i) { el.addEventListener("click", function () { userGo(i); }); });

    // الماوس على القسم: الحلقة تتوقف عند أقرب صنف (باش تقرا وتضغط براحتك)
    sec.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      hovering = true;
      tweenTo(Math.round(theta), 700);
    });
    sec.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") return;
      hovering = false;
      pausedUntil = Date.now() + 1000;
    });

    // كيبورد
    stage.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    });

    // سحب بالإصبع
    var sx = null;
    stage.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; pausedUntil = Date.now() + 7000; }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      sx = null;
      if (Math.abs(dx) < 40) return;
      if (dx < 0) next(); else prev();
    }, { passive: true });

    // زر السلة (يطير للسلة)
    addBtn.addEventListener("click", function () {
      pausedUntil = Date.now() + 7000;
      var img = cups[shown].querySelector("img");
      if (window.matchaAddToCart) window.matchaAddToCart(addBtn, img.getAttribute("src"), cups[shown].dataset.name, cups[shown].dataset.price);
      pop(addBtn);
    });

    // زر المفضلة
    favBtn.addEventListener("click", function () {
      pausedUntil = Date.now() + 7000;
     var n = cups[shown].dataset.name;
      loadFavs();
      favs[n] = !favs[n];
      try { localStorage.setItem("duoFavs", JSON.stringify(favs)); } catch (e) {}
      syncFav();
      pop(favBtn);
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; }, { threshold: 0.15 }).observe(sec);
    }
    window.addEventListener("resize", render);

    buildDots();
    updateDots();
    fillInfo();
    render();
    requestAnimationFrame(loop);
  })();


  /* ===== نموذج التواصل (يحفظ الرسالة في المتصفح) ===== */
  (function () {
    var MSG_KEY = "matchaMessages";
    // لو تبي الرسائل توصلك فعلاً: سجّل في formspree.io وحط رابط الفورم هنا
    // مثال: var FORM_ENDPOINT = "https://formspree.io/f/xxxxxxx";
    var FORM_ENDPOINT = "";

    var modal = document.getElementById("authModal");
    var cup = document.getElementById("authCup");
    var views = modal.querySelectorAll("[data-view]");
    var triggers = document.querySelectorAll("#headerContact, [data-open-contact]");
    var form = document.getElementById("contactForm");
    var lastFocus = null, stirTimer = null;
    if (!modal || !form || !cup) return;

    // ---------- التخزين ----------
    function readMsgs() {
      try {
        var a = JSON.parse(localStorage.getItem(MSG_KEY) || "[]");
        return Array.isArray(a) ? a : [];
      } catch (e) { return []; }
    }
    function saveMsg(m) {
      var all = readMsgs();
      all.push(m);
      if (all.length > 50) all = all.slice(-50);
      try { localStorage.setItem(MSG_KEY, JSON.stringify(all)); return true; } catch (e) { return false; }
    }

    // ---------- الواجهة ----------
    function setView(name) {
      views.forEach(function (v) { v.hidden = v.getAttribute("data-view") !== name; });
      form.querySelector(".auth-error").textContent = "";
    }
    function openAuth() {
      lastFocus = document.activeElement;
      document.body.classList.remove("cart-open");
      setView("contact");
      document.body.classList.add("auth-open");
      form.elements["firstName"].focus();
    }
    function closeAuth() {
      document.body.classList.remove("auth-open");
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    triggers.forEach(function (t) { t.addEventListener("click", function (e) { e.preventDefault(); openAuth(); }); });
    document.getElementById("authClose").addEventListener("click", closeAuth);
    document.getElementById("thanksClose").addEventListener("click", closeAuth);
    document.getElementById("thanksAgain").addEventListener("click", function () {
      setView("contact");
      form.elements["firstName"].focus();
    });
    // الضغط على الخلفية خارج البطاقة والكوب يقفل
    modal.addEventListener("click", function (e) { if (e.target === modal || e.target.classList.contains("auth-scene")) closeAuth(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAuth(); });

    // الكوب: ضغطة تطفي/تشغل التوهج، والكتابة تحرك الماتشا
    cup.addEventListener("click", function () {
      var on = modal.classList.toggle("lit");
      cup.setAttribute("aria-pressed", on ? "true" : "false");
    });
    modal.addEventListener("input", function (e) {
      if (!e.target.classList.contains("auth-input")) return;
      cup.classList.add("stir");
      clearTimeout(stirTimer);
      stirTimer = setTimeout(function () { cup.classList.remove("stir"); }, 700);
    });

    // ---------- إرسال الرسالة ----------
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = form.querySelector(".auth-error"), btn = form.querySelector(".auth-submit");
      var name = form.elements["firstName"].value.trim();
      var email = form.elements["email"].value.trim();
      var message = form.elements["message"].value.trim();
     

      var data = { name: name, email: email, message: message, date: new Date().toISOString() };
      btn.disabled = true;
      var send = FORM_ENDPOINT
        ? fetch(FORM_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify(data)
          }).then(function (r) { if (!r.ok) throw new Error("send failed"); })
        : Promise.resolve();

      send.then(function () {
               saveMsg(data);
                      document.getElementById("thanksName").textContent = "Message sent successfully \u2713";
        document.getElementById("thanksText").textContent = "Thank you for contacting us.";
        form.reset();
        setView("thanks");
      }).catch(function () {
        err.textContent = "Couldn't send your message. Please try again.";
      }).then(function () { btn.disabled = false; });
    });
  })();


  /* البحث: يبحث في أصناف الشوب ويودّيك للصنف */
  (function () {
    var trigger = document.getElementById("headerSearch");
    var overlay = document.getElementById("searchOverlay");
    var input = document.getElementById("searchInput");
    var results = document.getElementById("searchResults");
    var closeBtn = document.getElementById("searchClose");
    if (!trigger || !overlay || !input || !results) return;

    var LABELS = { drinks: "Matcha drinks", sweets: "Matcha sweets", tools: "Matcha tools" };
        var SEARCH_ENABLED = false;   // false: صفحة البحث تفتح بس ما تبحث | true: تبحث عادي

    // يبني قائمة الأصناف من بطاقات الشوب
    var catalog = [];
    [].forEach.call(document.querySelectorAll(".shop-card"), function (card) {
      var n = card.querySelector(".shop-name");
      if (!n) return;
      var p = card.querySelector(".shop-price-foot");
      var d = card.querySelector(".shop-desc");
      var im = card.querySelector(".shop-icon img");
      var catEl = card.closest(".shop-category"), key = "";
      ["drinks", "sweets", "tools"].forEach(function (k) { if (catEl && catEl.classList.contains(k)) key = k; });
      catalog.push({
        card: card, cat: key,
        name: n.textContent.trim(),
        price: p ? p.textContent.trim() : "",
        desc: d ? d.textContent.trim() : "",
        img: im ? im.getAttribute("src") : ""
      });
    });

    var current = [], active = -1, lastFocus = null;

    function open(e) {
      if (e) e.preventDefault();
      lastFocus = document.activeElement;
      document.body.classList.remove("cart-open", "auth-open");
      document.body.classList.add("search-open");
      overlay.setAttribute("aria-hidden", "false");
      setTimeout(function () { input.focus(); }, 120);
    }
    function close() {
      document.body.classList.remove("search-open");
      overlay.setAttribute("aria-hidden", "true");
      input.value = "";
      render();
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function isOpen() { return document.body.classList.contains("search-open"); }

    function find(q) {
      q = q.trim().toLowerCase();
      if (!q) return [];
      var words = q.split(/\s+/);
      return catalog.map(function (it) {
        var hay = (it.name + " " + it.desc + " " + (LABELS[it.cat] || "")).toLowerCase();
        if (!words.every(function (w) { return hay.indexOf(w) !== -1; })) return null;
        var pos = it.name.toLowerCase().indexOf(words[0]);
        return { it: it, score: pos === 0 ? 0 : (pos > -1 ? 1 : 2) };
      }).filter(Boolean).sort(function (a, b) { return a.score - b.score; })
        .slice(0, 8).map(function (x) { return x.it; });
    }

    function setActive(i) {
      var btns = results.querySelectorAll(".search-item");
      if (!btns.length) return;
      active = (i + btns.length) % btns.length;
      [].forEach.call(btns, function (b, k) { b.classList.toggle("active", k === active); });
      btns[active].scrollIntoView({ block: "nearest" });
    }

    function render() {
            if (!SEARCH_ENABLED) { results.textContent = ""; results.classList.remove("has"); return; }
      var q = input.value.trim();
      current = find(q);
      active = current.length ? 0 : -1;
      results.textContent = "";
      if (!q) { results.classList.remove("has"); return; }
      results.classList.add("has");
      if (!current.length) {
        var e = document.createElement("p");
        e.className = "search-empty";
        e.textContent = "No results for \u201c" + q + "\u201d";
        results.appendChild(e);
        return;
      }
      current.forEach(function (it, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "search-item" + (i === 0 ? " active" : "");
        if (it.img) { var im = document.createElement("img"); im.src = it.img; im.alt = ""; b.appendChild(im); }
        var box = document.createElement("div");
        var nm = document.createElement("div"); nm.className = "search-item-name"; nm.textContent = it.name;
        var meta = document.createElement("div"); meta.className = "search-item-meta";
        meta.textContent = (LABELS[it.cat] || "") + (it.price ? " \u00b7 " + it.price : "");
        box.appendChild(nm); box.appendChild(meta); b.appendChild(box);
        b.addEventListener("click", function () { goTo(it); });
        results.appendChild(b);
      });
    }

    // يفتح فئة الصنف، ويحرك الصف، ويمرر للبطاقة ويلمعها
    function goTo(it) {
      close();
      var radio = document.getElementById("f-" + it.cat);
      if (radio) radio.checked = true;
      var catEl = it.card.closest(".shop-category");
      if (catEl) {
        var idx = [].indexOf.call(it.card.parentNode.children, it.card);
        catEl.setAttribute("data-pos", idx >= 4 ? "end" : "start");
      }
      setTimeout(function () {
        it.card.scrollIntoView({ behavior: "smooth", block: "center" });
        it.card.classList.add("search-hit");
        setTimeout(function () { it.card.classList.remove("search-hit"); }, 2800);
      }, 250);
    }

    trigger.addEventListener("click", open);
    closeBtn.addEventListener("click", close);
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
    input.addEventListener("input", render);
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
      else if (e.key === "Enter") { e.preventDefault(); if (current[active]) goTo(current[active]); }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen()) close(); });
    // اختصار: اضغط / من أي مكان يفتح البحث
    document.addEventListener("keydown", function (e) {
      var t = e.target && e.target.tagName;
      if (e.key === "/" && !isOpen() && t !== "INPUT" && t !== "TEXTAREA") open(e);
    });
  })();


  /* What we value: ظهور البطاقات بالتتابع + ميلان 3D مع الماوس */
  (function () {
    var row = document.querySelector(".values-row");
    if (!row) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var items = [].slice.call(row.children);

    // ظهور بالتتابع لما توصل البطاقات للشاشة
    if ("IntersectionObserver" in window && row.animate) {
      row.classList.add("pre");
      var io = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        io.disconnect();
        row.classList.remove("pre");
        items.forEach(function (el, i) {
          el.animate(
            [{ opacity: 0, transform: "translateY(60px) scale(.92) rotate(-2deg)" }, { opacity: 1, transform: "none" }],
            { duration: 900, delay: i * 160, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }
          );
        });
      }, { threshold: 0.25 });
      io.observe(row);
    }

    // ميلان 3D حسب مكان الماوس على البطاقة
    items.forEach(function (el) {
      if (!el.classList.contains("value")) return;
      el.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = "perspective(800px) rotateX(" + (-y * 10).toFixed(2) + "deg) rotateY(" + (x * 12).toFixed(2) + "deg) translateY(-8px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  })();


  /* فلتر الشوب: يغير الفئة بدون ما الصفحة تقفز، ويثبت الأزرار في مكانها */
  (function () {
    var bar = document.querySelector(".filter-bar");
    if (!bar) return;
    [].forEach.call(bar.querySelectorAll("label.filter-btn"), function (lab) {
      lab.addEventListener("click", function (e) {
        e.preventDefault();                          // يمنع الفوكس اللي يسبب القفزة
        var radio = document.getElementById(lab.getAttribute("for"));
        if (!radio || radio.checked) return;
        var before = bar.getBoundingClientRect().top;
        radio.checked = true;
        radio.dispatchEvent(new Event("change", { bubbles: true }));
        var after = bar.getBoundingClientRect().top;
        if (after !== before) window.scrollTo({ top: window.scrollY + (after - before), behavior: "instant" });
      });
    });
  })();
// التليفون: الأسهم تمشي صورتين في كل ضغطة
document.querySelectorAll(".shop-category").forEach(function (cat) {
  var row = cat.querySelector(".shop-row-cards");
  [[".arrow-left", -1], [".arrow-right", 1]].forEach(function (p) {
    var arrow = cat.querySelector(p[0]);
    if (row && arrow) arrow.addEventListener("click", function () {
      if (window.matchMedia("(max-width: 720px)").matches) row.scrollBy({ left: p[1] * (row.clientWidth - 20), behavior: "smooth" });
    });
  });
});

// التليفون: أسهم لمربعات الأقسام
(function () {
  var tiles = document.querySelector(".cat-tiles");
  if (!tiles) return;
  var nav = document.createElement("div");
  nav.className = "slider-nav cat-nav";
  [["‹", -1, "Previous"], ["›", 1, "Next"]].forEach(function (a) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "slider-arrow";
    b.textContent = a[0];
    b.setAttribute("aria-label", a[2]);
    b.onclick = function () { tiles.scrollBy({ left: a[1] * tiles.clientWidth * 0.6, behavior: "smooth" }); };
    nav.appendChild(b);
  });
  tiles.after(nav);
})();

// التليفون: أسهم لأدوات الماتشا
(function () {
  var cat = document.querySelector(".shop-category.tools");
  var row = cat && cat.querySelector(".shop-row-cards");
  if (!row) return;
  var nav = document.createElement("div");
  nav.className = "slider-nav tools-nav";
  [["‹", -1, "Previous"], ["›", 1, "Next"]].forEach(function (a) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "slider-arrow";
    b.textContent = a[0];
    b.setAttribute("aria-label", a[2]);
    b.onclick = function () { row.scrollBy({ left: a[1] * (row.clientWidth - 20), behavior: "smooth" }); };
    nav.appendChild(b);
  });
  cat.appendChild(nav);
})();

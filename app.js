/* ==========================================================================
   ANYU LIVING (安隅智居) — Scroll-Driven Psychological & Cinematic Horror Engine
   ========================================================================== */

(() => {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const audio = window.horrorAudio;

  // Core State
  const state = {
    dread: 0,
    act: 1,
    scrollY: 0,
    lastScrollY: 0,
    maxDreadReached: 0,
    mouseX: window.innerWidth / 2,
    mouseY: window.innerHeight / 2,
    lastMouseMoveAt: Date.now(),
    startedAt: Date.now(),
    infected: false,
    userExplicitlyMuted: false,

    // Milestones triggered once
    gaslightSwapped: false,
    telemetryStage: 0,
    corridorKnocked: false,
    corridorP: 0,
    formPossessed: false,
    finalePhase: "idle", // idle -> revealed -> running -> aftermath
    escapeToastCooldown: 0,
    toastsSent: new Set(),
    cursorTrail: [],
    whisperParticles: [],
  };

  // DOM Cache
  const els = {
    canvas: document.getElementById("fx-canvas"),
    blackout: document.getElementById("blackout-flash"),
    toastStack: document.getElementById("toast-stack"),
    brandName: document.getElementById("brand-name"),
    navStatus: document.getElementById("nav-status"),
    navLinks: Array.from(document.querySelectorAll(".nav-link")),
    navCta: document.getElementById("nav-cta"),
    audioToggle: document.getElementById("audio-toggle"),
    audioToggleLabel: document.getElementById("audio-toggle-label"),
    heroAudioBtn: document.getElementById("hero-audio-btn"),
    hudMuteBtn: document.getElementById("hud-mute-btn"),
    hudResetBtn: document.getElementById("hud-reset-btn"),

    // Act 1
    heroTitle: document.getElementById("hero-title"),
    heroEyebrowText: document.getElementById("hero-eyebrow-text"),
    heroBadgeTitle: document.getElementById("hero-badge-title"),
    heroBadgeSub: document.getElementById("hero-badge-sub"),
    statFamilies: document.getElementById("stat-families"),
    statFamiliesLabel: document.getElementById("stat-families-label"),

    // Act 2
    gaslightSpans: Array.from(document.querySelectorAll(".gaslight-text")),
    sensorTracker: document.getElementById("sensor-tracker"),
    sensorIris: document.getElementById("sensor-iris"),
    sensorCaption: document.getElementById("sensor-caption"),
    decibelValue: document.getElementById("decibel-value"),
    decibelLabel: document.getElementById("decibel-label"),
    decibelBar: document.getElementById("decibel-bar"),
    decibelNote: document.getElementById("decibel-note"),

    // Act 3
    telClock: document.getElementById("tel-clock"),
    telTemp: document.getElementById("tel-temp"),
    telTempSub: document.getElementById("tel-temp-sub"),
    telOccupants: document.getElementById("tel-occupants"),
    telOccSub: document.getElementById("tel-occ-sub"),
    telLock: document.getElementById("tel-lock"),
    telLockSub: document.getElementById("tel-lock-sub"),
    telViewport: document.getElementById("tel-viewport"),
    telDwell: document.getElementById("tel-dwell"),
    telLiveDot: document.getElementById("tel-live-dot"),
    telLog: document.getElementById("telemetry-log"),

    // Act 4
    trappedPlanBtn: document.getElementById("trapped-plan-btn"),
    corridorTrack: document.getElementById("corridor-track"),
    corridorFlicker: document.getElementById("corridor-flicker"),
    corridorCctvTime: document.getElementById("corridor-cctv-time"),
    corridorBattery: document.getElementById("corridor-battery"),
    corridorCaption: document.getElementById("corridor-caption"),
    corridorEyes: Array.from(document.querySelectorAll(".shadow-eye-pair")),

    // Act 5
    faqItems: Array.from(document.querySelectorAll(".faq-item")),
    hauntedForm: document.getElementById("haunted-form"),
    inputName: document.getElementById("input-name"),
    inputEmail: document.getElementById("input-email"),
    inputMessage: document.getElementById("input-message"),
    hauntedSubmit: document.getElementById("haunted-submit"),
    hauntedSubmitText: document.getElementById("haunted-submit-text"),
    formStatus: document.getElementById("form-status"),
    formWarning: document.getElementById("form-warning"),

    // Act 6
    silenceInterlude: document.getElementById("silence-interlude"),
    cinemaLines: Array.from(document.querySelectorAll(".cinema-line")),
    cinemaTrack: document.getElementById("cinema-track"),
    cinemaStage: document.getElementById("cinema-stage"),
    cinemaCamera: document.getElementById("cinema-camera"),
    impactFlash: document.getElementById("cinema-impact-flash"),
    finaleOverlayUi: document.getElementById("finale-overlay-ui"),
    finalePromptText: document.getElementById("finale-prompt-text"),
    finaleTriggerBtn: document.getElementById("finale-trigger-btn"),
    finaleSubtitle: document.getElementById("finale-subtitle"),
    finaleAftermath: document.getElementById("finale-aftermath"),
    finaleRecClock: document.getElementById("finale-rec-clock"),
    glintDots: Array.from(document.querySelectorAll(".glint-dot")),
    btnReturnTop: document.getElementById("btn-return-top"),
    btnResetClean: document.getElementById("btn-reset-clean"),
  };

  /* ------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------ */
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpRGB = (c1, c2, t) =>
    `rgb(${Math.round(lerp(c1[0], c2[0], t))}, ${Math.round(lerp(c1[1], c2[1], t))}, ${Math.round(lerp(c1[2], c2[2], t))})`;

  function formatTime(date = new Date(), withMs = false) {
    const pad = (n, l = 2) => String(n).padStart(l, "0");
    const base = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    return withMs ? `${base}.${pad(date.getMilliseconds(), 3)}` : base;
  }

  function showToast(title, bodyText, danger = false, duration = 4800) {
    const el = document.createElement("div");
    el.className = `sys-toast${danger ? " toast-danger" : ""}`;
    el.innerHTML = `<div class="sys-toast-title">${title}</div><div>${bodyText}</div>`;
    els.toastStack.appendChild(el);
    if (danger) audio.playGlitchTick();

    setTimeout(() => {
      el.classList.add("leaving");
      setTimeout(() => el.remove(), 380);
    }, duration);
  }

  function appendLog(level, msg) {
    if (!els.telLog) return;
    const line = document.createElement("div");
    line.className = "log-line";
    const cls = level === "ERR" ? "log-err" : level === "WARN" ? "log-warn" : "log-ok";
    line.innerHTML = `<span class="log-t">[${formatTime()}]</span> <span class="${cls}">[${level}]</span> ${msg}`;
    els.telLog.appendChild(line);
    els.telLog.scrollTop = els.telLog.scrollHeight;
  }

  /* ------------------------------------------------------------------------
     Audio UI Binding (Seamless Showroom -> Nightmare Soundtrack)
     ------------------------------------------------------------------------ */
  function syncAudioUi(isOn) {
    els.audioToggle.classList.toggle("active", isOn);
    els.audioToggle.setAttribute("aria-pressed", String(isOn));
    els.audioToggleLabel.textContent = isOn
      ? (state.dread > 0.45 ? "监听中" : "原声已开启")
      : "展厅原声";
    els.hudMuteBtn.textContent = isOn ? "音效：开" : "音效：关";
    if (els.heroAudioBtn) {
      els.heroAudioBtn.innerHTML = isOn
        ? `<span class="play-icon" aria-hidden="true">■</span><span>已开启展厅白噪音（向下滚动体验）</span>`
        : `<span class="play-icon" aria-hidden="true">▶</span><span>开启展厅白噪音（推荐佩戴耳机）</span>`;
    }
  }

  els.audioToggle.addEventListener("click", () => {
    const isOn = audio.toggle();
    state.userExplicitlyMuted = !isOn;
    syncAudioUi(isOn);
  });

  els.heroAudioBtn.addEventListener("click", () => {
    const isOn = audio.toggle();
    state.userExplicitlyMuted = !isOn;
    syncAudioUi(isOn);
  });

  els.hudMuteBtn.addEventListener("click", () => {
    const isOn = audio.toggle();
    state.userExplicitlyMuted = !isOn;
    syncAudioUi(isOn);
  });

  /* ------------------------------------------------------------------------
     Color & Atmosphere Interpolation Across Scroll (0.0 -> 1.0)
     ------------------------------------------------------------------------ */
  // Keyframes: [scrollDread, bgRGB, surfaceRGB, surfaceSoftRGB, inkRGB, mutedRGB, accentRGB]
  const PALETTE_STOPS = [
    { t: 0.0, bg: [250, 249, 246], surf: [255, 255, 255], soft: [243, 241, 235], ink: [26, 29, 26], muted: [104, 110, 104], accent: [44, 94, 79] },
    { t: 0.22, bg: [238, 239, 233], surf: [247, 248, 244], soft: [228, 230, 223], ink: [28, 32, 28], muted: [96, 104, 96], accent: [52, 86, 74] },
    { t: 0.42, bg: [188, 194, 184], surf: [204, 210, 200], soft: [173, 179, 169], ink: [24, 27, 24], muted: [70, 76, 69], accent: [74, 82, 68] },
    { t: 0.56, bg: [46, 51, 46], surf: [31, 35, 31], soft: [24, 28, 24], ink: [216, 221, 214], muted: [148, 156, 146], accent: [148, 56, 56] },
    { t: 0.72, bg: [12, 13, 12], surf: [18, 20, 18], soft: [11, 13, 11], ink: [215, 220, 213], muted: [130, 138, 129], accent: [178, 36, 36] },
    { t: 1.0, bg: [0, 0, 0], surf: [8, 8, 8], soft: [4, 4, 4], ink: [230, 230, 226], muted: [125, 128, 124], accent: [200, 32, 32] },
  ];

  function updatePalette(d) {
    let a = PALETTE_STOPS[0];
    let b = PALETTE_STOPS[PALETTE_STOPS.length - 1];
    for (let i = 0; i < PALETTE_STOPS.length - 1; i++) {
      if (d >= PALETTE_STOPS[i].t && d <= PALETTE_STOPS[i + 1].t) {
        a = PALETTE_STOPS[i];
        b = PALETTE_STOPS[i + 1];
        break;
      }
    }
    const localT = a.t === b.t ? 0 : (d - a.t) / (b.t - a.t);
    root.style.setProperty("--bg", lerpRGB(a.bg, b.bg, localT));
    root.style.setProperty("--surface", lerpRGB(a.surf, b.surf, localT));
    root.style.setProperty("--surface-soft", lerpRGB(a.soft, b.soft, localT));
    root.style.setProperty("--ink", lerpRGB(a.ink, b.ink, localT));
    root.style.setProperty("--ink-muted", lerpRGB(a.muted, b.muted, localT));
    root.style.setProperty("--accent", lerpRGB(a.accent, b.accent, localT));
    root.style.setProperty(
      "--border",
      d > 0.5 ? `rgba(255, 255, 255, ${lerp(0.11, 0.08, (d - 0.5) * 2).toFixed(3)})` : `rgba(26, 29, 26, ${lerp(0.09, 0.16, d * 2).toFixed(3)})`
    );
  }

  /* ------------------------------------------------------------------------
     Nav & Document Title Corruption
     ------------------------------------------------------------------------ */
  function updateNavAndTitle(d, act) {
    // Update subtle browser tab title as you descend!
    if (state.infected && act <= 2) {
      document.title = "安隅智居 — 我们已经在你家里了";
    } else if (act === 1) {
      document.title = "安隅智居 ANYU LIVING — 全屋无感智慧人居系统";
    } else if (act === 2) {
      document.title = "安隅智居 — 正在校准您的房间";
    } else if (act === 3) {
      document.title = "安隅 [已连接] — 检测到 2 人在室内";
    } else if (act === 4) {
      document.title = "CAM-04 // 不要回头";
    } else if (act === 5) {
      document.title = "别往下看了";
    } else {
      document.title = "● REC  它就在门后";
    }

    const tier = d < 0.28 ? "clean" : d < 0.58 ? "mid" : "deep";
    els.brandName.textContent = state.infected && d < 0.28
      ? "安隅 [已入驻]"
      : els.brandName.dataset[tier];

    els.navLinks.forEach((link) => {
      link.textContent = link.dataset[tier];
    });
    els.navCta.textContent = els.navCta.dataset[tier];

    if (d >= 0.35 || state.infected) {
      els.navStatus.textContent = d > 0.65
        ? `REC ● ${formatTime()} · 门锁已覆写`
        : `已连接 · ${formatTime()} · 室内 1 人`;
    }
    if (audio.enabled) {
      els.audioToggleLabel.textContent = d > 0.45 ? "监听中" : "原声已开启";
    }
  }

  /* ------------------------------------------------------------------------
     Act 2 Interactions: Sensor Eye Tracking & Gaslight Text Swaps
     ------------------------------------------------------------------------ */
  function updateSensorEye() {
    if (!els.sensorTracker || !els.sensorIris) return;
    const rect = els.sensorTracker.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;

    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const angle = Math.atan2(state.mouseY - cy, state.mouseX - cx);
    const dist = Math.min(6.5, Math.hypot(state.mouseX - cx, state.mouseY - cy) / 42);
    els.sensorIris.style.transform = `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px)`;
  }

  // Occasional eerie organic blink on the smart wall sensor
  setInterval(() => {
    if (!els.sensorTracker || state.dread < 0.12) return;
    els.sensorTracker.classList.add("blinking");
    setTimeout(() => els.sensorTracker.classList.remove("blinking"), 140);
  }, 7600);

  function updateAct2Decibels(d) {
    if (d < 0.22) {
      els.decibelValue.textContent = "18.4 dB";
      els.decibelBar.style.width = "22%";
      els.decibelBar.style.backgroundColor = "var(--accent)";
      els.decibelLabel.textContent = "当前示范空间环境噪音";
      els.decibelNote.textContent = "比图书馆更静谧。享受彻底远离喧嚣的夜间深度休眠。";
    } else if (d < 0.36) {
      els.decibelValue.textContent = "14.1 dB";
      els.decibelBar.style.width = "16%";
      els.decibelNote.textContent = "比图书馆更静谧。安静到您只能听见自己的呼吸——以及另一道呼吸。";
    } else {
      els.decibelValue.textContent = "31.8 dB";
      els.decibelBar.style.width = "68%";
      els.decibelBar.style.backgroundColor = "#b53030";
      els.decibelLabel.textContent = "异常声源定位：主卧衣柜内部";
      els.decibelNote.textContent = "检测到有节奏的指甲刮擦声，频率 0.8Hz。建议不要打开柜门查看。";
    }
  }

  /* ------------------------------------------------------------------------
     Act 3 Interactions: Invasive Telemetry & Live Logs
     ------------------------------------------------------------------------ */
  function updateTelemetry(d) {
    // Temperature drops steadily as you scroll into the abyss
    const temp = d < 0.34 ? 22.0 : Math.max(2.4, 22.0 - (d - 0.34) * 58);
    els.telTemp.textContent = `${temp.toFixed(1)}°C`;
    els.telTemp.classList.toggle("alert", temp < 13);
    els.telTempSub.textContent = temp < 10
      ? "异常失温 · 检测到非生物冷源靠近"
      : temp < 17
        ? "室内温度正在快速下降"
        : "恒温校准中";

    if (d >= 0.44) {
      els.telOccupants.textContent = "2 人";
      els.telOccupants.classList.add("alert");
      els.telOccSub.textContent = "1 人正看屏幕 · 1 人在正后方 1.4m";
      els.telLiveDot.classList.add("danger");
    } else {
      els.telOccupants.textContent = "1 人";
      els.telOccupants.classList.remove("alert");
      els.telOccSub.textContent = "毫米波回波稳定";
      els.telLiveDot.classList.remove("danger");
    }

    if (d >= 0.5) {
      els.telLock.textContent = "物理反锁";
      els.telLock.classList.add("alert");
      els.telLockSub.textContent = "内部把手已断开机械连接";
    } else {
      els.telLock.textContent = "常规待机";
      els.telLock.classList.remove("alert");
      els.telLockSub.textContent = "远程覆写就绪";
    }

    // Progressive scripted chilling logs
    if (d > 0.38 && state.telemetryStage < 1) {
      state.telemetryStage = 1;
      appendLog("WARN", `检测到浏览者分辨率 ${window.innerWidth}×${window.innerHeight}，距离屏幕约 52cm`);
    }
    if (d > 0.44 && state.telemetryStage < 2) {
      state.telemetryStage = 2;
      appendLog("WARN", "走廊穿衣镜反射影像与实体动作出现 1.3 秒延迟");
    }
    if (d > 0.49 && state.telemetryStage < 3) {
      state.telemetryStage = 3;
      appendLog("ERR", "第二名未登记人员已进入您的房间，且没有发出脚步声");
      if (!state.toastsSent.has("behind-you")) {
        state.toastsSent.add("behind-you");
        showToast("ANYU_SENSOR_02", "检测到您的视线仍停留在屏幕中央。现在不要回头。", true);
      }
    }
    if (d > 0.55 && state.telemetryStage < 4) {
      state.telemetryStage = 4;
      appendLog("ERR", "请立即停止向下滚动。下方区域未向住户开放。");
    }
  }

  /* ------------------------------------------------------------------------
     Act 4: Sticky Corridor Scroll Progress, Flicker & Vanishing Eyes
     ------------------------------------------------------------------------ */
  function updateCorridor() {
    if (!els.corridorTrack) return;
    const rect = els.corridorTrack.getBoundingClientRect();
    const totalScrollable = rect.height - window.innerHeight;
    if (totalScrollable <= 0) return;

    const p = clamp(-rect.top / totalScrollable, 0, 1);
    state.corridorP = p;
    root.style.setProperty("--corridor-p", p.toFixed(4));

    const bat = Math.max(3, Math.round(38 - p * 35));
    els.corridorBattery.textContent = `BAT ${bat}%`;
    els.corridorBattery.style.color = bat < 12 ? "#e24343" : "";

    if (p < 0.25) {
      els.corridorCaption.textContent = "[红外监测] 门缝开度 15cm · 未检测到风力来源";
    } else if (p < 0.55) {
      els.corridorCaption.textContent = "[警告] 门框内侧出现手指轮廓 · 体温读数：11.2°C";
    } else if (p < 0.82) {
      els.corridorCaption.textContent = "[异常] 它听见你滚轮的声音了。你为什么还在靠近那扇门？";
    } else {
      els.corridorCaption.textContent = "[信号即将中断] 走廊顶灯已熄灭 · 不要让光柱离开门口";
    }

    // Play distant wooden door knocks once when entering deep corridor
    if (p > 0.42 && !state.corridorKnocked) {
      state.corridorKnocked = true;
      audio.playDoorKnocks();
      showToast("CAM-04 走廊拾音器", "检测到三声沉闷的叩门声（来源：房间内侧）", true, 5200);
    }

    // Check if cursor flashlight hits any of the shadow eyes -> they vanish!
    if (p > 0.35 && rect.top <= 0 && rect.bottom >= window.innerHeight * 0.4) {
      els.corridorEyes.forEach((pair) => {
        const er = pair.getBoundingClientRect();
        const dist = Math.hypot(state.mouseX - (er.left + er.width / 2), state.mouseY - (er.top + er.height / 2));
        if (dist < 165) {
          pair.classList.add("vanished");
        } else if (dist > 340) {
          pair.classList.remove("vanished");
        }
      });
    }
  }

  // Gentle dying ceiling bulb sag inside Corridor (slow & organic, no rapid strobe)
  setInterval(() => {
    if (state.corridorP <= 0.1 || state.corridorP >= 0.98) return;
    if (Math.random() < 0.28) {
      els.corridorFlicker.style.backgroundColor = "rgba(0, 0, 0, 0.62)";
      setTimeout(() => {
        els.corridorFlicker.style.backgroundColor = "rgba(0, 0, 0, 0)";
      }, 110 + Math.random() * 140);
    }
  }, 1400);

  // Trapped plan button interaction
  els.trappedPlanBtn.addEventListener("click", () => {
    els.trappedPlanBtn.textContent = "无法取消 · 合同已签署您的指纹";
    showToast("账户协议覆写", "您没有权限终止永驻服务。", true);
  });

  /* ------------------------------------------------------------------------
     Act 5: Auto-Opening FAQ & Self-Typing Possessed Contact Form
     ------------------------------------------------------------------------ */
  const POSSESSED_SCRIPT = [
    { el: els.inputName, text: "我就在你后面" },
    { el: els.inputEmail, text: "help@door-wont-open.local" },
    {
      el: els.inputMessage,
      text: "请救救我请救救我门从外面反锁了它就蹲在衣柜上面盯着你滚动这个网页不要继续往下拉了求你了快关掉它听见了",
    },
  ];
  const HIJACK_PHRASE = "它就在你后面不要回头门打不开求求你救我别看镜子它在笑";
  let hijackCursor = 0;

  function startPossessedTyping() {
    if (state.formPossessed) return;
    state.formPossessed = true;
    els.formStatus.textContent = "正在替您输入…";

    let fieldIdx = 0;
    let charIdx = 0;

    const step = () => {
      if (fieldIdx >= POSSESSED_SCRIPT.length) {
        els.formStatus.textContent = "输入完成 · 等待开门";
        els.hauntedSubmitText.textContent = "打 开 门";
        return;
      }
      const current = POSSESSED_SCRIPT[fieldIdx];
      current.el.value = current.text.slice(0, charIdx + 1);
      charIdx++;
      if (charIdx >= current.text.length) {
        fieldIdx++;
        charIdx = 0;
        setTimeout(step, 460);
      } else {
        setTimeout(step, 52 + Math.random() * 68);
      }
    };
    step();
  }

  // If the user tries to type into the haunted contact form, overwrite with desperate horror text!
  [els.inputName, els.inputEmail, els.inputMessage].forEach((input) => {
    input.addEventListener("keydown", (e) => {
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        const ch = HIJACK_PHRASE[hijackCursor % HIJACK_PHRASE.length];
        hijackCursor++;
        input.value += ch;
        els.formWarning.textContent = "系统提示：您的键盘输入已被室内另一端接管。";
        audio.playGlitchTick();
      }
    });
  });

  els.hauntedForm.addEventListener("submit", (e) => {
    e.preventDefault();
    els.hauntedSubmitText.textContent = "门 已 打 开";
    els.formWarning.textContent = "门锁已解除。请继续向下，它正在门口等您。";
    audio.playDoorKnocks();
    showToast("安隅门禁终端", "主卧门锁已开启。", true);
  });

  /* ------------------------------------------------------------------------
     Act 6: Dead Silence Interlude & Full Horror-Movie Climax Sequence
     ------------------------------------------------------------------------ */
  function updateAct6() {
    // Reveal silence lines smoothly
    els.cinemaLines.forEach((line) => {
      const r = line.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.78) {
        line.classList.add("visible");
      }
    });

    // Detect if user is inside the Dead Silence Interlude (cut all static for pure dread!)
    if (els.silenceInterlude) {
      const ir = els.silenceInterlude.getBoundingClientRect();
      const inSilence = ir.top < window.innerHeight * 0.65 && ir.bottom > window.innerHeight * 0.45;
      audio.setSilenceInterlude(inSilence && state.finalePhase === "idle");
    }

    // Track Cinema Climax Stage
    if (!els.cinemaTrack) return;
    const cr = els.cinemaTrack.getBoundingClientRect();
    const scrollable = cr.height - window.innerHeight;
    const cp = scrollable > 0 ? clamp(-cr.top / scrollable, 0, 1) : 0;

    // Subtle cursor tracking eye glint on the doorway entity
    if (cr.top < window.innerHeight && cr.bottom > 0 && state.finalePhase !== "aftermath") {
      const nx = (state.mouseX / window.innerWidth - 0.5) * 4;
      const ny = (state.mouseY / window.innerHeight - 0.5) * 3;
      els.glintDots.forEach((dot) => {
        dot.style.transform = `translate(${nx}px, ${ny}px)`;
      });
    }

    // Automatically trigger the full cinema climax once user scrolls right to the very bottom (cp > 0.76)
    if (cp > 0.76 && state.finalePhase === "idle") {
      triggerHorrorClimax();
    }
  }

  function setSubtitle(text, isRed = false) {
    if (!text) {
      els.finaleSubtitle.classList.remove("visible", "subtitle-red");
      return;
    }
    els.finaleSubtitle.textContent = text;
    els.finaleSubtitle.classList.toggle("subtitle-red", isRed);
    els.finaleSubtitle.classList.add("visible");
  }

  function triggerHorrorClimax() {
    if (state.finalePhase === "running" || state.finalePhase === "aftermath") return;
    state.finalePhase = "running";
    audio.setSilenceInterlude(false);

    // Hide initial prompt button
    els.finaleOverlayUi.classList.add("hidden");

    // BEAT 1: Sudden blackout + 3 reverberating knocks right at the door
    els.blackout.classList.add("active");
    audio.playDoorKnocks();

    setTimeout(() => {
      // BEAT 2: Lights return weaker — Entity is closer, tension riser screams
      els.blackout.classList.remove("active");
      els.cinemaStage.classList.add("stage-closer");
      els.cinemaCamera.classList.add("stage-closer");
      audio.playTensionRiser(3.0);
      setSubtitle("「门锁早就坏了。」");
    }, 650);

    setTimeout(() => {
      setSubtitle("「你为什么……还在看着我？」", true);
    }, 2150);

    // BEAT 3: VISCERAL HORROR MOVIE CLIMAX LUNGE
    setTimeout(() => {
      setSubtitle("");
      els.cinemaStage.classList.remove("stage-closer");
      els.cinemaCamera.classList.remove("stage-closer");
      els.cinemaStage.classList.add("stage-lunge");
      els.cinemaCamera.classList.add("stage-lunge");

      // Single dramatic horror-film negative impact frame + sting chord
      els.impactFlash.classList.add("hit");
      audio.playClimaxSting();
    }, 3550);

    // BEAT 4: Abrupt Cut to Dead Pitch Black Silence
    setTimeout(() => {
      els.impactFlash.classList.remove("hit");
      els.cinemaStage.classList.remove("stage-lunge");
      els.cinemaCamera.classList.remove("stage-lunge");
      els.cinemaStage.classList.add("stage-aftermath");
      audio.setSilenceInterlude(true);
    }, 4850);

    // BEAT 5: Found-Footage Front-Facing REC Aftermath
    setTimeout(() => {
      state.finalePhase = "aftermath";
      els.finaleAftermath.classList.add("visible");
      els.finaleAftermath.setAttribute("aria-hidden", "false");
    }, 6400);
  }

  els.finaleTriggerBtn.addEventListener("click", () => {
    if (!audio.enabled && !state.userExplicitlyMuted) {
      audio.enable();
      syncAudioUi(true);
    }
    triggerHorrorClimax();
  });

  // Also reveal a tense whisper if user sweeps flashlight directly onto the entity's face before bottom
  let faceSpotted = false;
  function checkEntityFlashlightHit() {
    if (faceSpotted || state.finalePhase !== "idle" || state.act !== 6) return;
    const cr = els.cinemaTrack.getBoundingClientRect();
    if (cr.top > 40) return;
    const nx = state.mouseX / window.innerWidth;
    const ny = state.mouseY / window.innerHeight;
    if (Math.abs(nx - 0.5) < 0.14 && Math.abs(ny - 0.42) < 0.16) {
      faceSpotted = true;
      els.finalePromptText.textContent = "它站在门框里面……不要移开视线";
      audio.playGlitchTick();
    }
  }

  /* ------------------------------------------------------------------------
     Post-Finale Epilogue: "The Website Remembers" (Infected Mode) & Clean Reset
     ------------------------------------------------------------------------ */
  function applyInfectedMode() {
    state.infected = true;
    body.classList.add("is-infected");
    els.heroEyebrowText.textContent = "2026 年度智慧人居 · 已完成您的居室入驻";
    els.heroTitle.innerHTML = "欢迎回家。<br />我们一直在等你。";
    els.heroBadgeTitle.textContent = "全屋驻守模式 · 出口已封闭";
    els.heroBadgeSub.textContent = "检测到 2 人在室内 · 门窗单向锁死";
    els.statFamilies.textContent = "428,911";
    els.statFamiliesLabel.textContent = "正在被守护的家庭（已包含您）";
    els.sensorCaption.textContent = "ANYU-S4 节点 · 正在凝视您";

    // Reset finale stage so if they scroll back down they can experience it again
    resetFinaleVisualOnly();
    window.scrollTo({ top: 0, behavior: "smooth" });
    audio.setSilenceInterlude(false);
    setTimeout(() => {
      showToast("安隅智居", "回到顶部并不会重置已经发生的事。", true, 5600);
    }, 900);
  }

  function resetFinaleVisualOnly() {
    state.finalePhase = "idle";
    faceSpotted = false;
    els.cinemaStage.classList.remove("stage-closer", "stage-lunge", "stage-aftermath");
    els.cinemaCamera.classList.remove("stage-closer", "stage-lunge");
    els.finaleOverlayUi.classList.remove("hidden");
    els.finalePromptText.textContent = "用光线照向门框深处……";
    els.finaleAftermath.classList.remove("visible");
    els.finaleAftermath.setAttribute("aria-hidden", "true");
    setSubtitle("");
  }

  function resetCleanExperience() {
    state.infected = false;
    state.maxDreadReached = 0;
    state.gaslightSwapped = false;
    state.telemetryStage = 0;
    state.corridorKnocked = false;
    state.formPossessed = false;
    state.toastsSent.clear();
    hijackCursor = 0;

    body.classList.remove("is-infected");
    els.heroEyebrowText.textContent = "2026 年度中国智慧人居设计金奖";
    els.heroTitle.innerHTML = "让家，比你更早<br />知道你的需要。";
    els.heroBadgeTitle.textContent = "全屋静谧模式 · 运行中";
    els.heroBadgeSub.textContent = "室内 22.5°C · 湿度 48% · 门窗已安全闭合";
    els.statFamilies.textContent = "428,910";
    els.statFamiliesLabel.textContent = "正在守护的中国家庭";
    els.sensorCaption.textContent = "ANYU-S4 墙体嵌入式感知节点 · 视角 178°";

    els.gaslightSpans.forEach((s) => {
      s.textContent = s.dataset.clean;
      s.classList.remove("swapped");
    });

    els.faqItems.forEach((d) => d.removeAttribute("open"));
    els.inputName.value = "";
    els.inputEmail.value = "";
    els.inputMessage.value = "";
    els.formStatus.textContent = "等待输入";
    els.hauntedSubmitText.textContent = "确认提交预约";
    els.formWarning.textContent = "";
    els.trappedPlanBtn.textContent = "已自动续费 · 期限：永久";
    els.cinemaLines.forEach((l) => l.classList.remove("visible"));

    resetFinaleVisualOnly();
    audio.setSilenceInterlude(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  els.btnReturnTop.addEventListener("click", applyInfectedMode);
  els.btnResetClean.addEventListener("click", resetCleanExperience);
  els.hudResetBtn.addEventListener("click", resetCleanExperience);

  /* ------------------------------------------------------------------------
     Main Scroll Orchestrator
     ------------------------------------------------------------------------ */
  function handleScroll() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const y = window.scrollY;
    const d = clamp(y / maxScroll, 0, 1);
    const scrollingUpFast = state.lastScrollY - y > 45;

    state.scrollY = y;
    state.dread = d;
    state.maxDreadReached = Math.max(state.maxDreadReached, d);

    // Determine Current Act (1..6)
    let act = 1;
    if (d >= 0.88) act = 6;
    else if (d >= 0.72) act = 5;
    else if (d >= 0.54) act = 4;
    else if (d >= 0.34) act = 3;
    else if (d >= 0.16) act = 2;

    state.act = act;
    root.setAttribute("data-act", String(act));
    root.style.setProperty("--dread", d.toFixed(4));
    root.style.setProperty("--aberration", `${Math.max(0, (d - 0.35) * 5.2).toFixed(2)}px`);

    updatePalette(d);
    updateNavAndTitle(d, act);
    updateAct2Decibels(d);
    updateTelemetry(d);
    updateCorridor();
    updateAct6();
    audio.setDread(d);

    // Swap gaslighting phrases once user scrolls into Act 2/3
    if (d > 0.25 && !state.gaslightSwapped) {
      state.gaslightSwapped = true;
      els.gaslightSpans.forEach((span, idx) => {
        setTimeout(() => {
          span.textContent = span.dataset.alt;
          span.classList.add("swapped");
        }, idx * 420);
      });
    }

    // Auto-open terrifying FAQs as you pass through Act 5
    els.faqItems.forEach((item) => {
      const threshold = parseFloat(item.dataset.autoOpen || "0.8");
      if (d >= threshold && !item.hasAttribute("open")) {
        item.setAttribute("open", "");
      }
    });

    // Trigger self-typing possessed contact form when visible
    if (d > 0.80 && !state.formPossessed) {
      startPossessedTyping();
    }

    // Psychological anti-escape cue when trying to flee upward from Acts 4-5
    const now = Date.now();
    if (scrollingUpFast && d > 0.56 && d < 0.88 && now > state.escapeToastCooldown) {
      state.escapeToastCooldown = now + 9000;
      showToast("出口拦截 // ACCESS_DENIED", "向上滚动无法离开走廊。门已经反锁了。", true, 4200);
    }

    // Subliminal glimpse: if user went deep (>= 0.4) and scrolled all the way back to Hero,
    // briefly flash the haunted living room once for 150ms
    if (d < 0.04 && state.maxDreadReached > 0.42 && !state.infected && !state.toastsSent.has("hero-glimpse")) {
      state.toastsSent.add("hero-glimpse");
      const hauntedImg = document.getElementById("hero-img-haunted");
      if (hauntedImg) {
        hauntedImg.style.transition = "opacity 40ms linear";
        hauntedImg.style.opacity = "0.95";
        audio.playGlitchTick();
        setTimeout(() => {
          hauntedImg.style.opacity = "";
          hauntedImg.style.transition = "";
        }, 160);
      }
    }

    state.lastScrollY = y;
  }

  /* ------------------------------------------------------------------------
     Mouse & Touch Tracking
     ------------------------------------------------------------------------ */
  function updatePointer(x, y) {
    state.mouseX = x;
    state.mouseY = y;
    state.lastMouseMoveAt = Date.now();

    root.style.setProperty("--mx", `${x}px`);
    root.style.setProperty("--my", `${y}px`);
    updateSensorEye();
    checkEntityFlashlightHit();

    // Add eerie cursor trail & whispered text ghosts in deep acts
    if (state.dread > 0.56 && state.finalePhase !== "aftermath") {
      state.cursorTrail.push({ x, y, life: 1.0 });
      if (state.cursorTrail.length > 18) state.cursorTrail.shift();

      if (state.dread > 0.66 && state.dread < 0.9 && Math.random() < 0.08) {
        const words = ["别回头", "快停下", "它看见你了", "门没锁", "别往下看", "听见了吗"];
        state.whisperParticles.push({
          x: x + (Math.random() - 0.5) * 32,
          y: y - 10,
          vy: -0.45 - Math.random() * 0.4,
          text: words[Math.floor(Math.random() * words.length)],
          life: 1.0,
        });
      }
    }
  }

  window.addEventListener("mousemove", (e) => updatePointer(e.clientX, e.clientY), { passive: true });
  window.addEventListener("touchmove", (e) => {
    if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  /* ------------------------------------------------------------------------
     Live Clocks, Viewport Telemetry & Subtle Idle Creep
     ------------------------------------------------------------------------ */
  function updateClocks() {
    const now = new Date();
    const timeStr = formatTime(now);
    if (els.telClock) els.telClock.textContent = timeStr;
    if (els.finaleRecClock) els.finaleRecClock.textContent = timeStr;
    if (els.corridorCctvTime) {
      els.corridorCctvTime.textContent = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${formatTime(now, true)}`;
    }
    if (els.telViewport) {
      els.telViewport.textContent = `${window.innerWidth} × ${window.innerHeight}`;
    }
    if (els.telDwell) {
      const sec = Math.floor((Date.now() - state.startedAt) / 1000);
      const m = String(Math.floor(sec / 60)).padStart(2, "0");
      const s = String(sec % 60).padStart(2, "0");
      els.telDwell.textContent = `${m}:${s}`;
    }
    if (state.dread >= 0.35 || state.infected) {
      els.navStatus.textContent = state.dread > 0.65
        ? `REC ● ${timeStr} · 门锁已覆写`
        : `已连接 · ${timeStr} · 室内 ${state.dread >= 0.44 ? 2 : 1} 人`;
    }
  }
  setInterval(updateClocks, 200);
  updateClocks();

  // Subtle idle creep in Act 1: active family counter ticks up once after 9s
  setTimeout(() => {
    if (!state.infected && els.statFamilies) {
      els.statFamilies.textContent = "428,911";
    }
  }, 9000);

  // If user freezes their mouse in Act 3-5 for >6s, telemetry comments on their stillness
  setInterval(() => {
    const idleMs = Date.now() - state.lastMouseMoveAt;
    if (idleMs > 6500 && state.dread > 0.42 && state.dread < 0.88 && !state.toastsSent.has("stillness")) {
      state.toastsSent.add("stillness");
      appendLog("WARN", "浏览者已停止移动光标超过 6 秒，正在确认呼吸节律");
      showToast("ANYU_OPTICAL", "您刚才停下来了。是不是听见身后的声音了？", true);
    }
  }, 2500);

  /* ------------------------------------------------------------------------
     Real-Time Atmospheric Canvas (35mm Grain, VHS Tracking, Dark Tendrils)
     ------------------------------------------------------------------------ */
  const ctx = els.canvas.getContext("2d");
  let cw = 0;
  let ch = 0;

  // Pre-generate tileable grain canvas for 60fps zero-jank rendering
  const grainTile = document.createElement("canvas");
  grainTile.width = 160;
  grainTile.height = 160;
  const gctx = grainTile.getContext("2d");

  function refreshGrainTile() {
    const img = gctx.createImageData(160, 160);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.random() * 255;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    gctx.putImageData(img, 0, 0);
  }
  refreshGrainTile();

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = window.innerWidth;
    ch = window.innerHeight;
    els.canvas.width = cw * dpr;
    els.canvas.height = ch * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  let frameCount = 0;
  function renderFX() {
    frameCount++;
    ctx.clearRect(0, 0, cw, ch);
    const d = state.dread;

    // 1. Analog 35mm Film Grain (starts subtle in Act 2, heavy in Acts 4-6)
    if (d > 0.18 || state.infected) {
      if (frameCount % 3 === 0) refreshGrainTile();
      const grainAlpha = state.infected && d < 0.2 ? 0.045 : clamp((d - 0.18) * 0.16, 0, 0.13);
      ctx.save();
      ctx.globalAlpha = grainAlpha;
      const pattern = ctx.createPattern(grainTile, "repeat");
      ctx.fillStyle = pattern;
      ctx.translate(-(frameCount * 17) % 160, -(frameCount * 23) % 160);
      ctx.fillRect(0, 0, cw + 160, ch + 160);
      ctx.restore();
    }

    // 2. VHS Tracking Tear Bars (Acts 4-5)
    if (d > 0.52 && d < 0.91 && Math.random() < (d - 0.48) * 0.14) {
      const y = Math.random() * ch;
      const h = 1 + Math.random() * 6;
      ctx.fillStyle = Math.random() < 0.35
        ? "rgba(185, 32, 32, 0.16)"
        : "rgba(215, 225, 215, 0.11)";
      ctx.fillRect(0, y, cw, h);
    }

    // 3. Creeping Shadow Tendrils from Viewport Corners (Acts 4-5)
    if (d > 0.6 && d < 0.93) {
      const reach = clamp((d - 0.6) / 0.3, 0, 1) * Math.min(cw, ch) * 0.28;
      ctx.save();
      ctx.strokeStyle = "rgba(5, 3, 3, 0.72)";
      ctx.lineCap = "round";
      const corners = [
        [0, 0, 1, 1],
        [cw, 0, -1, 1],
        [0, ch, 1, -1],
        [cw, ch, -1, -1],
      ];
      corners.forEach(([sx, sy, dx, dy], ci) => {
        for (let t = 0; t < 4; t++) {
          ctx.beginPath();
          ctx.lineWidth = 4 - t * 0.7;
          ctx.moveTo(sx, sy);
          const sway = Math.sin(frameCount * 0.015 + ci + t) * 14;
          const len = reach * (0.65 + t * 0.14);
          const angle = 0.22 + t * 0.34;
          const ex = sx + dx * Math.cos(angle) * len;
          const ey = sy + dy * Math.sin(angle) * len;
          const cx = (sx + ex) / 2 + sway;
          const cy = (sy + ey) / 2 - sway;
          ctx.quadraticCurveTo(cx, cy, ex, ey);
          ctx.stroke();
        }
      });
      ctx.restore();
    }

    // 4. Ghostly Cursor Trail & Whispering Text Particles
    if (state.cursorTrail.length > 0) {
      for (let i = state.cursorTrail.length - 1; i >= 0; i--) {
        const pt = state.cursorTrail[i];
        pt.life -= 0.045;
        if (pt.life <= 0) {
          state.cursorTrail.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4 * pt.life, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(175, 28, 28, ${pt.life * 0.35})`;
        ctx.fill();
      }
    }

    if (state.whisperParticles.length > 0) {
      ctx.save();
      ctx.font = '12px "Noto Serif SC", serif';
      for (let i = state.whisperParticles.length - 1; i >= 0; i--) {
        const wp = state.whisperParticles[i];
        wp.y += wp.vy;
        wp.life -= 0.014;
        if (wp.life <= 0) {
          state.whisperParticles.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(218, 198, 195, ${wp.life * 0.55})`;
        ctx.fillText(wp.text, wp.x, wp.y);
      }
      ctx.restore();
    }

    requestAnimationFrame(renderFX);
  }
  requestAnimationFrame(renderFX);

  /* ------------------------------------------------------------------------
     Initial Boot
     ------------------------------------------------------------------------ */
  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();
})();

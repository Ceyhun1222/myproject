/* SIMA Pay — Telegram Mini App
   Port of the SwiftUI prototype: same screens, same copy, same logic.
   Bilingual (AZ/RU) — language is chosen in the header and persisted. */

const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
const $ = (sel) => document.querySelector(sel);

const STORAGE_KEY = "simapay.cards.v1";
const LANG_KEY = "simapay.lang.v1";
const PROFILE_KEY = "simapay.profile.v1";
/* Backend base URL. Override at deploy time or via ?api= query for local testing. */
const API_BASE = (() => {
  try {
    const fromQuery = new URLSearchParams(location.search).get("api");
    if (fromQuery) return fromQuery.replace(/\/$/, "");
  } catch {}
  return "http://localhost:5282";
})();

/* ---------------- i18n ---------------- */

const STRINGS = {
  az: {
    avatarAria: "Profil",
    back: "Geri",
    start: "Başla",
    greeting: "Salam 👋",
    headline: "Ödənişlər<br>biometriya ilə təhlükəsiz",
    emptyTitle: "Hələ kart əlavə etməmisiniz",
    emptySub: "Bank kartınızı əlavə edin və biometriya ilə<br>təhlükəsiz aktivləşdirin",
    addCard: "Bank kartı əlavə et",
    featBiometric: "Biometrik",
    featBiometricSub: "Üz tanınması",
    featSecure: "Təhlükəsiz",
    featSecureSub: "3D Secure",
    featFast: "Sürətli",
    featFastSub: "1-tap ödəniş",
    cardsTitle: "Kartlarım",
    newCard: "Yeni kart",
    pageTitle: "Yeni kart",
    pageSub: "Kart məlumatlarını daxil edin",
    cardExpiryLabel: "BİTMƏ",
    fieldNumber: "Kart nömrəsi",
    fieldExpiry: "Bitmə tarixi",
    fieldCvv: "CVV",
    expiryPlaceholder: "AA/İİ",
    notice: "Növbəti addımda biometrik təsdiqləmə tələb olunur",
    continue: "Davam et",
    bioTitle: "Üz tanınması",
    bioPrompt: "Üzünüzü çərçivəyə yerləşdirin",
    scanCta: "Üz tanınmasına başla",
    scanning: "Skan edilir...",
    statusActive: "Aktiv",
    statusPending: "Gözləmədə",
    deleteAria: "Kartı sil",
    deleteConfirm: (masked) => `«${masked}» kartını silmək istəyirsiniz?`,
    cameraHint: "Kamera əlçatmazdır — simulyasiya ilə davam edilir",
    faceSearching: "Üz axtarılır",
    faceDetected: "Üzü çərçivədə saxlayın",
    faceReady: "Hazırdır — davam edin",
    faceTooClose: "Bir az aralı durun",
    faceTooFar: "Kameraya yaxınlaşın",
    faceTurn: "Düz baxın",
    faceTilt: "Başınızı düz tutun",
    faceEyesClosed: "Gözlərinizi açın",
    faceGaze: "Kameraya baxın",
    faceMoving: "Hərəkətsiz qalın",
    faceHold: "Saxlayın…",
    faceProgress: (n, total) => `${n}/${total}`,
    profileTitle: "Profiliniz",
    profileSub: "Biometrik təsdiq tamamlandı — məlumatlarınızı doldurun",
    profileVerified: "Biometriya təsdiqləndi",
    fieldFirstName: "Ad",
    fieldLastName: "Soyad",
    fieldEmail: "E-poçt",
    fieldPhone: "Mobil nömrə",
    firstNamePlaceholder: "Adınız",
    lastNamePlaceholder: "Soyadınız",
    emailPlaceholder: "ad@example.com",
    phonePlaceholder: "50 123 45 67",
    profileSave: "Yadda saxla",
    profileSkip: "Keç",
    profileSaved: "Profil yadda saxlanıldı",
    profileSavedLocal: "Profil cihazda saxlanıldı — server əlçatmazdır",
    profileSaveFailed: "Profil saxlanıla bilmədi",
    profileErrName: "Ad və soyad daxil edin",
    profileErrEmail: "E-poçt düzgün deyil",
    profileErrPhone: "Nömrə 9 rəqəmdən ibarət olmalıdır",
    editAria: "Kartı dəyiş",
    editTitle: "Kartı dəyiş",
    editSub: "Məlumatları yeniləyin",
    editSave: "Yadda saxla",
    editNoChanges: "Dəyişiklik yoxdur",
    editSaved: "Kart yeniləndi",
    editVerifyTitle: "Şəxsiyyətin təsdiqi",
    editVerifyPrompt: "Kartı dəyişmək üçün üzünüzü təsdiqləyin",
    editVerifyCta: "Üzü təsdiqlə",
    editMismatch: "Üz profildəki foto ilə uyğun gəlmir — yenidən cəhd edin",
    editNoPhoto: "Profildə foto yoxdur — yoxlama keçildi",
    editChangedNeedBio: "Dəyişiklikləri təsdiqləmək üçün üzünüzü skan edin",
    noBiometricHint: "Bu cihazda biometriya yoxdur — simulyasiya edilir",
    oldTelegramHint: "Telegram versiyanız biometriyanı dəstəkləmir — simulyasiya edilir",
    browserHint: "Brauzer rejimi: Face ID yalnız Telegram daxilində işləyir, indi simulyasiya edilir",
    reason: "Kartı aktivləşdirmək üçün üz tanınması",
    errUnavailable: "Bu cihazda biometriya mövcud deyil",
    errTimeout: "Biometriya cavab vermədi",
    errFailed: "Tanınma uğursuz oldu",
    errDenied: "Biometriya icazəsi verilmədi",
  },
  ru: {
    avatarAria: "Профиль",
    back: "Назад",
    start: "Начать",
    greeting: "Здравствуйте 👋",
    headline: "Платежи<br>безопасны с биометрией",
    emptyTitle: "Вы ещё не добавили карту",
    emptySub: "Добавьте банковскую карту и активируйте её<br>безопасно с помощью биометрии",
    addCard: "Добавить банковскую карту",
    featBiometric: "Биометрия",
    featBiometricSub: "Распознавание лица",
    featSecure: "Безопасно",
    featSecureSub: "3D Secure",
    featFast: "Быстро",
    featFastSub: "Оплата в 1 касание",
    cardsTitle: "Мои карты",
    newCard: "Новая карта",
    pageTitle: "Новая карта",
    pageSub: "Введите данные карты",
    cardExpiryLabel: "СРОК",
    fieldNumber: "Номер карты",
    fieldExpiry: "Срок действия",
    fieldCvv: "CVV",
    expiryPlaceholder: "ММ/ГГ",
    notice: "На следующем шаге потребуется биометрическое подтверждение",
    continue: "Продолжить",
    bioTitle: "Распознавание лица",
    bioPrompt: "Разместите лицо в рамке",
    scanCta: "Начать распознавание лица",
    scanning: "Сканирование...",
    statusActive: "Активна",
    statusPending: "Ожидает",
    deleteAria: "Удалить карту",
    deleteConfirm: (masked) => `Удалить карту «${masked}»?`,
    cameraHint: "Камера недоступна — продолжаем с имитацией",
    faceSearching: "Поиск лица",
    faceDetected: "Держите лицо в рамке",
    faceReady: "Готово — продолжайте",
    faceTooClose: "Отодвиньтесь немного",
    faceTooFar: "Приблизьтесь к камере",
    faceTurn: "Смотрите прямо",
    faceTilt: "Держите голову ровно",
    faceEyesClosed: "Откройте глаза",
    faceGaze: "Смотрите в камеру",
    faceMoving: "Не двигайтесь",
    faceHold: "Держите…",
    faceProgress: (n, total) => `${n}/${total}`,
    profileTitle: "Ваш профиль",
    profileSub: "Биометрия подтверждена — заполните свои данные",
    profileVerified: "Биометрия подтверждена",
    fieldFirstName: "Имя",
    fieldLastName: "Фамилия",
    fieldEmail: "Email",
    fieldPhone: "Мобильный номер",
    firstNamePlaceholder: "Ваше имя",
    lastNamePlaceholder: "Ваша фамилия",
    emailPlaceholder: "name@example.com",
    phonePlaceholder: "50 123 45 67",
    profileSave: "Сохранить",
    profileSkip: "Пропустить",
    profileSaved: "Профиль сохранён",
    profileSavedLocal: "Профиль сохранён на устройстве — сервер недоступен",
    profileSaveFailed: "Не удалось сохранить профиль",
    profileErrName: "Введите имя и фамилию",
    profileErrEmail: "Некорректный email",
    profileErrPhone: "Номер должен содержать 9 цифр",
    editAria: "Изменить карту",
    editTitle: "Изменить карту",
    editSub: "Обновите данные",
    editSave: "Сохранить",
    editNoChanges: "Изменений нет",
    editSaved: "Карта обновлена",
    editVerifyTitle: "Подтверждение личности",
    editVerifyPrompt: "Подтвердите лицо, чтобы изменить карту",
    editVerifyCta: "Подтвердить лицо",
    editMismatch: "Лицо не совпадает с фото в профиле — попробуйте снова",
    editNoPhoto: "В профиле нет фото — проверка пропущена",
    editChangedNeedBio: "Отсканируйте лицо, чтобы подтвердить изменения",
    noBiometricHint: "На этом устройстве нет биометрии — используется имитация",
    oldTelegramHint: "Ваша версия Telegram не поддерживает биометрию — используется имитация",
    browserHint: "Режим браузера: Face ID работает только в Telegram, сейчас используется имитация",
    reason: "Распознавание лица для активации карты",
    errUnavailable: "На этом устройстве биометрия недоступна",
    errTimeout: "Биометрия не ответила",
    errFailed: "Распознавание не удалось",
    errDenied: "Доступ к биометрии не предоставлен",
  },
};

let lang = "az";

function t(key) {
  const table = STRINGS[lang] || STRINGS.az;
  const value = table[key];
  if (typeof value === "function") return value.apply(null, Array.prototype.slice.call(arguments, 1));
  return value !== undefined ? value : (STRINGS.az[key] || key);
}

function loadLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === "ru" || saved === "az") return saved;
  } catch {}
  // Telegram exposes the client language; default to Russian speakers when detected.
  const code = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.language_code) || "";
  return code.toLowerCase().startsWith("ru") ? "ru" : "az";
}

function applyStaticText() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.getAttribute("data-i18n"));
  });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    el.innerHTML = t(el.getAttribute("data-i18n-html"));
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria")));
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.setAttribute("placeholder", t(el.getAttribute("data-i18n-placeholder")));
  });
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    const active = btn.getAttribute("data-lang") === lang;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });
}

function setLanguage(next) {
  if (next !== "az" && next !== "ru") return;
  lang = next;
  try { localStorage.setItem(LANG_KEY, lang); } catch {}
  applyStaticText();
  renderHome();
  updatePreview();
  applyFaceCopy();
  renderPhoneMenu();
  hapticImpact("light");
}

const state = {
  cards: [],
  pending: null,
  scanning: false,
  scanToken: 0,
  /* Biometric mode: "add" (new card), "verify" (identity check before edit),
     "edit" (confirm changed card values). */
  bioMode: "add",
  editCardId: null,
};

/* ---------------- formatters (CardFormatter.swift) ---------------- */

const digitsOf = (raw) => (raw || "").replace(/\D/g, "");

function formatNumber(raw) {
  const digits = digitsOf(raw).slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(raw) {
  const digits = digitsOf(raw).slice(0, 4);
  if (digits.length <= 2) return digits;
  return digits.slice(0, 2) + "/" + digits.slice(2);
}

function sanitizeCVV(raw) {
  return digitsOf(raw).slice(0, 3);
}

const isValidNumber = (raw) => digitsOf(raw).length === 16;
const isValidExpiry = (raw) => {
  const digits = digitsOf(raw);
  if (digits.length !== 4) return false;
  const mm = parseInt(digits.slice(0, 2), 10);
  return mm >= 1 && mm <= 12;
};
const isValidCVV = (raw) => digitsOf(raw).length === 3;

function brandOf(raw) {
  const first = digitsOf(raw)[0];
  if (first === "4") return "VISA";
  if (first === "5") return "Mastercard";
  if (first === "3") return "AMEX";
  return "CARD";
}

function maskedNumber(raw) {
  const digits = digitsOf(raw);
  if (digits.length < 4) return raw;
  return "•••• •••• •••• " + digits.slice(-4);
}

/* ---------------- store ---------------- */

function loadCards() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    state.cards = Array.isArray(saved) ? saved : [];
  } catch {
    state.cards = [];
  }
}

function saveCards() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cards));
  } catch {
    /* storage full or blocked — cards stay in memory */
  }
}

/* ---------------- telegram helpers ---------------- */

function hapticImpact(style) {
  try { tg && tg.HapticFeedback.impactOccurred(style || "medium"); } catch {}
}

function hapticNotify(type) {
  try { tg && tg.HapticFeedback.notificationOccurred(type); } catch {}
}

function isInsideTelegram() {
  return !!(tg && tg.initData);
}

function initTelegram() {
  if (!tg) return;
  try {
    tg.ready();
    tg.expand();
    if (tg.setHeaderColor) tg.setHeaderColor("#FFFFFF");
    if (tg.setBackgroundColor) tg.setBackgroundColor("#FFFFFF");
    if (typeof tg.disableVerticalSwipes === "function") tg.disableVerticalSwipes();
  } catch {}
  if (tg.BackButton) {
    tg.BackButton.onClick(handleBack);
  }
}

/* ---------------- navigation ---------------- */

function showScreen(name) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("is-active"));
  $("#screen-" + name).classList.add("is-active");
  if (tg && tg.BackButton) {
    if (name === "home") tg.BackButton.hide();
    else tg.BackButton.show();
  }
  window.scrollTo(0, 0);
}

function handleBack() {
  const active = document.querySelector(".screen.is-active");
  if (!active) return;
  if (active.id === "screen-bio") {
    if (state.scanning) return;
    state.scanToken++;
    stopCamera();
    // A cancelled verification returns to the list, not the add form.
    if (state.bioMode === "verify" || state.bioMode === "edit") {
      closeEditCard();
    } else {
      showScreen("add");
    }
  } else if (active.id === "screen-add") {
    if (state.editingCard) closeEditCard();
    else showScreen("home");
  } else if (active.id === "screen-profile") {
    showScreen("home");
  }
}

/* ---------------- home ---------------- */

function cardElement(card) {
  const el = document.createElement("div");
  el.className = "card-preview is-active";

  const blob = document.createElement("div");
  blob.className = "card-blob";

  const inner = document.createElement("div");
  inner.className = "card-inner";

  const top = document.createElement("div");
  top.className = "card-top";
  const logo = document.createElement("img");
  logo.src = "assets/logo.png";
  logo.alt = "";
  logo.className = "logo logo-sm mono";
  const status = document.createElement("span");
  status.className = "card-status " + (card.isActive ? "is-active" : "is-pending");
  const dot = document.createElement("span");
  dot.className = "dot";
  status.append(dot, document.createTextNode(card.isActive ? t("statusActive") : t("statusPending")));

  const actions = document.createElement("div");
  actions.className = "card-actions";
  actions.append(status, editButton(card.id), deleteButton(card.id));
  top.append(logo, actions);

  const number = document.createElement("div");
  number.className = "card-number";
  number.textContent = maskedNumber(card.number);

  const bottom = document.createElement("div");
  bottom.className = "card-bottom";
  const expBlock = document.createElement("div");
  const expLabel = document.createElement("div");
  expLabel.className = "card-label";
  expLabel.textContent = t("cardExpiryLabel");
  const expValue = document.createElement("div");
  expValue.className = "card-expiry";
  expValue.textContent = card.expiry;
  expBlock.append(expLabel, expValue);
  const nfc = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  nfc.setAttribute("class", "icon card-nfc");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", "#i-nfc");
  nfc.appendChild(use);
  bottom.append(expBlock, nfc);

  inner.append(top, number, bottom);
  el.append(blob, inner);
  return el;
}

function editButton(cardId) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "card-delete card-edit";
  button.setAttribute("aria-label", t("editAria"));
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("class", "icon");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", "#i-pencil");
  icon.appendChild(use);
  button.appendChild(icon);
  button.addEventListener("click", () => startEditVerification(cardId));
  return button;
}

function deleteButton(cardId) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "card-delete";
  button.setAttribute("aria-label", t("deleteAria"));
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("class", "icon");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", "#i-trash");
  icon.appendChild(use);
  button.appendChild(icon);
  button.addEventListener("click", () => requestDelete(cardId));
  return button;
}

function requestDelete(cardId) {
  const card = state.cards.find((c) => c.id === cardId);
  if (!card) return;
  const message = t("deleteConfirm", maskedNumber(card.number));
  const apply = (confirmed) => {
    if (confirmed) deleteCard(cardId);
  };

  const telegramConfirm =
    tg &&
    isInsideTelegram() &&
    typeof tg.showConfirm === "function" &&
    typeof tg.isVersionAtLeast === "function" &&
    tg.isVersionAtLeast("6.2");

  if (telegramConfirm) {
    try {
      tg.showConfirm(message, apply);
      return;
    } catch {
      /* fall through to the browser dialog */
    }
  }
  if (window.confirm(message)) deleteCard(cardId);
}

function deleteCard(cardId) {
  state.cards = state.cards.filter((c) => c.id !== cardId);
  saveCards();
  renderHome();
  hapticImpact("medium");
}

function renderHome() {
  const hasCards = state.cards.length > 0;
  $("#home-empty").classList.toggle("hidden", hasCards);
  $("#home-cards").classList.toggle("hidden", !hasCards);

  const list = $("#cards-list");
  list.innerHTML = "";
  state.cards.forEach((card) => list.appendChild(cardElement(card)));
  renderHeaderAvatar();
}

/* ---------------- add card ---------------- */

const inpNumber = $("#inp-number");
const inpExpiry = $("#inp-expiry");
const inpCvv = $("#inp-cvv");

function updatePreview() {
  $("#preview-number").textContent = inpNumber.value || "•••• •••• •••• ••••";
  $("#preview-expiry").textContent = inpExpiry.value || t("expiryPlaceholder");
  $("#preview-brand").textContent = inpNumber.value ? brandOf(inpNumber.value) : "CARD";
}

function updateValidity() {
  const valid =
    isValidNumber(inpNumber.value) &&
    isValidExpiry(inpExpiry.value) &&
    isValidCVV(inpCvv.value);
  $("#btn-continue").disabled = !valid;
}

function resetForm() {
  inpNumber.value = "";
  inpExpiry.value = "";
  inpCvv.value = "";
  updatePreview();
  updateValidity();
}

function openAddCard() {
  resetForm();
  hapticImpact("light");
  showScreen("add");
}

inpNumber.addEventListener("input", () => {
  inpNumber.value = formatNumber(inpNumber.value);
  updatePreview();
  updateValidity();
});

inpExpiry.addEventListener("input", () => {
  inpExpiry.value = formatExpiry(inpExpiry.value);
  updatePreview();
  updateValidity();
});

inpCvv.addEventListener("input", () => {
  inpCvv.value = sanitizeCVV(inpCvv.value);
  updateValidity();
});

$("#btn-continue").addEventListener("click", () => {
  if ($("#btn-continue").disabled) return;
  hapticImpact("light");

  // Editing an existing card: unchanged values save without biometrics;
  // changed values require another face pass that also refreshes the photo.
  if (state.editingCard) {
    if (!cardValuesChanged()) {
      closeEditCard();
      hapticNotify("success");
      showProfileHint(t("editNoChanges"));
      return;
    }
    showHint(t("editChangedNeedBio"));
    startBiometricFlow("edit");
    return;
  }

  state.pending = { number: inpNumber.value, expiry: inpExpiry.value, cvv: inpCvv.value };
  startBiometricFlow("add");
});

/* ---------------- biometric flow ---------------- */

function startBiometricFlow(mode) {
  state.bioMode = mode || "add";
  state.scanning = false;
  state.scanToken++;
  showError(null);
  showHint(null);
  applyFaceCopy();
  showScreen("bio");
  startCamera().then((ok) => {
    if (!ok) showHint(t("cameraHint"));
  });
}

/* ---------------- camera (face framing, SIMA Imza style) ---------------- */

let cameraStream = null;
let faceTimer = null;
let faceState = "searching";
let faceReason = "face_missing";

const FACE_SAMPLE_W = 48;
const FACE_SAMPLE_H = 64;
let faceCanvas = null;
let faceCtx = null;
/* JPEG data URL captured when the face gate becomes ready; used as the avatar. */
let capturedPhoto = null;
/* Normalized face geometry (landmarks relative to interocular distance) captured
   with the photo; used to match a later frame against the profile photo. */
let capturedSignature = null;

/* Builds a compact, scale/translation-invariant face signature from MediaPipe
   landmarks: distances between stable anchor points, normalized by the
   interocular distance. Two frames of the same person score close. */
function faceSignatureFrom(result) {
  const lm = result && result.faceLandmarks && result.faceLandmarks[0];
  if (!lm || lm.length < 478) return null;
  const left = lm[468], right = lm[473];
  if (!left || !right) return null;
  const iod = Math.hypot(left.x - right.x, left.y - right.y);
  if (!isFinite(iod) || iod <= 0) return null;

  // Anchor pairs (landmark ids) spanning eyes, nose, mouth and jaw.
  const pairs = [
    [33, 263], [1, 152], [61, 291], [0, 17], [1, 168], [168, 152],
    [105, 334], [234, 454], [70, 300], [13, 14], [61, 199], [291, 199],
  ];
  const sig = pairs.map(([a, b]) => {
    const p = lm[a], q = lm[b];
    if (!p || !q) return 0;
    return Math.hypot(p.x - q.x, p.y - q.y) / iod;
  });
  return sig;
}

/* Mean relative difference between two signatures; 0 is identical. */
function signatureDistance(a, b) {
  if (!a || !b || a.length !== b.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const denom = Math.max(Math.abs(a[i]), Math.abs(b[i]), 0.001);
    sum += Math.abs(a[i] - b[i]) / denom;
  }
  return sum / a.length;
}

/* The demo threshold: same person, same pose scores well under this. */
const FACE_MATCH_THRESHOLD = 0.18;

function facesMatch(currentSig, profileSig) {
  if (!currentSig || !profileSig) return null; // unknown — skip the check
  return signatureDistance(currentSig, profileSig) <= FACE_MATCH_THRESHOLD;
}

/* Grabs a frame from the live video, cropped to the face area, as a JPEG data URL. */
function captureProfilePhoto() {
  const video = $("#camera");
  if (!video || video.readyState < 2 || !video.videoWidth) return null;
  try {
    const size = Math.min(video.videoWidth, video.videoHeight);
    const sx = (video.videoWidth - size) / 2;
    const sy = (video.videoHeight - size) * 0.18;
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 320;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, sx, sy, size, size, 0, 0, 320, 320);
    return canvas.toDataURL("image/jpeg", 0.8);
  } catch {
    return null;
  }
}

function stopCamera() {
  stopFaceTracking();
  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }
  const video = $("#camera");
  if (video) video.srcObject = null;
  $("#camera-stage").classList.add("hidden");
  $("#scanner-fallback").classList.remove("hidden");
  $("#scan-line").classList.add("hidden");
  $("#face-status").classList.add("hidden");
}

async function startCamera() {
  stopCamera();
  const video = $("#camera");
  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
    return false;
  }
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 960 } },
      audio: false,
    });
    video.srcObject = cameraStream;
    await video.play().catch(() => {});
    $("#camera-stage").classList.remove("hidden");
    $("#scanner-fallback").classList.add("hidden");
    $("#face-status").classList.remove("hidden");
    startFaceTracking();
    return true;
  } catch {
    stopCamera();
    return false;
  }
}

/* ---------------- MediaPipe Face Landmarker (web analogue of ARKit) ----------------
   ARFaceTrackingConfiguration has no direct web API. MediaPipe Face Landmarker is
   the closest match: 478 landmarks, the same ARKit-52 blendshape vocabulary
   (eyeBlinkLeft/Right, jawOpen, ...) and a 4x4 facial transformation matrix, so
   the iOS readiness rules port one-to-one. */

const MP_VERSION = "0.10.22-rc.20250304";
const MP_WASM_BASE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@" + MP_VERSION + "/wasm";
const MP_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

let faceLandmarker = null;
let landmarkerPromise = null;
let landmarkerFailed = false;
let lastVideoTime = -1;
let lastDetectAt = 0;
let detectErrors = 0;

async function loadFaceLandmarker() {
  if (faceLandmarker) return faceLandmarker;
  if (landmarkerFailed) return null;
  if (landmarkerPromise) return landmarkerPromise;

  landmarkerPromise = (async () => {
    try {
      const visionModule = await import(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@" + MP_VERSION + "/vision_bundle.mjs"
      );
      const vision = await visionModule.FilesetResolver.forVisionTasks(MP_WASM_BASE);
      const options = {
        baseOptions: { modelAssetPath: MP_MODEL_URL, delegate: "GPU" },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
      };
      try {
        faceLandmarker = await visionModule.FaceLandmarker.createFromOptions(vision, options);
      } catch {
        // Older GPUs / WebViews: retry on CPU before giving up.
        faceLandmarker = await visionModule.FaceLandmarker.createFromOptions(vision, {
          ...options,
          baseOptions: { modelAssetPath: MP_MODEL_URL, delegate: "CPU" },
        });
      }
      detectErrors = 0;
      return faceLandmarker;
    } catch {
      landmarkerFailed = true;
      return null;
    }
  })();

  return landmarkerPromise;
}

/* A failed frame leaves the MediaPipe graph in an error state, so every later
   frame fails too. Drop the instance and rebuild it on the next tick. */
function resetFaceLandmarker() {
  if (faceLandmarker && typeof faceLandmarker.close === "function") {
    try { faceLandmarker.close(); } catch {}
  }
  faceLandmarker = null;
  landmarkerPromise = null;
  lastVideoTime = -1;
}

/* Fallback used only when the model cannot load (offline, old WebView):
   skin-tone coverage inside the oval. Same statuses, coarser signal. */
function skinRatioInOval() {
  const video = $("#camera");
  if (!video || video.readyState < 2 || !video.videoWidth) return 0;
  if (!faceCanvas) {
    faceCanvas = document.createElement("canvas");
    faceCanvas.width = FACE_SAMPLE_W;
    faceCanvas.height = FACE_SAMPLE_H;
    faceCtx = faceCanvas.getContext("2d", { willReadFrequently: true });
  }
  try {
    faceCtx.drawImage(video, 0, 0, FACE_SAMPLE_W, FACE_SAMPLE_H);
    const data = faceCtx.getImageData(0, 0, FACE_SAMPLE_W, FACE_SAMPLE_H).data;
    let skin = 0;
    let total = 0;
    for (let y = 0; y < FACE_SAMPLE_H; y++) {
      for (let x = 0; x < FACE_SAMPLE_W; x++) {
        const dx = (x + 0.5) / FACE_SAMPLE_W - 0.5;
        const dy = (y + 0.5) / FACE_SAMPLE_H - 0.5;
        if ((dx * dx) / 0.09 + (dy * dy) / 0.16 > 1) continue;
        const i = (y * FACE_SAMPLE_W + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        total++;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        if (r > 70 && g > 30 && b > 15 && r > g && r > b && max - min > 12 && r - g > 8) skin++;
      }
    }
    return total ? skin / total : 0;
  } catch {
    return 0;
  }
}

/* ---------------- Svort capture policy ----------------
   The vendor SDK cannot be embedded in the mini app (its web shell needs the
   native SvortNativeCamera bridge and a server bootstrapToken), so its passive
   capture policy from profile.json is ported in svort-policy.js and drives the
   same qualified-frame gate the PAX A35 terminal uses. */

const svortPolicy = window.SvortCapturePolicy;
const captureGate = svortPolicy ? new svortPolicy.CaptureGate() : null;
let lastFramePoints = null;

const REASON_COPY = {
  distance_near: "faceTooClose",
  distance_far: "faceTooFar",
  pose_yaw: "faceTurn",
  pose_roll: "faceTilt",
  pose_pitch: "faceTilt",
  eyes: "faceEyesClosed",
  gaze: "faceGaze",
  gaze_down: "faceGaze",
  moving: "faceMoving",
  hold: "faceHold",
  face_missing: "faceSearching",
};

function reasonText(reason) {
  if (reason === "ok") return t("faceReady");
  const key = REASON_COPY[reason] || "faceDetected";
  return t(key);
}

function setFaceState(next, reason) {
  const changed = next !== faceState || reason !== faceReason;
  faceState = next;
  faceReason = reason || faceReason;
  const status = $("#face-status");
  const text = $("#face-status-text");
  if (!status || !text) return;
  const ready = next === "ready";
  status.classList.toggle("is-ready", ready);
  if (changed) {
    text.textContent = ready ? t("faceReady") : reasonText(faceReason);
  }
  updateScanAvailability();
}

function updateScanAvailability() {
  if (state.scanning) return;
  const gated = cameraStream && faceState !== "ready";
  $("#btn-scan").disabled = !!gated;
  $("#btn-scan").style.opacity = gated ? "0.55" : "1";
}

function renderCaptureProgress(snapshot) {
  const bar = $("#capture-progress");
  if (!bar) return;
  bar.classList.remove("hidden");
  const segments = bar.querySelectorAll(".capture-segment");
  segments.forEach((seg, i) => {
    seg.classList.toggle("is-filled", i < snapshot.progress);
    seg.classList.toggle("is-ready", snapshot.ready);
  });
  const label = $("#capture-progress-label");
  if (label) label.textContent = t("faceProgress", snapshot.progress, snapshot.required);
}

function applyCaptureSnapshot(snapshot) {
  renderCaptureProgress(snapshot);
  if (snapshot.ready) {
    // Freeze the frame that passed the gate; it becomes the profile avatar.
    if (!capturedPhoto) capturedPhoto = captureProfilePhoto();
    setFaceState("ready", "ok");
  } else if (snapshot.count === 0) {
    setFaceState(snapshot.reason === "face_missing" ? "searching" : "detected", snapshot.reason);
  } else {
    setFaceState("detected", snapshot.reason);
  }
}

async function trackFaceFrame() {
  const video = $("#camera");
  if (state.scanning || !cameraStream || !video) return;
  // MediaPipe throws on a 0x0 frame and leaves the graph broken, so wait for
  // real video data before touching the model.
  if (video.readyState < 2 || !video.videoWidth) return;
  const now = performance.now();
  if (now - lastDetectAt < 100) return;

  const landmarker = await loadFaceLandmarker();
  if (!cameraStream || state.scanning) return;

  if (landmarker) {
    if (video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime;
    lastDetectAt = now;
    try {
      const result = landmarker.detectForVideo(video, now);
      detectErrors = 0;
      const verdict = svortPolicy.evaluateFrame(
        result,
        { width: video.videoWidth, height: video.videoHeight },
        lastFramePoints
      );
      lastFramePoints = verdict.metrics.points;
      if (verdict.qualified) capturedSignature = faceSignatureFrom(result);
      applyCaptureSnapshot(captureGate.update(verdict, Date.now()));
    } catch {
      detectErrors++;
      // The graph stays in an error state after a failed frame; rebuild it.
      if (detectErrors >= 2) resetFaceLandmarker();
      lastFramePoints = null;
      applyCaptureSnapshot(captureGate.update({ face: false, reason: "face_missing" }, Date.now()));
    }
    return;
  }

  // Model unavailable — coarse fallback so the demo still gates on a face.
  lastDetectAt = now;
  const ratio = skinRatioInOval();
  const synthetic = ratio > 0.16
    ? { face: true, size: true, pose: true, eyes: true, gaze: true, motion: true,
        qualified: true, reason: "ok", metrics: {} }
    : { face: false, qualified: false, reason: "face_missing", metrics: {} };
  applyCaptureSnapshot(captureGate.update(synthetic, Date.now()));
}

function startFaceTracking() {
  stopFaceTracking();
  lastFramePoints = null;
  capturedPhoto = null;
  capturedSignature = null;
  lastVideoTime = -1;
  lastDetectAt = 0;
  if (captureGate) captureGate.reset();
  setFaceState("searching", "face_missing");
  renderCaptureProgress({ progress: 0, required: 6, ready: false });
  updateScanAvailability();
  loadFaceLandmarker();
  faceTimer = setInterval(trackFaceFrame, 100);
}

function stopFaceTracking() {
  if (faceTimer) {
    clearInterval(faceTimer);
    faceTimer = null;
  }
  lastFramePoints = null;
  lastVideoTime = -1;
  if (captureGate) captureGate.reset();
  faceState = "searching";
  faceReason = "face_missing";
  $("#face-status").classList.remove("is-ready");
  const bar = $("#capture-progress");
  if (bar) bar.classList.add("hidden");
}

function applyFaceCopy() {
  const verifying = state.bioMode === "verify";
  $("#bio-title").textContent = verifying ? t("editVerifyTitle") : t("bioTitle");
  $("#bio-prompt").textContent = verifying ? t("editVerifyPrompt") : t("bioPrompt");
  $("#bio-icon").querySelector("use").setAttribute("href", "#i-faceid");
  if (!state.scanning) $("#scan-label").textContent = verifying ? t("editVerifyCta") : t("scanCta");
  const text = $("#face-status-text");
  if (text) {
    text.textContent = faceState === "ready" ? t("faceReady") : reasonText(faceReason);
  }
  const label = $("#capture-progress-label");
  if (label && captureGate) label.textContent = t("faceProgress", captureGate.frames.length, 6);
}

function setScanning(on) {
  state.scanning = on;
  $("#scan-spinner").classList.toggle("hidden", !on);
  $("#scan-label").textContent = on ? t("scanning") : t("scanCta");
  $("#scan-line").classList.toggle("hidden", !on);
  $("#btn-scan").disabled = on;
  $("#btn-bio-back").disabled = on;
  if (!on) updateScanAvailability();
}

function showError(message) {
  const el = $("#bio-error");
  if (!message) {
    el.textContent = "";
    el.classList.add("hidden");
  } else {
    el.textContent = message;
    el.classList.remove("hidden");
  }
}

function showHint(message) {
  const el = $("#bio-hint");
  if (!message) {
    el.textContent = "";
    el.classList.add("hidden");
  } else {
    el.textContent = message;
    el.classList.remove("hidden");
  }
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* Real Face ID/Touch ID through Telegram's BiometricManager; a simulation
   stands in when the app runs outside Telegram or on an older client. */

function telegramBiometric() {
  const fail = (code, message) => Object.assign(new Error(message), { code });
  return new Promise((resolve, reject) => {
    const bm = tg.BiometricManager;
    const reason = t("reason");
    let settled = false;
    let watchdog = null;

    const ok = () => {
      if (settled) return;
      settled = true;
      clearTimeout(watchdog);
      resolve();
    };
    const err = (code, message) => {
      if (settled) return;
      settled = true;
      clearTimeout(watchdog);
      reject(fail(code, message));
    };

    // Some clients define BiometricManager but never answer init().
    watchdog = setTimeout(() => err("unavailable", t("errTimeout")), 5000);

    bm.init(() => {
      clearTimeout(watchdog);
      if (settled) return;
      if (!bm.isBiometricAvailable) {
        err("unavailable", t("errUnavailable"));
        return;
      }
      const authenticate = () => {
        bm.authenticate({ reason }, (success) => {
          if (success) ok();
          else err("failed", t("errFailed"));
        });
      };
      if (bm.isAccessGranted) {
        authenticate();
      } else {
        bm.requestAccess({ reason }, (granted) => {
          if (granted) authenticate();
          else err("denied", t("errDenied"));
        });
      }
    });
  });
}

function canUseTelegramBiometrics() {
  return !!(
    tg &&
    isInsideTelegram() &&
    tg.BiometricManager &&
    typeof tg.isVersionAtLeast === "function" &&
    tg.isVersionAtLeast("7.2")
  );
}

async function runFaceAuth() {
  const token = state.scanToken;

  if (canUseTelegramBiometrics()) {
    showHint(null);
    try {
      await telegramBiometric();
    } catch (err) {
      if (token !== state.scanToken) return;
      if (err && err.code === "unavailable") {
        // Desktop/web Telegram has no Face ID — keep the demo flowing.
        showHint(t("noBiometricHint"));
        await delay(1500);
        if (token !== state.scanToken) return;
      } else {
        showError(err && err.message ? err.message : t("errFailed"));
        hapticNotify("error");
        return;
      }
    }
  } else {
    showHint(isInsideTelegram() ? t("oldTelegramHint") : t("browserHint"));
    await delay(1500);
  }

  if (token !== state.scanToken) return;
  hapticNotify("success");
  await delay(600);
  if (token !== state.scanToken) return;
  finishFlow();
}

/* ---------------- card edit with face verification ----------------
   Editing a card is gated on the face matching the photo stored in the profile.
   The card screen opens pre-filled; if the user changes any value, the save
   requires another biometric pass and the new frame replaces the profile photo. */

function startEditVerification(cardId) {
  const card = state.cards.find((c) => c.id === cardId);
  if (!card) return;
  state.editCardId = cardId;
  hapticImpact("light");
  startBiometricFlow("verify");
}

/* Returns true when the captured face matches the profile photo, false on a
   mismatch, and null when there is nothing to compare (no photo/signature). */
function verifyAgainstProfile() {
  const profile = loadProfile();
  const profileSig = profile && profile.faceSignature;
  if (!profileSig || !capturedSignature) return null;
  return facesMatch(capturedSignature, profileSig);
}

function openEditCard(cardId) {
  const card = state.cards.find((c) => c.id === cardId);
  if (!card) return;
  state.editingCard = { id: card.id, number: card.number, expiry: card.expiry, cvv: card.cvv || "" };
  inpNumber.value = card.number;
  inpExpiry.value = card.expiry;
  inpCvv.value = card.cvv || "";
  $("#page-title").textContent = t("editTitle");
  $("#page-sub").textContent = t("editSub");
  $("#btn-continue-label").textContent = t("editSave");
  updatePreview();
  updateValidity();
  showScreen("add");
}

function closeEditCard() {
  state.editingCard = null;
  state.editCardId = null;
  $("#page-title").textContent = t("pageTitle");
  $("#page-sub").textContent = t("pageSub");
  $("#btn-continue-label").textContent = t("continue");
  showScreen("home");
  renderHome();
}

function cardValuesChanged() {
  const editing = state.editingCard;
  if (!editing) return false;
  return (
    inpNumber.value !== editing.number ||
    inpExpiry.value !== editing.expiry ||
    inpCvv.value !== (editing.cvv || "")
  );
}

function saveEditedCard() {
  const editing = state.editingCard;
  if (!editing) return;
  const card = state.cards.find((c) => c.id === editing.id);
  if (!card) return;
  card.number = inpNumber.value;
  card.expiry = inpExpiry.value;
  card.cvv = inpCvv.value;
  card.updatedAt = new Date().toISOString();
  saveCards();
  // A new frame was captured during the verification; it becomes the profile photo.
  const profile = loadProfile();
  if (profile && capturedPhoto) {
    profile.photo = capturedPhoto;
    if (capturedSignature) profile.faceSignature = capturedSignature;
    profile.savedAt = new Date().toISOString();
    saveProfileLocal(profile);
  }
  closeEditCard();
  hapticNotify("success");
  showProfileHint(t("editSaved"));
}

function finishFlow() {
  stopCamera();
  const mode = state.bioMode;

  if (mode === "verify") {
    const match = verifyAgainstProfile();
    if (match === false) {
      showError(t("editMismatch"));
      hapticNotify("error");
      return; // stay on the bio screen so the user can retry
    }
    if (match === null) showHint(t("editNoPhoto"));
    const cardId = state.editCardId;
    setTimeout(() => openEditCard(cardId), match === null ? 900 : 0);
    return;
  }

  if (mode === "edit") {
    saveEditedCard();
    return;
  }

  const pending = state.pending;
  if (!pending) {
    showScreen("home");
    return;
  }
  state.cards.push({
    id: "c_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    number: pending.number,
    expiry: pending.expiry,
    cvv: pending.cvv,
    isActive: true,
    createdAt: new Date().toISOString(),
  });
  saveCards();
  state.pending = null;
  resetForm();
  renderHome();
  // After biometrics the user lands on the profile screen, not the home list.
  openProfile();
}

/* ---------------- profile (after biometrics) ----------------
   The backend (backend/SimaPay.Api) stores firstName/lastName/email/phone.
   When it is unreachable the profile is kept on the device so the demo flows. */

const COUNTRIES = [
  { code: "AZ", dial: "+994", flag: "🇦🇿", name: "Azərbaycan", digits: 9 },
  { code: "TR", dial: "+90", flag: "🇹🇷", name: "Türkiyə", digits: 10 },
  { code: "RU", dial: "+7", flag: "🇷🇺", name: "Rusiya", digits: 10 },
  { code: "GE", dial: "+995", flag: "🇬🇪", name: "Gürcüstan", digits: 9 },
  { code: "KZ", dial: "+7", flag: "🇰🇿", name: "Qazaxıstan", digits: 10 },
  { code: "US", dial: "+1", flag: "🇺🇸", name: "ABŞ", digits: 10 },
  { code: "GB", dial: "+44", flag: "🇬🇧", name: "Böyük Britaniya", digits: 10 },
  { code: "DE", dial: "+49", flag: "🇩🇪", name: "Almaniya", digits: 11 },
];

let selectedCountry = COUNTRIES[0];

function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
    return saved && typeof saved === "object" ? saved : null;
  } catch {
    return null;
  }
}

function saveProfileLocal(profile) {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch {}
}

function profileInitials(first, last) {
  const a = (first || "").trim().charAt(0);
  const b = (last || "").trim().charAt(0);
  const initials = (a + b).toUpperCase();
  return initials || "?";
}

function renderProfileAvatar(first, last) {
  const img = $("#profile-avatar-img");
  const initials = $("#profile-avatar-initials");
  const photo = capturedPhoto || (loadProfile() && loadProfile().photo) || null;
  if (photo) {
    img.src = photo;
    img.classList.remove("hidden");
    initials.classList.add("hidden");
  } else {
    img.classList.add("hidden");
    initials.textContent = profileInitials(first, last);
    initials.classList.remove("hidden");
  }
  renderHeaderAvatar();
}

/* The header avatar shows the saved profile photo (or initials) and opens the profile. */
function renderHeaderAvatar() {
  const btn = $("#btn-avatar");
  if (!btn) return;
  const profile = loadProfile();
  const photo = profile && profile.photo;
  btn.innerHTML = "";
  if (photo) {
    const img = document.createElement("img");
    img.src = photo;
    img.alt = "";
    btn.appendChild(img);
  } else if (profile && (profile.firstName || profile.lastName)) {
    const span = document.createElement("span");
    span.textContent = profileInitials(profile.firstName, profile.lastName);
    btn.appendChild(span);
  } else {
    btn.innerHTML = '<svg class="icon"><use href="#i-person"/></svg>';
  }
}

function renderPhoneMenu() {
  const menu = $("#phone-menu");
  menu.innerHTML = "";
  COUNTRIES.forEach((c) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "phone-menu-item" + (c.code === selectedCountry.code ? " is-selected" : "");
    item.setAttribute("role", "option");
    item.innerHTML =
      `<span class="phone-flag">${c.flag}</span>` +
      `<span class="phone-dial">${c.dial}</span>` +
      `<span class="phone-country">${c.name}</span>`;
    item.addEventListener("click", () => {
      selectedCountry = c;
      $("#phone-flag").textContent = c.flag;
      $("#phone-dial").textContent = c.dial;
      closePhoneMenu();
      updateProfileValidity();
      hapticImpact("light");
    });
    menu.appendChild(item);
  });
}

function openPhoneMenu() {
  renderPhoneMenu();
  $("#phone-menu").classList.remove("hidden");
  $("#phone-code-btn").setAttribute("aria-expanded", "true");
}

function closePhoneMenu() {
  $("#phone-menu").classList.add("hidden");
  $("#phone-code-btn").setAttribute("aria-expanded", "false");
}

function togglePhoneMenu() {
  const expanded = $("#phone-code-btn").getAttribute("aria-expanded") === "true";
  if (expanded) closePhoneMenu();
  else openPhoneMenu();
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/;

function profileFieldValues() {
  return {
    firstName: $("#inp-first").value.trim(),
    lastName: $("#inp-last").value.trim(),
    email: $("#inp-email").value.trim(),
    phoneDigits: digitsOf($("#inp-phone").value),
  };
}

function profileErrors() {
  const v = profileFieldValues();
  const errors = {};
  if (!v.firstName || !v.lastName) errors.name = t("profileErrName");
  if (!EMAIL_RE.test(v.email)) errors.email = t("profileErrEmail");
  if (v.phoneDigits.length !== selectedCountry.digits) errors.phone = t("profileErrPhone");
  return errors;
}

function updateProfileValidity() {
  const errors = profileErrors();
  $("#btn-profile-save").disabled = Object.keys(errors).length > 0;
}

function showProfileError(message) {
  const el = $("#profile-error");
  if (!message) {
    el.textContent = "";
    el.classList.add("hidden");
  } else {
    el.textContent = message;
    el.classList.remove("hidden");
  }
}

function showProfileHint(message) {
  const el = $("#profile-hint");
  if (!message) {
    el.textContent = "";
    el.classList.add("hidden");
  } else {
    el.textContent = message;
    el.classList.remove("hidden");
  }
}

function applyProfileCopy() {
  const text = $("#profile-avatar-initials");
  if (text && text.classList.contains("hidden") === false) {
    const v = profileFieldValues();
    text.textContent = profileInitials(v.firstName, v.lastName);
  }
}

function openProfile() {
  const saved = loadProfile();
  selectedCountry = COUNTRIES[0];
  if (saved && saved.phone) {
    const match = COUNTRIES.find((c) => saved.phone.startsWith(c.dial));
    if (match) selectedCountry = match;
  }
  $("#phone-flag").textContent = selectedCountry.flag;
  $("#phone-dial").textContent = selectedCountry.dial;
  closePhoneMenu();
  showProfileError(null);
  showProfileHint(null);
  $("#profile-spinner").classList.add("hidden");

  if (saved) {
    $("#inp-first").value = saved.firstName || "";
    $("#inp-last").value = saved.lastName || "";
    $("#inp-email").value = saved.email || "";
    const national = (saved.phone || "").slice(selectedCountry.dial.length);
    $("#inp-phone").value = national;
  } else {
    $("#inp-first").value = "";
    $("#inp-last").value = "";
    $("#inp-email").value = "";
    $("#inp-phone").value = "";
  }

  renderProfileAvatar($("#inp-first").value, $("#inp-last").value);
  updateProfileValidity();
  showScreen("profile");
}

async function submitProfile() {
  const errors = profileErrors();
  if (Object.keys(errors).length > 0) {
    showProfileError(Object.values(errors)[0]);
    return;
  }

  const v = profileFieldValues();
  const phone = selectedCountry.dial + v.phoneDigits;
  const existing = loadProfile();
  const profile = {
    firstName: v.firstName,
    lastName: v.lastName,
    email: v.email,
    phone,
    photo: capturedPhoto || (existing && existing.photo) || null,
    faceSignature: capturedSignature || (existing && existing.faceSignature) || null,
    savedAt: new Date().toISOString(),
  };

  $("#btn-profile-save").disabled = true;
  $("#profile-spinner").classList.remove("hidden");
  showProfileError(null);
  showProfileHint(null);

  try {
    const res = await fetch(API_BASE + "/api/profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: v.firstName,
        lastName: v.lastName,
        email: v.email,
        phone,
      }),
    });
    if (res.status === 201) {
      const created = await res.json();
      profile.id = created.id;
      saveProfileLocal(profile);
      showProfileHint(t("profileSaved"));
      hapticNotify("success");
    } else if (res.status === 409) {
      // Already registered — keep the local copy, treat as success.
      saveProfileLocal(profile);
      showProfileHint(t("profileSaved"));
      hapticNotify("success");
    } else {
      const body = await res.json().catch(() => ({}));
      const firstError = body && body.errors ? Object.values(body.errors)[0] : null;
      throw new Error(firstError || t("profileSaveFailed"));
    }
  } catch (err) {
    // Backend unreachable or rejected — keep the profile on the device.
    saveProfileLocal(profile);
    showProfileHint(t("profileSavedLocal"));
    hapticNotify("warning");
  } finally {
    $("#profile-spinner").classList.add("hidden");
    updateProfileValidity();
    renderProfileAvatar(v.firstName, v.lastName);
  }

  setTimeout(() => {
    showScreen("home");
    renderHome();
  }, 900);
}

function skipProfile() {
  hapticImpact("light");
  showScreen("home");
  renderHome();
}

$("#btn-profile-back").addEventListener("click", skipProfile);
$("#btn-profile-skip").addEventListener("click", skipProfile);
$("#btn-profile-save").addEventListener("click", submitProfile);
$("#btn-avatar").addEventListener("click", () => {
  hapticImpact("light");
  openProfile();
});
$("#phone-code-btn").addEventListener("click", togglePhoneMenu);
document.addEventListener("click", (e) => {
  if (!e.target.closest("#phone-code-btn") && !e.target.closest("#phone-menu")) closePhoneMenu();
});

["#inp-first", "#inp-last", "#inp-email", "#inp-phone"].forEach((sel) => {
  $(sel).addEventListener("input", () => {
    if (sel === "#inp-phone") {
      const v = $("#inp-phone");
      v.value = digitsOf(v.value).slice(0, selectedCountry.digits);
    }
    showProfileError(null);
    updateProfileValidity();
    renderProfileAvatar($("#inp-first").value, $("#inp-last").value);
  });
});

$("#btn-scan").addEventListener("click", async () => {
  if (state.scanning) return;
  const token = state.scanToken;
  showError(null);
  setScanning(true);
  try {
    await runFaceAuth();
  } finally {
    if (token === state.scanToken) setScanning(false);
  }
});

/* ---------------- wiring ---------------- */

$("#btn-add").addEventListener("click", openAddCard);
$("#btn-add-2").addEventListener("click", openAddCard);
$("#btn-add-back").addEventListener("click", () => showScreen("home"));
$("#btn-bio-back").addEventListener("click", () => {
  if (state.scanning) return;
  state.scanToken++;
  stopCamera();
  showScreen("add");
});

document.querySelectorAll(".lang-btn").forEach((btn) => {
  btn.addEventListener("click", () => setLanguage(btn.getAttribute("data-lang")));
});

/* ---------------- splash ---------------- */

let splashDismissed = false;

function dismissSplash() {
  if (splashDismissed) return;
  splashDismissed = true;
  const splash = $("#splash");
  document.body.classList.remove("splash-active");
  document.documentElement.classList.remove("splash-active");
  splash.classList.add("is-leaving");
  hapticImpact("light");
  const finish = () => splash.classList.add("is-gone");
  splash.addEventListener("animationend", finish, { once: true });
  setTimeout(finish, 600);
  if (tg && tg.BackButton) tg.BackButton.hide();
}

$("#btn-start").addEventListener("click", dismissSplash);

/* ---------------- boot ---------------- */

document.body.classList.add("splash-active");
document.documentElement.classList.add("splash-active");
initTelegram();
lang = loadLang();
loadCards();
applyStaticText();
renderHome();
updatePreview();
updateValidity();
applyFaceCopy();
if (tg && tg.BackButton) tg.BackButton.hide();

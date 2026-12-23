/**
 * MANHWA CLUB
 * Telegram Mini App Integration
 * Version: 1.0.0
 */

const tg = window.Telegram?.WebApp;

// =====================================
// INITIALIZE TELEGRAM
// =====================================

export function initTelegram() {
  if (!tg) {
    console.warn("Telegram WebApp environment not detected.");

    return false;
  }

  tg.ready();
  tg.expand();

  tg.setHeaderColor("#090b12");
  tg.setBackgroundColor("#090b12");

  if (tg.enableClosingConfirmation) {
    tg.enableClosingConfirmation();
  }

  console.log("MANHWA CLUB Telegram Initialized");

  return true;
}

// =====================================
// GET TELEGRAM USER
// =====================================

export function getTelegramUser() {
  if (!tg || !tg.initDataUnsafe?.user) {
    return null;
  }

  return tg.initDataUnsafe.user;
}

// =====================================
// GET USER INFORMATION
// =====================================

export function getTelegramUserInfo() {
  const user = getTelegramUser();

  if (!user) {
    return {
      available: false,
      id: null,
      firstName: "Guest",
      username: null,
      languageCode: null,
      photoUrl: null
    };
  }

  return {
    available: true,
    id: user.id,
    firstName: user.first_name || "User",
    lastName: user.last_name || "",
    username: user.username || null,
    languageCode: user.language_code || "en",
    photoUrl: user.photo_url || null
  };
}

// =====================================
// MAIN BUTTON
// =====================================

export function showMainButton(text, callback) {
  if (!tg) return;

  tg.MainButton.setText(text);
  tg.MainButton.show();
  tg.MainButton.onClick(callback);
}

export function hideMainButton() {
  if (!tg) return;

  tg.MainButton.hide();
}

// =====================================
// BACK BUTTON
// =====================================

export function showBackButton(callback) {
  if (!tg) return;

  tg.BackButton.show();
  tg.BackButton.onClick(callback);
}

export function hideBackButton() {
  if (!tg) return;

  tg.BackButton.hide();
}

// =====================================
// HAPTIC FEEDBACK
// =====================================

export function hapticFeedback(type = "light") {
  if (!tg?.HapticFeedback) return;

  if (type === "success") {
    tg.HapticFeedback.notificationOccurred("success");
  } else if (type === "error") {
    tg.HapticFeedback.notificationOccurred("error");
  } else if (type === "warning") {
    tg.HapticFeedback.notificationOccurred("warning");
  } else {
    tg.HapticFeedback.impactOccurred("light");
  }
}

// =====================================
// ALERT
// =====================================

export function telegramAlert(message) {
  if (tg) {
    tg.showAlert(message);
  } else {
    window.alert(message);
  }
}

// =====================================
// CONFIRMATION
// =====================================

export function telegramConfirm(message, callback) {
  if (tg) {
    tg.showConfirm(message, callback);
  } else {
    callback(window.confirm(message));
  }
}

// =====================================
// CLOSE MINI APP
// =====================================

export function closeTelegramApp() {
  if (tg) {
    tg.close();
  }
}

// =====================================
// START PARAMETER
// =====================================

export function getStartParam() {
  return tg?.initDataUnsafe?.start_param || null;
}

// =====================================
// SHARE LINK
// =====================================

export function shareTelegramLink(url, text = "Check out MANHWA CLUB!") {
  const shareUrl =
    "https://t.me/share/url?url=" +
    encodeURIComponent(url) +
    "&text=" +
    encodeURIComponent(text);

  window.open(shareUrl, "_blank");
}

// =====================================
// PLATFORM INFORMATION
// =====================================

export function getTelegramPlatform() {
  return tg?.platform || "browser";
}

// =====================================
// TELEGRAM STATUS
// =====================================

export function isTelegramApp() {
  return Boolean(tg);
}

// =====================================
// EXPORT TELEGRAM OBJECT
// =====================================

export { tg };

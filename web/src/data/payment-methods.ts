export const PAY_LINK =
  "https://pay.payqr.kg/qr/#00020101021132440012c2c.mbank.kg01020210129967022910101302125204999953034175909Firdavs%20M630405eb";

export const PAY_QR_IMAGE = "/pay-qr.png";

export const PAY_METHOD_ID = "payqr";

/** Оплата из других стран (вкладки «Другие страны» и «Россия»). false — на сайте только оплата для Кыргызстана */
export const FOREIGN_PAY_ENABLED = false;

/**
 * Перевод из других стран на карту Visa MBank.
 * number — 16 цифр без пробелов; пока пусто, на сайте показывается заглушка.
 */
export const FOREIGN_CARD = {
  bank: "MBANK",
  number: "4714700065222295",
  holder: "FIRDAVS M.",
};

/**
 * Россия — отдельный способ: перевод по номеру телефона в MBank.
 * phone — в формате +996XXXXXXXXX; пока пусто, показывается заглушка.
 */
export const RU_PHONE = {
  bank: "MBank",
  phone: "+996702291010",
  holder: "Firdavs M.",
};

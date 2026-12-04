import { tr } from "./i18n";

// Сервер отвечает покупателю по-русски. Здесь известные ответы сервера сопоставлены с ключами перевода,
// чтобы покупатель видел сообщение на выбранном языке сайта.
const MESSAGES: Record<string, string> = {
  "игра не найдена": "srv.gameNotFound",
  "товар не найден или больше недоступен": "srv.productGone",
  "товар не найден": "srv.productGone",
  "заполни данные игрока": "err.fillPlayer",
  "укажи telegram в формате @username": "err.telegram",
  "игровой id не прошёл проверку. проверь, правильно ли он введён": "srv.idInvalid",
  "промокод не найден или уже использован": "srv.promoInvalid",
  "заказ не найден": "srv.orderNotFound",
  "к этому заказу уже нельзя прикрепить чек": "srv.noReceiptNow",
  "прикрепи чек: скриншот (jpg/png) или pdf из банка": "err.receipt",
  "прикрепи чек оплаты (скриншот или pdf)": "err.receipt",
  "прикрепи скриншот (jpg/png) или pdf чека": "err.receipt",
  "этот заказ уже нельзя оплатить. оформи новый": "srv.cantPay",
  "время на оплату истекло. если ты уже перевёл деньги — напиши в поддержку": "srv.expired",
  "не удалось обновить заказ, попробуй ещё раз": "srv.updateFailed",
  "слишком много запросов. подожди минуту": "srv.tooMany",
  "неверные данные запроса": "srv.badRequest",
  "файл слишком большой (максимум 6 мб)": "srv.tooBig",
  "что-то пошло не так. попробуй ещё раз или напиши в поддержку": "srv.unknown",
  "покупка не найдена. проверь telegram и игровой id": "srv.rvNotFound",
  "ты уже оставил отзыв на все свои покупки": "srv.rvAllDone",
  "отзыв можно оставить после выполнения заказа": "srv.rvNotDone",
  "отзыв к этому заказу уже оставлен": "srv.rvExists",
  "укажи имя: от 2 до 32 символов": "srv.rvName",
  "поставь оценку от 1 до 5 звёзд": "srv.rvRating",
  "напиши отзыв: от 5 до 600 символов": "srv.rvText",
  "not found": "srv.unknown",
};

const norm = (s: string) => s.trim().replace(/[.!]+$/, "").toLowerCase();

/** Перевод сообщения сервера на язык сайта (неизвестное сообщение остаётся как есть) */
export function localizeServerMessage(message: string): string {
  const key = MESSAGES[norm(message)];
  return key ? tr(key) : message;
}

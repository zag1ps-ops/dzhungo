// Настройки Джунго.
// SHEET_URL — адрес скрипта Google Таблицы учителя (см. apps_script/ИНСТРУКЦИЯ.md).
// Пусто — ученики входят только на этом устройстве, в таблицу ничего не уходит.
// (Для проверки адрес можно временно задать на своём устройстве: localStorage «dzhungo_sheet_test».)
const SHEET_URL = localStorage.getItem("dzhungo_sheet_test") || "";

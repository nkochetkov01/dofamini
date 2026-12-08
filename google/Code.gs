/**
 * Dofa Mini — приём заказов с сайта в Google Таблицу.
 * Как поставить:
 *  1. Создайте Google Таблицу «Заказы Dofa Mini».
 *  2. Расширения → Apps Script → вставьте этот код целиком → Сохранить.
 *  3. Выполните функцию setup() один раз (кнопка «Выполнить»), разрешите доступ.
 *  4. Развернуть → Новое развертывание → Тип «Веб-приложение»:
 *       Выполнять как: Я;  Доступ: Все.
 *     Скопируйте ссылку вида https://script.google.com/macros/s/.../exec
 *     и пришлите её — её нужно вставить в сайт.
 */

const SHEET = 'Заказы';
const TOKEN = 'dofa-2026';           // такой же ключ будет на сайте (защита от случайного мусора)
const NOTIFY_EMAIL = '';             // e-mail для копии каждого заказа, можно оставить пустым
const HEAD = ['Дата', 'Код заказа', 'Статус', 'Имя на буквах', 'Букв', 'Фигурок',
              'Буквы (цвет, покрытие, декор)', 'Фигурки', 'Итого, ₸', 'Пожелания',
              'Подобрать за клиента', 'Куда отправил', 'Полный текст заказа', 'Данные (JSON)'];

function setup() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold').setBackground('#f8dbe6');
  sh.setFrozenRows(1);
  sh.setColumnWidths(1, HEAD.length, 140);
  sh.setColumnWidth(7, 380); sh.setColumnWidth(13, 380);
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['Не подтверждён', 'Новый', 'В работе', 'Готов', 'Выдан', 'Отменён'], true).build();
  sh.getRange(2, 3, sh.getMaxRows() - 1, 1).setDataValidation(rule);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.token !== TOKEN) return out({ ok: false, err: 'token' });
    if (!d.code || !/^[A-Z0-9-]{4,20}$/i.test(d.code)) return out({ ok: false, err: 'code' });
    if (String(e.postData.contents).length > 20000) return out({ ok: false, err: 'size' });

    lock.waitLock(20000);                       // заказы записываются по одному, без перезаписи строк
    const sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
    const last = sh.getLastRow();
    if (last > 1) {                             // защита от дублей: один код — одна строка
      const codes = sh.getRange(2, 2, last - 1, 1).getValues().flat().map(String);
      const i = codes.indexOf(String(d.code));
      if (i >= 0) {
        if (d.channel) sh.getRange(i + 2, 12).setValue(d.channel);   // уточняем, куда отправил
        return out({ ok: true, dup: true });
      }
    }
    const s = v => String(v == null ? '' : v).slice(0, 5000).replace(/^[=+\-@]/, "'$&"); // без формул
    sh.appendRow([
      new Date(), s(d.code), 'Не подтверждён', s(d.name), d.letters || 0, d.figures || 0,
      s((d.letterLines || []).join('\n')), s((d.figureLines || []).join('\n')), Number(d.total) || 0,
      s(d.note), d.help ? 'да' : '', s(d.channel), s(d.text), s(JSON.stringify(d.state || {}))
    ]);
    SpreadsheetApp.flush();
    if (NOTIFY_EMAIL) MailApp.sendEmail(NOTIFY_EMAIL, 'Новый заказ ' + d.code + ' — ' + d.name, d.text || '');
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, err: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function doGet() { return out({ ok: true, alive: true }); }   // проверка, что приём работает

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

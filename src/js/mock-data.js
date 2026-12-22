// mock-data.js — учебный «сервер»: какие данные он хранит и что отвечает на запросы.
//
// Предметная область: система учёта посещаемости студентов (вариант 10).
// Основная сущность — занятие (lesson). Вторая сущность — учебная группа (group).
//
// Файл состоит из двух частей:
//   1. Данные — массивы с записями (как таблицы в базе данных).
//   2. Таблица ROUTES — «на такой запрос сервер отвечает такими данными».

// ============================================================
// 1. ДАННЫЕ
// ============================================================

// Занятия. Статус показывает, отмечена ли посещаемость на занятии:
//   planned    — занятие ещё не состоялось
//   not_marked — занятие прошло, но преподаватель не отметил посещаемость
//   marked     — посещаемость отмечена
const lessons = [
  { id: 1, discipline: 'Информационные системы', group: 'ИСТ-23-1', date: '23.10.2026', status: 'marked' },
  { id: 2, discipline: 'Базы данных', group: 'ИСТ-23-2', date: '23.10.2026', status: 'not_marked' },
  { id: 3, discipline: 'Информационные системы', group: 'ИСТ-24-1', date: '24.10.2026', status: 'planned' },
  { id: 4, discipline: 'Базы данных', group: 'ИСТ-23-1', date: '21.10.2026', status: 'marked' },
  { id: 5, discipline: 'Web-программирование', group: 'ИСТ-23-2', date: '22.10.2026', status: 'marked' },
  { id: 6, discipline: 'Web-программирование', group: 'ИСТ-24-1', date: '24.10.2026', status: 'planned' },
  { id: 7, discipline: 'Информационные системы', group: 'ИСТ-23-2', date: '20.10.2026', status: 'not_marked' }
];

// Вторая сущность: учебные группы. Используется для проверки запроса GET /api/groups.
const groups = [
  { id: 1, name: 'ИСТ-23-1', course: 3, students: 24 },
  { id: 2, name: 'ИСТ-23-2', course: 3, students: 22 },
  { id: 3, name: 'ИСТ-24-1', course: 2, students: 26 }
];

// ============================================================
// 2. ТАБЛИЦА ЗАПРОСОВ
// Слева — запрос (метод и адрес), справа — функция, которая возвращает ответ.
// Параметр query — параметры из адреса после знака ? (например, { status: 'marked', q: 'базы' }).
//
// Примеры:
//   GET /api/lessons                   ->  все занятия
//   GET /api/lessons?status=marked     ->  только занятия с отмеченной посещаемостью
//   GET /api/lessons?q=базы            ->  занятия, в тексте которых есть слово «базы»
//   GET /api/groups                    ->  все учебные группы
//   любой другой запрос                ->  ошибка 404
// ============================================================

const ROUTES = {
  'GET /api/lessons': function (query) {
    return filterList(lessons, query);     // filterList выбирает записи по параметрам из query
  },

  'GET /api/groups': function () {
    return groups;                         // отдаём весь массив без фильтров
  },

  // ----- Задания повышенной сложности (включены) -----

  'GET /api/lessons/:id': function (query, body, params) {
    const lesson = lessons.find(function (l) { return l.id === Number(params.id); });
    return lesson || reply(404, { error: 'Занятие не найдено' });
  },

  'POST /api/lessons': function (query, body) {
    if (!body.discipline) {
      return reply(422, { error: 'Укажите название дисциплины' });
    }

    // Новый номер: на единицу больше самого большого из существующих
    let maxId = 0;
    for (let i = 0; i < lessons.length; i++) {
      if (lessons[i].id > maxId) {
        maxId = lessons[i].id;
      }
    }

    // Если дата не передана, подставляем сегодняшнюю в формате дд.мм.гггг
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0');

    const lesson = {
      id: maxId + 1,
      discipline: body.discipline,
      group: body.group,
      date: body.date || (day + '.' + month + '.' + today.getFullYear()),
      status: 'planned'
    };
    lessons.push(lesson);
    return reply(201, lesson);             // 201 — «создано»
  },

  'DELETE /api/lessons/:id': function (query, body, params) {
    const index = lessons.findIndex(function (l) { return l.id === Number(params.id); });
    if (index === -1) {
      return reply(404, { error: 'Занятие не найдено' });
    }
    lessons.splice(index, 1);
    return reply(204);                     // 204 — «выполнено, ответа нет»
  }
};

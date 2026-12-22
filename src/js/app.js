// app.js — клиентская логика страницы: события, работа с DOM, запросы к серверу.
// Предметная область: учёт посещаемости студентов (вариант 10).

// ============================================================
// Находим нужные элементы страницы (по id из index.html)
// ============================================================
const lessonForm = document.getElementById('lesson-form');
const disciplineInput = document.getElementById('lesson-discipline');
const groupSelect = document.getElementById('lesson-group');
const statusFilter = document.getElementById('status-filter');
const searchInput = document.getElementById('search-input');
const refreshButton = document.getElementById('refresh-button');
const infoBox = document.getElementById('info');
const lessonTable = document.getElementById('lesson-table');
const lessonBody = document.getElementById('lesson-body');
const counter = document.getElementById('counter');
const errorDiscipline = document.getElementById('error-discipline');

// В данных хранятся английские слова, а пользователю показываем русские подписи
const STATUS_NAMES = {
  planned: 'Запланировано',
  not_marked: 'Не отмечено',
  marked: 'Отмечено'
};

// Адрес основного ресурса. Вынесен в переменную: когда появится настоящий сервер,
// менять нужно будет только эту строку.
const API_URL = '/api/lessons';

// Номер таймера для отложенного поиска (задание повышенной сложности)
let searchTimer = null;

// ============================================================
// Вспомогательные функции
// ============================================================

// Показать сообщение в области информации (isError = true — красным цветом)
function showInfo(text, isError) {
  infoBox.textContent = text;
  infoBox.className = isError ? 'message error-message' : 'message';
  infoBox.hidden = false;
}

// Обновить счётчик и показать/скрыть таблицу в зависимости от числа строк
function updateCounter() {
  const count = lessonBody.children.length;
  counter.textContent = count;          // изменяем ТЕКСТ элемента
  lessonTable.hidden = (count === 0);   // изменяем АТРИБУТ hidden: пустую таблицу не показываем
}

// Добавить в строку таблицы ячейку с текстом и вернуть эту ячейку
function addCell(row, text) {
  const cell = document.createElement('td');   // создаём новый элемент <td>
  cell.textContent = text;                     // записываем в него текст
  row.appendChild(cell);                       // добавляем в строку
  return cell;
}

// ============================================================
// ШАГ 3. Работа с DOM
// ============================================================

// Создаёт строку таблицы для одного занятия.
// Эту функцию используют и загрузка с сервера, и добавление занятия через форму.
function createLessonRow(lesson) {
  const row = document.createElement('tr');

  // TODO 3.1 — ячейки с данными занятия (создание новых элементов)
  addCell(row, lesson.id);
  addCell(row, lesson.discipline);
  addCell(row, lesson.group);
  addCell(row, lesson.date);
  addCell(row, STATUS_NAMES[lesson.status] || lesson.status);

  // TODO 3.2 — ячейка с кнопками действий
  const actions = document.createElement('td');

  const markButton = document.createElement('button');
  markButton.textContent = 'Отметить';
  markButton.addEventListener('click', onMarkClick);   // событие click (Шаг 2)
  actions.appendChild(markButton);

  const deleteButton = document.createElement('button');
  deleteButton.textContent = 'Удалить';
  deleteButton.className = 'danger';
  deleteButton.addEventListener('click', onDeleteClick);
  actions.appendChild(deleteButton);

  row.appendChild(actions);

  // TODO 3.3 — запоминаем номер занятия в атрибуте строки (изменение атрибутов)
  row.setAttribute('data-id', lesson.id);

  // TODO 3.4 — занятие с отмеченной посещаемостью выделяем классом оформления
  if (lesson.status === 'marked') {
    row.classList.add('done');
    markButton.textContent = 'Отменить';
    markButton.setAttribute('title', 'Снять отметку о посещаемости');
  } else {
    markButton.setAttribute('title', 'Отметить посещаемость на занятии');
  }

  return row;
}

// Событие click на кнопке «Отметить»
function onMarkClick(event) {
  const button = event.target;               // кнопка, на которую нажали
  const row = button.closest('tr');          // ближайший родитель — строка таблицы

  // TODO 3.5 — меняем классы, текст ячейки, текст кнопки и атрибут title
  row.classList.toggle('done');                      // добавить класс, если его нет; убрать, если есть
  const isMarked = row.classList.contains('done');   // есть ли сейчас класс

  row.children[4].textContent = isMarked ? STATUS_NAMES.marked : STATUS_NAMES.not_marked;
  button.textContent = isMarked ? 'Отменить' : 'Отметить';
  button.setAttribute('title', isMarked ? 'Снять отметку о посещаемости' : 'Отметить посещаемость на занятии');

  console.log('Изменён статус занятия №' + row.getAttribute('data-id') + ', отмечено:', isMarked);
}

// Событие click на кнопке «Удалить»
async function onDeleteClick(event) {
  const row = event.target.closest('tr');
  const id = row.getAttribute('data-id');

  // TODO 3.6 — подтверждение и удаление строки со страницы
  if (!confirm('Удалить занятие из списка?')) {
    return;
  }

  // Повышенная сложность: удаляем запись и на сервере.
  // Занятия, добавленные через форму, на сервере могут отсутствовать, поэтому 404 не считаем ошибкой.
  try {
    const response = await fetch(API_URL + '/' + id, { method: 'DELETE' });
    if (!response.ok && response.status !== 404) {
      throw new Error('Ошибка сервера: ' + response.status);
    }
  } catch (error) {
    showInfo('Не удалось удалить занятие на сервере. ' + error.message, true);
    return;
  }

  row.remove();           // удаляем элемент со страницы
  updateCounter();
  console.log('Удалено занятие №' + id);
}

// ============================================================
// ШАГ 2. Обработка событий
// ============================================================

// Событие submit у формы: добавление нового занятия
async function onFormSubmit(event) {
  // TODO 2.1 — отменяем перезагрузку страницы
  event.preventDefault();

  const discipline = disciplineInput.value.trim();   // trim() убирает пробелы по краям
  const group = groupSelect.value;
  console.log('Форма отправлена:', discipline, group);

  // TODO 2.2 — проверка данных перед отправкой
  if (discipline.length < 3) {
    errorDiscipline.textContent = 'Название дисциплины должно содержать не менее 3 символов';
    return;
  }
  errorDiscipline.textContent = '';   // проверка пройдена — очищаем сообщение

  // Повышенная сложность: отправляем занятие на сервер методом POST
  let lesson;
  try {
    lesson = await createLesson(discipline, group);
  } catch (error) {
    errorDiscipline.textContent = error.message;   // ошибку сервера показываем рядом с полем
    return;
  }

  // TODO 3.7 — добавляем новую строку в начало таблицы
  lessonBody.insertBefore(createLessonRow(lesson), lessonBody.firstChild);
  updateCounter();
  showInfo('Занятие добавлено: ' + lesson.discipline + ', ' + lesson.group, false);
  lessonForm.reset();      // очищаем поля формы
}

// ============================================================
// ШАГ 4. Асинхронные запросы (fetch)
// ============================================================

// Получает с сервера список занятий. Слово async позволяет внутри использовать await.
async function loadLessons(status, text) {
  // TODO 4.1
  // 1) собираем адрес: пустое значение параметра означает «без фильтра»
  const url = API_URL + '?status=' + status + '&q=' + encodeURIComponent(text);

  // 2) отправляем запрос и дожидаемся ответа
  const response = await fetch(url);

  // 3) проверяем ответ: fetch не считает ошибкой коды 404 и 500
  if (!response.ok) {
    throw new Error('Ошибка сервера: ' + response.status);
  }

  // 4) достаём данные из ответа
  return await response.json();
}

// Отправляет новое занятие на сервер (задание повышенной сложности)
async function createLesson(discipline, group) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },      // сообщаем, что тело — JSON
    body: JSON.stringify({ discipline: discipline, group: group })
  });

  if (!response.ok) {
    throw new Error('Не удалось сохранить занятие (код ' + response.status + ')');
  }

  return await response.json();      // сервер вернёт созданное занятие с номером
}

// Загружает список с сервера и выводит его на страницу
async function refreshList() {
  // TODO 4.2
  showInfo('Загрузка…', false);
  refreshButton.disabled = true;                 // пока идёт запрос, кнопка недоступна

  try {
    const lessons = await loadLessons(statusFilter.value, searchInput.value.trim());

    lessonBody.innerHTML = '';                   // очищаем таблицу перед выводом
    for (let i = 0; i < lessons.length; i++) {   // по строке на каждое занятие
      lessonBody.appendChild(createLessonRow(lessons[i]));
    }
    updateCounter();

    if (lessons.length === 0) {
      showInfo('Занятия не найдены. Измените фильтр или текст поиска', false);
    } else {
      showInfo('Загружено занятий: ' + lessons.length, false);
    }
  } catch (error) {
    lessonBody.innerHTML = '';
    updateCounter();

    // Ошибка сети имеет текст 'Failed to fetch' — показываем понятное сообщение
    if (error.message.indexOf('Failed to fetch') !== -1) {
      showInfo('Нет связи с сервером. Проверьте подключение и повторите попытку', true);
    } else {
      showInfo('Не удалось загрузить список. ' + error.message, true);
    }
  } finally {
    refreshButton.disabled = false;              // выполнится в любом случае
  }
}

// Отложенный поиск: запрос уходит не на каждую букву, а через 300 мс после последнего нажатия
function onSearchInput() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(refreshList, 300);
}

// ============================================================
// ШАГ 2 (продолжение). Подключаем обработчики событий
// ============================================================
// «Когда произойдёт ЭТО событие у ЭТОГО элемента — вызвать ЭТУ функцию».
lessonForm.addEventListener('submit', onFormSubmit);          // отправка формы

// TODO 2.3
refreshButton.addEventListener('click', refreshList);         // нажатие кнопки
statusFilter.addEventListener('change', refreshList);         // выбор элемента списка
searchInput.addEventListener('input', onSearchInput);         // изменение значения поля

// ============================================================
// Запуск страницы
// ============================================================
// TODO 4.3 — первая загрузка данных при открытии страницы
refreshList();

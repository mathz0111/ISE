// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

function dateKey(value) { return String(value || '').slice(0, 10); }
function monthCalendar(year, month, events) {
    const names = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const first = new Date(year, month, 1), last = new Date(year, month + 1, 0), cells = [];
    for (let i = 0; i < first.getDay(); i++) cells.push('<span class="calendar-day empty-day"></span>');
    for (let day = 1; day <= last.getDate(); day++) {
        const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const matches = events.filter((event) => dateKey(event.date) === key);
        cells.push(`<button type="button" class="calendar-day ${matches.length ? 'has-event' : ''}" data-date="${key}" ${matches.length ? '' : 'disabled'}>${day}${matches.length ? `<b aria-label="${matches.length} evento(s)">!</b>` : ''}</button>`);
    }
    return `<section class="month"><h3>${new Date(year, month, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</h3><div class="calendar-week">${names.map((name) => `<strong>${name}</strong>`).join('')}</div><div class="calendar-days">${cells.join('')}</div></section>`;
}
function openCalendarPopup(date, events) {
    const existing = document.getElementById('calendar-popup'); if (existing) existing.remove();
    const popup = document.createElement('div'); popup.id = 'calendar-popup'; popup.className = 'calendar-popup-backdrop';
    popup.innerHTML = `<div class="calendar-popup" role="dialog" aria-modal="true" aria-labelledby="calendar-popup-title"><button type="button" class="calendar-popup-close" aria-label="Fechar">×</button><h2 id="calendar-popup-title">Eventos de ${new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR')}</h2><div>${events.map((event) => `<article class="calendar-event ${event.kind === 'enquete' ? 'poll-event' : ''}"><span class="tag">${event.kind === 'enquete' ? 'Enquete' : 'Comunicado'}</span><h3>${esc(event.title)}</h3><p>${esc(event.detail)}</p></article>`).join('')}</div></div>`;
    document.body.appendChild(popup); const close = () => popup.remove(); popup.querySelector('.calendar-popup-close').onclick = close; popup.onclick = (event) => { if (event.target === popup) close(); }; document.addEventListener('keydown', function handler(event) { if (event.key === 'Escape') { close(); document.removeEventListener('keydown', handler); } });
}
async function load() {
    // A página pública usa #list; #schedule-list é usado somente no gerenciamento.
    const list = document.getElementById('list');
    const calendar = document.getElementById('calendar');
    if (!list || !calendar) return;
    try {
        const rows = await API.request(`/cronograma?id_classe=${Page.id()}`), grouped = {};
        rows.forEach((row) => { grouped[row.cronograma_dia_id] ??= { name: row.dia_semana, classes: {} }; grouped[row.cronograma_dia_id].classes[row.ordem] ??= []; if (row.cronograma_id) grouped[row.cronograma_dia_id].classes[row.ordem].push(row); });
        list.innerHTML = Object.values(grouped).map((row) => `<tr><td><strong>${esc(row.name)}</strong></td>${[1, 2, 3, 4, 5, 6].map((number) => { const items = row.classes[number] || []; return `<td>${items.length ? items.map((item) => `<div class="schedule-entry"><strong>${esc(item.materia)}</strong><span>${esc(item.professor)}</span>${item.turma_alvo && item.turma_alvo !== 'AMBAS' ? `<small>Turma ${esc(item.turma_alvo)}</small>` : ''}</div>`).join('') : '—'}</td>`; }).join('')}</tr>`).join('');
        const [noticesResult, pollsResult] = await Promise.allSettled([API.request(`/comunicados?id_classe=${Page.id()}`), API.request(`/enquetes?id_classe=${Page.id()}`)]);
        const notices = noticesResult.status === 'fulfilled' && Array.isArray(noticesResult.value) ? noticesResult.value : [];
        const polls = pollsResult.status === 'fulfilled' && Array.isArray(pollsResult.value) ? pollsResult.value : [];
        const events = [...notices.filter((item) => item.data_evento).map((item) => ({ date: dateKey(item.data_evento), kind: 'comunicado', title: item.titulo, detail: item.descricao })), ...polls.map((item) => ({ date: dateKey(item.data_fim), kind: 'enquete', title: item.pergunta, detail: `Encerramento da enquete às ${new Date(item.data_fim).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.` }))];
        const now = new Date(), months = []; for (let offset = 0; offset < 3; offset++) { const date = new Date(now.getFullYear(), now.getMonth() + offset, 1); months.push(monthCalendar(date.getFullYear(), date.getMonth(), events)); }
        calendar.innerHTML = months.join(''); calendar.querySelectorAll('[data-date]').forEach((button) => button.onclick = () => openCalendarPopup(button.dataset.date, events.filter((event) => event.date === button.dataset.date)));
    } catch (error) { list.innerHTML = `<tr><td colspan="7" class="notice error">${esc(error.message)}</td></tr>`; calendar.innerHTML = '<div class="notice error">Não foi possível carregar o calendário.</div>'; }
}
document.addEventListener('DOMContentLoaded', () => { if (Page.setup()) { document.getElementById('refresh').onclick = load; load(); } });

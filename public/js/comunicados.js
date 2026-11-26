// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

async function load() {
    const box = document.getElementById('list');
    try {
        const data = await API.request(`/comunicados?id_classe=${Page.id()}`);
        box.innerHTML = data.length ? data.map((x) => `<article class="list-item"><div class="list-item-top"><h3>${esc(x.titulo)}</h3><span class="tag">${esc(x.assunto)}</span></div><p>${esc(x.descricao)}</p><div class="meta-line">${x.data_evento ? `Acontece em ${formatDate(x.data_evento)} · ` : ''}${x.turma_alvo && x.turma_alvo !== 'AMBAS' ? `Turma ${esc(x.turma_alvo)} · ` : ''}Publicado em ${formatDate(x.data_criacao)} · prazo ${formatDate(x.data_limite_visualizacao)} ${x.visto ? '<span class="tag green">Visto</span>' : `<button class="btn btn-secondary" data-view="${x.id}">Marcar como visto</button>`} ${Page.acesso().tipo === 'REPRESENTANTE' ? '<button class="status-trigger" data-status-view="' + x.id + '" type="button" aria-label="Ver quem visualizou este comunicado">◉ Ver status</button>' : ''}</div>${Page.acesso().tipo === 'REPRESENTANTE' ? `<button class="btn btn-danger" data-delete="${x.id}">Excluir</button>` : ''}</article>`).join('') : '<div class="empty">Nenhum comunicado ativo.</div>';
        box.querySelectorAll('[data-view]').forEach((button) => button.onclick = async () => {
            try {
                const result = await API.request(`/comunicados/${button.dataset.view}/visto`, { method: 'POST' });
                pontosToast(result.pontos_ganhos, result.mensagem);
                load();
            } catch (error) { msg(error.message, 'error'); }
        });
        box.querySelectorAll('[data-status-view]').forEach((button) => button.onclick = async () => {
            try {
                const result = await API.request(`/comunicados/${button.dataset.statusView}/status-visualizacao`);
                openParticipantStatusModal('Status de visualização', 'Vistos', result.vistos, 'Não vistos', result.nao_vistos);
            } catch (error) { msg(error.message, 'error'); }
        });
        box.querySelectorAll('[data-delete]').forEach((button) => button.onclick = () => modalConfirm('Tem certeza que deseja excluir este comunicado?', async () => {
            try {
                await API.request(`/comunicados/${button.dataset.delete}`, { method: 'DELETE' });
                msg('Comunicado excluído.', 'success');
                load();
            } catch (error) { msg(error.message, 'error'); }
        }));
    } catch (error) { box.innerHTML = `<div class="notice error">${esc(error.message)}</div>`; }
}
document.addEventListener('DOMContentLoaded', () => { if (Page.setup()) { document.getElementById('refresh').onclick = load; load(); } });

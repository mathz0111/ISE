// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

function card(p) {
    const total = p.opcoes.reduce((a, o) => a + Number(o.votos || 0), 0);
    const max = Math.max(...p.opcoes.map((o) => Number(o.votos || 0)), 0);
    const closed = p.status !== 'Aberta';
    const wins = closed ? p.opcoes.filter((o) => Number(o.votos) === max) : [];
    return `<article class="poll-card"><div class="list-item-top"><h3>${esc(p.pergunta)}</h3><span class="tag ${closed ? '' : 'green'}">${p.status}</span></div><div class="meta-line">${total} voto(s) · encerra em ${formatDateTime(p.data_fim)} ${Page.acesso().tipo === 'REPRESENTANTE' ? '<button class="status-trigger" data-status-vote="' + p.id + '" type="button" aria-label="Ver quem votou nesta enquete">◉ Ver status</button>' : ''}</div>${p.opcoes.map((o) => { const n = Number(o.votos || 0), pct = total ? Math.round(n * 100 / total) : 0, w = wins.includes(o); return `<div class="poll-result ${w ? (wins.length > 1 ? 'tie' : 'winner') : ''}"><div><strong>${esc(o.descricao)}</strong><span>${n}/${total} · ${pct}%</span></div><div class="poll-bar"><i style="width:${pct}%"></i></div></div>`; }).join('')}${!closed ? `<form class="vote-form" data-vote="${p.id}"><p class="muted vote-help">${p.permite_multiplas ? 'Você pode trocar sua seleção e marcar mais de uma opção.' : 'Você pode trocar sua resposta enquanto a enquete estiver aberta.'}</p>${p.opcoes.map((o) => `<label class="poll-option"><input type="${p.permite_multiplas ? 'checkbox' : 'radio'}" name="p${p.id}" value="${o.id}">${esc(o.descricao)}</label>`).join('')}<button class="btn btn-primary">Salvar meu voto</button></form>` : ''}${Page.acesso().tipo === 'REPRESENTANTE' ? `<button class="btn btn-danger" data-delete="${p.id}">Excluir enquete</button>` : ''}</article>`;
}
async function load() {
    const box = document.getElementById('list');
    try {
        const data = await API.request(`/enquetes?id_classe=${Page.id()}`);
        box.innerHTML = data.length ? data.map(card).join('') : '<div class="empty">Nenhuma enquete.</div>';
        box.querySelectorAll('[data-vote]').forEach((form) => form.onsubmit = async (event) => {
            event.preventDefault();
            const ids = [...form.querySelectorAll(':checked')].map((input) => Number(input.value));
            if (!ids.length) return msg('Escolha uma ou mais opções.', 'error');
            try {
                const result = await API.request(`/enquetes/${form.dataset.vote}/votar`, { method: 'POST', body: JSON.stringify({ id_opcoes: ids }) });
                pontosToast(result.pontos_ganhos, result.mensagem);
                load();
            } catch (error) { msg(error.message, 'error'); }
        });
        box.querySelectorAll('[data-status-vote]').forEach((button) => button.onclick = async () => {
            try {
                const result = await API.request(`/enquetes/${button.dataset.statusVote}/status-votacao`);
                openParticipantStatusModal('Status de votação', 'Votaram', result.votaram, 'Não votaram', result.nao_votaram);
            } catch (error) { msg(error.message, 'error'); }
        });
        box.querySelectorAll('[data-delete]').forEach((button) => button.onclick = () => modalConfirm('Excluir esta enquete e todos os votos?', async () => {
            try {
                await API.request(`/enquetes/${button.dataset.delete}`, { method: 'DELETE', body: JSON.stringify({ id_classe: Page.id() }) });
                msg('Enquete excluída.', 'success');
                load();
            } catch (error) { msg(error.message, 'error'); }
        }));
    } catch (error) { box.innerHTML = `<div class="notice error">${esc(error.message)}</div>`; }
}
document.addEventListener('DOMContentLoaded', () => { if (Page.setup()) { document.getElementById('refresh').onclick = load; load(); } });

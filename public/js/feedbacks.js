// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

async function mine() {
    const box = document.getElementById('list');
    try {
        const data = await API.request(`/feedbacks?id_classe=${Page.id()}`);
        box.innerHTML = data.length ? data.map((item) => `<article class="list-item"><div class="list-item-top"><span class="tag">${item.visibilidade === 'Publico' ? 'Público' : 'Privado'}</span>${item.lido ? '<span class="tag green">Lido</span>' : ''}</div><p>${esc(item.mensagem)}</p><div class="meta-line">${formatDate(item.data_envio)} · ${item.lido ? 'Já lido pelo representante' : `<button class="btn btn-secondary" data-edit="${item.id}">Editar</button><button class="btn btn-danger" data-delete="${item.id}">Excluir</button>`}</div></article>`).join('') : '<div class="empty">Nenhum feedback.</div>';
        box.querySelectorAll('[data-edit]').forEach((button) => button.onclick = async () => {
            const message = prompt('Nova mensagem:');
            if (!message) return;
            try {
                await API.request(`/feedbacks/${button.dataset.edit}`, { method: 'PATCH', body: JSON.stringify({ mensagem: message, visibilidade: 'Privado' }) });
                msg('Feedback atualizado.', 'success');
                mine();
            } catch (error) { msg(error.message, 'error'); }
        });
        box.querySelectorAll('[data-delete]').forEach((button) => button.onclick = () => modalConfirm('Excluir este feedback?', async () => {
            try {
                await API.request(`/feedbacks/${button.dataset.delete}`, { method: 'DELETE', body: JSON.stringify({ id_classe: Page.id() }) });
                msg('Feedback excluído.', 'success');
                mine();
            } catch (error) { msg(error.message, 'error'); }
        }));
    } catch (error) { box.innerHTML = `<div class="notice error">${esc(error.message)}</div>`; }
}

async function reactToFeedback(button, action) {
    button.disabled = true;
    try {
        await API.request(`/feedbacks/${button.dataset[action]}/${action === 'like' ? 'curtir' : 'descurtir'}`, {
            method: 'POST',
            body: JSON.stringify({ id_classe: Page.id() })
        });
        publicFeed();
    } catch (error) { msg(error.message, 'error'); button.disabled = false; }
}

async function publicFeed() {
    const box = document.getElementById('public-list');
    if (!box) return;
    try {
        const data = await API.request(`/feedbacks/${Page.id()}`);
        const publicFeedbacks = data.filter((item) => item.visibilidade === 'Publico');
        box.innerHTML = publicFeedbacks.length ? publicFeedbacks.map((item) => {
            const likes = Number(item.likes || 0);
            const dislikes = Number(item.dislikes || 0);
            return `<article class="list-item public-feedback"><div class="public-feedback-label"><span class="tag">Feedback público</span><span class="anonymous-label">Anônimo</span></div><p>${esc(item.mensagem)}</p><div class="feedback-footer"><span class="feedback-date">${formatDate(item.data_envio)}</span><div class="feedback-reactions" role="group" aria-label="Reações do feedback"><span class="reaction-count like-count">${likes}</span><button class="reaction-button reaction-like ${item.curtido ? 'is-active' : ''}" data-like="${item.id}" aria-pressed="${Boolean(item.curtido)}" title="Curtir este feedback"><span aria-hidden="true">♥</span><span>Curtir</span></button><span class="reaction-count dislike-count">${dislikes}</span><button class="reaction-button reaction-dislike ${item.descurtido ? 'is-active' : ''}" data-dislike="${item.id}" aria-pressed="${Boolean(item.descurtido)}" title="Não curtir este feedback"><span aria-hidden="true">−</span><span>Não curtir</span></button></div>${Page.acesso().tipo === 'REPRESENTANTE' ? `<button class="btn btn-danger" data-remove-public="${item.id}">Excluir</button>` : ''}</div></article>`;
        }).join('') : '<div class="empty">Nenhum feedback público ainda.</div>';
        box.querySelectorAll('[data-like]').forEach((button) => button.onclick = () => reactToFeedback(button, 'like'));
        box.querySelectorAll('[data-dislike]').forEach((button) => button.onclick = () => reactToFeedback(button, 'dislike'));
        box.querySelectorAll('[data-remove-public]').forEach((button) => button.onclick = () => modalConfirm('Excluir este feedback público?', async () => {
            try {
                await API.request(`/feedbacks/${button.dataset.removePublic}`, { method: 'DELETE', body: JSON.stringify({ id_classe: Page.id() }) });
                msg('Feedback excluído.', 'success');
                publicFeed();
            } catch (error) { msg(error.message, 'error'); }
        }));
    } catch (error) { box.innerHTML = `<div class="notice error">${esc(error.message)}</div>`; }
}

async function received() {
    if (Page.acesso().tipo !== 'REPRESENTANTE') return;
    const box = document.getElementById('received');
    try {
        const data = await API.request(`/feedbacks/${Page.id()}`);
        const privateFeedbacks = data.filter((item) => item.visibilidade === 'Privado');
        box.innerHTML = privateFeedbacks.map((item) => `<article class="list-item"><strong>Anônimo</strong><p>${esc(item.mensagem)}</p><div class="meta-line">${item.lido ? '<span class="tag green">Lido</span>' : `<button class="btn btn-secondary" data-read="${item.id}">Marcar como lido</button>`}</div></article>`).join('') || '<div class="empty">Nenhum feedback privado.</div>';
        box.querySelectorAll('[data-read]').forEach((button) => button.onclick = async () => {
            try {
                await API.request(`/feedbacks/${button.dataset.read}/lido`, { method: 'PATCH', body: JSON.stringify({ id_classe: Page.id() }) });
                msg('Feedback marcado como lido.', 'success');
                received();
                mine();
            } catch (error) { msg(error.message, 'error'); }
        });
    } catch (error) { box.innerHTML = `<div class="notice error">${esc(error.message)}</div>`; }
}

document.addEventListener('DOMContentLoaded', () => {
    if (!Page.setup()) return;
    const form = document.getElementById('form');
    form.onsubmit = async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        try {
            await API.request('/feedbacks', { method: 'POST', body: JSON.stringify({ mensagem: data.mensagem, visibilidade: data.visibilidade, id_classe: Page.id() }) });
            form.reset();
            msg('Feedback criado com sucesso.', 'success');
            mine();
            publicFeed();
            received();
        } catch (error) { msg(error.message, 'error'); }
    };
    document.getElementById('refresh').onclick = mine;
    document.getElementById('refresh-public')?.addEventListener('click', publicFeed);
    document.getElementById('refresh-received')?.addEventListener('click', received);
    mine();
    publicFeed();
    received();
});

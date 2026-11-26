// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

async function loadClasses() {
    if (!API.requireAuth()) return;
    setupAppBar();
    const container = document.getElementById('classes');
    try {
        const classes = await API.request('/classes');
        if (!classes.length) {
            container.innerHTML = '<div class="card card-pad empty">Nenhuma sala disponível no momento.</div>';
            return;
        }
        container.innerHTML = classes.map((item) => `
            <article class="card class-card">
                <div class="eyebrow">Sala ${escapeHtml(item.serie)}</div>
                <h3>${escapeHtml(item.nome_curso)}</h3>
                <div class="class-meta">${escapeHtml(item.sigla_curso)} · ${escapeHtml(item.serie)}ª série</div>
                <div class="field"><label for="codigo-${item.id}">Código da sala</label><input id="codigo-${item.id}" data-code-input="${item.id}" autocomplete="off" placeholder="Digite o código"></div>
                <div style="display: none;"><input id="${item.id}" data-rep-input="${item.id}"></div>
                <button class="btn btn-primary" data-enter="${item.id}"><span class="material-symbols-outlined"></span>Entrar nesta sala</button>
            </article>`).join('');
        container.querySelectorAll('[data-enter]').forEach((button) => button.addEventListener('click', () => enterClass(button.dataset.enter, classes)));
    } catch (error) {
        container.innerHTML = `<div class="card card-pad notice error">${escapeHtml(error.message)}</div>`;
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    if (!API.requireAuth()) return;
    setupAppBar();
    await loadClasses();
});

async function enterClass(id, classes) {
    const code = document.querySelector(`[data-code-input="${id}"]`).value.trim();
    const representativeCode = document.querySelector(`[data-rep-input="${id}"]`).value.trim();
    if (!code) return toast('Informe o código da sala.', 'error');
    const button = document.querySelector(`[data-enter="${id}"]`);
    button.disabled = true;
    try {
        const response = await API.request('/classes/entrar', { method: 'POST', body: JSON.stringify({ id_classe: Number(id), codigo_sala: code, codigo_representante: representativeCode || undefined }) });
        const selected = classes.find((item) => Number(item.id) === Number(id));
        localStorage.setItem('acessoSala', JSON.stringify({ ...response.acesso, codigo_acesso: selected?.codigo_acesso || code, token_representante: response.token_representante || null, pontos_ganhos: response.pontos_ganhos || 0 }));
        if (response.token_representante) localStorage.setItem('tokenRepresentante', response.token_representante);
        if (Number(response.pontos_ganhos) > 0) {
            toast(`${response.mensagem} +${response.pontos_ganhos} ponto(s)!`, 'success');
        } else {
            toast(response.mensagem, 'success');
        }
        setTimeout(() => { window.location.href = '/painel.html'; }, 500);
    } catch (error) {
        toast(error.message, 'error');
        button.disabled = false;
    }
}

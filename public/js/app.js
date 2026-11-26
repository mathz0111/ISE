// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const API = {
    token: () => localStorage.getItem('token'),
    usuario: () => {
        try { return JSON.parse(localStorage.getItem('usuario') || 'null'); } catch { return null; }
    },
    acesso: () => {
        try { return JSON.parse(localStorage.getItem('acessoSala') || 'null'); } catch { return null; }
    },
    async request(url, options = {}) {
        const headers = { ...(options.headers || {}) };
        if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
        const authToken = options.useRepresentative
            ? localStorage.getItem('tokenRepresentante') || this.token()
            : this.token();
        if (authToken) headers.Authorization = `Bearer ${authToken}`;
        const response = await fetch(url, { ...options, headers });
        let data = null;
        try { data = await response.json(); } catch { data = {}; }
        if (response.status === 401 && options.redirectOn401 !== false) {
            localStorage.clear();
            window.location.href = '/login.html';
            throw new Error(data.erro || 'Sessão expirada.');
        }
        if (!response.ok) throw new Error(data.erro || data.error || 'Não foi possível concluir a operação.');
        return data;
    },
    requireAuth() {
        if (!this.token()) { window.location.href = '/login.html'; return false; }
        return true;
    },
    logout() { localStorage.clear(); window.location.href = '/login.html'; },
    async leaveRoom(id) {
        if (!id || !window.confirm('Sair desta sala? Sua conta continuará conectada.')) return;
        try {
            await this.request(`/classes/${id}/sair`, { method: 'DELETE' });
            localStorage.removeItem('acessoSala');
            localStorage.removeItem('tokenRepresentante');
            window.location.href = '/escolherSala.html';
        } catch (error) { toast(error.message, 'error'); }
    }
};

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>'"]/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#039;', '"':'&quot;' }[char]));
}
function initials(name) {
    return String(name || 'U').split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}
function formatDate(value) {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('pt-BR', { day:'2-digit', month:'short', year:'numeric' });
}
function formatDateTime(value) {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' });
}
function toast(message, type = 'info') {
    const element = document.createElement('div');
    element.className = 'toast';
    element.textContent = message;
    if (type === 'error') element.style.background = '#b42318';
    if (type === 'success') element.style.background = '#087f5b';
    document.body.appendChild(element);
    setTimeout(() => element.remove(), 3600);
}
function setupAppBar() {
    const user = API.usuario();
    const name = document.querySelector('[data-user-name]');
    const avatar = document.querySelector('[data-user-avatar]');
    if (name) name.textContent = user?.nome || 'Usuário';
    if (avatar) {
        if (user?.foto_perfil) {
            avatar.textContent = '';
            avatar.style.backgroundImage = `url(${user.foto_perfil})`;
            avatar.style.backgroundSize = 'cover';
            avatar.style.backgroundPosition = 'center';
        } else {
            avatar.textContent = initials(user?.nome);
        }
    }
    document.querySelectorAll('[data-action="logout"]').forEach((button) => button.addEventListener('click', () => API.logout()));
    document.querySelectorAll('[data-action="profile"]').forEach((button) => button.addEventListener('click', () => { window.location.href = '/perfil.html'; }));
}

function openParticipantStatusModal(title, firstLabel, firstItems, secondLabel, secondItems) {
    const existing = document.getElementById('participant-status-modal');
    if (existing) existing.remove();
    const avatar = (item) => item.foto_perfil
        ? `<img src="${escapeHtml(item.foto_perfil)}" alt="" class="status-avatar">`
        : `<span class="status-avatar status-avatar-fallback">${escapeHtml(initials(item.nome))}</span>`;
    const list = (label, items, tone) => `<section class="status-group ${tone}"><div class="status-group-heading"><h3>${escapeHtml(label)}</h3><span>${items.length}</span></div>${items.length ? `<ul>${items.map((item) => `<li>${avatar(item)}<span>${escapeHtml(item.nome)}</span></li>`).join('')}</ul>` : '<p class="status-empty">Ninguém nesta categoria.</p>'}</section>`;
    const backdrop = document.createElement('div');
    backdrop.id = 'participant-status-modal';
    backdrop.className = 'status-modal-backdrop';
    backdrop.innerHTML = `<div class="status-modal" role="dialog" aria-modal="true" aria-labelledby="status-modal-title"><button type="button" class="status-modal-close" aria-label="Fechar">×</button><h2 id="status-modal-title">${escapeHtml(title)}</h2><div class="status-groups">${list(firstLabel, firstItems || [], 'status-positive')}${list(secondLabel, secondItems || [], 'status-neutral')}</div></div>`;
    document.body.appendChild(backdrop);
    const close = () => backdrop.remove();
    backdrop.querySelector('.status-modal-close').onclick = close;
    backdrop.onclick = (event) => { if (event.target === backdrop) close(); };
    const handler = (event) => { if (event.key === 'Escape') { close(); document.removeEventListener('keydown', handler); } };
    document.addEventListener('keydown', handler);
}

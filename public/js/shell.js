// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const Page = {
  acesso() { try { return JSON.parse(localStorage.getItem('acessoSala') || 'null'); } catch { return null; } },
  user() { try { return JSON.parse(localStorage.getItem('usuario') || 'null'); } catch { return null; } },
  id() { return Number(this.acesso()?.id_classe); },
  setup() {
    if (!API.requireAuth()) return false;
    setupAppBar();
    const acesso = this.acesso(); if (!acesso?.id_classe) { location.href = '/escolherSala.html'; return false; }
    const user = this.user(); document.querySelectorAll('[data-user-name]').forEach((x) => x.textContent = user?.nome || 'Usuário');
    document.querySelectorAll('[data-class-name]').forEach((x) => x.textContent = `${acesso.sigla_curso || acesso.nome_curso || 'Sala'} · ${acesso.serie || ''}ª série`);
    document.querySelectorAll('[data-action="logout"]').forEach((x) => x.onclick = () => API.logout());
    document.querySelectorAll('[data-nav]').forEach((x) => x.onclick = () => location.href = `/${x.dataset.nav}.html`);
    document.querySelectorAll('[data-representative]').forEach((x) => x.classList.toggle('hidden', acesso.tipo !== 'REPRESENTANTE'));
    document.querySelectorAll('[data-current]').forEach((x) => x.classList.toggle('active', x.dataset.current === location.pathname.split('/').pop().replace('.html', '')));
    document.querySelectorAll('.brand').forEach((x) => { x.href = '/escolherSala.html'; x.setAttribute('aria-label', 'Escolher outra sala'); x.removeAttribute('title'); });
    const actions = document.querySelector('.app-bar-actions');
    if (actions && !actions.querySelector('[data-action="leave-room"]')) {
      const leave = document.createElement('button'); leave.className = 'btn btn-secondary'; leave.dataset.action = 'leave-room'; leave.textContent = 'Sair da sala'; leave.setAttribute('aria-label', 'Sair somente desta sala');
      actions.insertBefore(leave, actions.querySelector('[data-action="logout"]'));
      leave.onclick = () => API.leaveRoom(this.id());
    }
    if (actions && !actions.querySelector('[data-action="profile"]')) {
      const profile = document.createElement('button'); profile.className = 'icon-btn profile-button'; profile.dataset.action = 'profile'; profile.textContent = 'Perfil'; profile.setAttribute('aria-label', 'Atualizar meus dados'); profile.onclick = () => location.href = '/perfil.html'; actions.insertBefore(profile, actions.firstChild);
    }
    return true;
  }
};
function esc(value) { return escapeHtml(value); }
function msg(text, type = 'info') { toast(text, type); }
function pontosToast(pontos, mensagem) { if (Number(pontos) > 0) toast(`${mensagem || 'Ação concluída'} +${pontos} ponto(s)!`, 'success'); else toast(mensagem || 'Ação concluída.', 'success'); }
function modalConfirm(text, action) { if (window.confirm(text)) action(); }

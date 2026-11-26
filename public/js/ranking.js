// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

document.addEventListener('DOMContentLoaded', async () => {
    if (!Page.setup()) return;
    const points = document.getElementById('points');
    const podium = document.getElementById('podium');
    const list = document.getElementById('list');
    const currentUser = API.usuario() || {};

    const avatar = (student) => student.foto_perfil
        ? `<img class="ranking-avatar" src="${esc(student.foto_perfil)}" alt="Foto de ${esc(student.nome)}">`
        : `<span class="ranking-avatar ranking-avatar-fallback" aria-hidden="true">${esc(initials(student.nome))}</span>`;
    const studentName = (student) => `<span class="ranking-student"><strong>${esc(student.nome)}</strong>${Number(student.id_usuario) === Number(currentUser.id) ? '<small>Você</small>' : ''}</span>`;
    const podiumOrder = (ranking) => [ranking[1], ranking[0], ranking[2]].filter(Boolean);

    try {
        const [ranking, myPoints] = await Promise.all([
            API.request(`/pontuacoes/ranking/${Page.id()}`),
            API.request(`/pontuacoes/minha/${Page.id()}`)
        ]);
        points.textContent = `${myPoints.pontos || 0} pontos`;
        podium.innerHTML = podiumOrder(ranking).map((student) => {
            const rank = Number(student.posicao);
            return `<article class="podium-card podium-rank-${rank} ${Number(student.id_usuario) === Number(currentUser.id) ? 'is-me' : ''}">
                <div class="podium-position">${rank}º</div>
                ${avatar(student)}
                ${studentName(student)}
                <span class="podium-points">${student.pontos} pontos</span>
            </article>`;
        }).join('');
        list.innerHTML = ranking.slice(3).map((student) => `<article class="ranking-row ${Number(student.id_usuario) === Number(currentUser.id) ? 'is-me' : ''}">
            <span class="ranking-position">${student.posicao}º</span>
            ${avatar(student)}
            ${studentName(student)}
            <span class="tag">${student.pontos} pts</span>
        </article>`).join('') || '<div class="empty">Ainda não há colocados além do pódio.</div>';
    } catch (error) {
        list.innerHTML = `<div class="notice error">${esc(error.message)}</div>`;
    }
});

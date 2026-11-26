// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

// =========================================
// LOGIN - PLATAFORMA ACADÊMICA ISE
// =========================================

const loginForm = document.querySelector('.login-form');
const loginButton = document.querySelector('.login-button');

if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const email = document.getElementById('email').value.trim();
        const senha = document.getElementById('password').value;
        if (!email || !senha) {
            alert('Preencha email e senha.');
            return;
        }

        const textoOriginalBotao = loginButton.innerHTML;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);
        loginButton.disabled = true;
        loginButton.textContent = 'Entrando...';

        try {
            const response = await fetch('/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, senha }),
                signal: controller.signal
            });
            let dados = {};
            try { dados = await response.json(); } catch { dados = {}; }
            if (!response.ok) {
                alert(dados.erro || 'Não foi possível entrar. Tente novamente.');
                return;
            }
            localStorage.setItem('token', dados.token);
            localStorage.setItem('usuario', JSON.stringify(dados.usuario));
            window.location.href = '/escolherSala.html';
        } catch (erro) {
            console.error('Erro ao tentar logar:', erro);
            alert(erro.name === 'AbortError'
                ? 'O servidor demorou para responder. Verifique se o banco de dados está ligado.'
                : 'Erro de conexão com o servidor. Tente novamente.');
        } finally {
            clearTimeout(timeout);
            loginButton.disabled = false;
            loginButton.innerHTML = textoOriginalBotao;
        }
    });
}

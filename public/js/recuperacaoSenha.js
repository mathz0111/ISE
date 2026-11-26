(() => {
    'use strict';

    const requestForm = document.getElementById('request-reset-form');
    if (requestForm) {
        const status = document.getElementById('reset-request-status');
        const button = document.getElementById('request-reset-button');
        requestForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            status.textContent = '';
            const email = document.getElementById('email').value.trim();
            if (!email) {
                status.textContent = 'Informe seu endereço de e-mail.';
                return;
            }
            button.disabled = true;
            button.dataset.originalHtml = button.innerHTML;
            button.textContent = 'Enviando...';
            try {
                const response = await fetch('/solicitar-redefinicao-senha', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email })
                });
                const data = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(data.erro || 'Não foi possível processar a solicitação.');
                status.textContent = data.mensagem || 'Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha.';
                requestForm.reset();
            } catch (erro) {
                status.textContent = erro.message || 'Falha de conexão. Tente novamente.';
            } finally {
                button.disabled = false;
                button.innerHTML = button.dataset.originalHtml || 'Enviar link';
            }
        });
    }

    const resetForm = document.getElementById('reset-password-form');
    if (resetForm) {
        const status = document.getElementById('reset-password-status');
        const button = document.getElementById('reset-password-button');
        const params = new URLSearchParams(window.location.search);
        // O segredo é retirado imediatamente da barra de endereço e mantido só em memória.
        let token = params.get('token') || '';
        window.history.replaceState({}, document.title, window.location.pathname);
        if (!token) {
            status.textContent = 'Este link é inválido ou expirou. Solicite um novo link de redefinição.';
            button.disabled = true;
        }

        resetForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            status.textContent = '';
            const novaSenha = document.getElementById('new-password').value;
            const confirmacao = document.getElementById('confirm-password').value;
            if (novaSenha.length < 6 || novaSenha.length > 128 || novaSenha.trim() === '') {
                status.textContent = 'A senha deve ter entre 6 e 128 caracteres e não pode ficar vazia.';
                return;
            }
            if (novaSenha !== confirmacao) {
                status.textContent = 'As senhas informadas não são iguais.';
                return;
            }
            button.disabled = true;
            button.textContent = 'Salvando...';
            try {
                const response = await fetch('/redefinir-senha', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ token, novaSenha })
                });
                const data = await response.json().catch(() => ({}));
                if (!response.ok) throw new Error(data.erro || 'Não foi possível redefinir a senha.');
                status.textContent = data.mensagem || 'Senha redefinida. Você já pode entrar com a nova senha.';
                token = '';
                resetForm.reset();
                button.disabled = true;
            } catch (erro) {
                status.textContent = erro.message || 'Falha de conexão. Tente novamente.';
                button.disabled = false;
                button.textContent = 'Salvar nova senha →';
            }
        });
    }
})();

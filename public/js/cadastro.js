// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

/* =========================================
   MOSTRAR / OCULTAR SENHA
========================================= */

function togglePassword() {

    const passwordInput = document.getElementById("password");
    const icon = document.getElementById("togglePasswordIcon");

    if (passwordInput.type === "password") {

        passwordInput.type = "text";

        icon.textContent = "visibility_off";

    } else {

        passwordInput.type = "password";

        icon.textContent = "visibility";

    }
}



/* =========================================
   MÁSCARA DE TELEFONE
========================================= */

const phoneInput = document.getElementById("phone");

phoneInput.addEventListener("input", function () {

    let value = this.value.replace(/\D/g, "");

    value = value.substring(0, 11);


    if (value.length > 10) {

        value = value.replace(
            /^(\d{2})(\d{5})(\d{4}).*/,
            "($1) $2-$3"
        );

    } else if (value.length > 6) {

        value = value.replace(
            /^(\d{2})(\d{4,5})(\d{0,4}).*/,
            "($1) $2-$3"
        );

    } else if (value.length > 2) {

        value = value.replace(
            /^(\d{2})(\d+)/,
            "($1) $2"
        );

    }

    this.value = value;

});


/* =========================================
   FORMULÁRIO
========================================= */

const form = document.getElementById("registrationForm");
const submitButton = form.querySelector(".submit-button");

form.addEventListener("submit", async function (event) {

    event.preventDefault();

    const nome = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim();
    const telefone = document.getElementById("phone").value.trim();
    const senha = document.getElementById("password").value;


    if (!nome || !email || !telefone || !senha) {

        alert("Preencha todos os campos.");

        return;
    }

    // desabilita o botão pra evitar duplo cadastro enquanto espera a API
    const conteudoOriginalBotao = submitButton.innerHTML;
    submitButton.disabled = true;
    submitButton.textContent = "Criando conta...";

    try {

        const response = await fetch("/cadastro", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ nome, email, telefone, senha })
        });

        const dados = await response.json();

        if (!response.ok) {
            // erro vindo da API (ex: email/telefone já cadastrado)
            alert(dados.erro || "Não foi possível criar a conta. Tente novamente.");
            return;
        }

        alert("Conta criada com sucesso! Faça login para continuar.");

        // manda o usuário pra tela de login depois de cadastrar
        window.location.href = "/login.html";

    } catch (erro) {
        console.error("Erro ao cadastrar usuário:", erro);
        alert("Erro de conexão com o servidor. Tente novamente.");
    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = conteudoOriginalBotao;
    }

});


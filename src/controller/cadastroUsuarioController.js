// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const usuarioModel = require('../model/usuariosModel');
const bcrypt = require('bcrypt');

// Cadastra um usuário sem aceitar identificadores ou datas enviados pelo cliente.
function cadastrarUsuarios(req, res) {
    const { nome, email, senha, telefone } = req.body;

    // Validação dos campos obrigatórios.
    if (
        nome === undefined ||
        email === undefined ||
        senha === undefined ||
        telefone === undefined
    ) {
        return res.status(400).json({
            erro: 'Nome, e-mail, senha e telefone são obrigatórios'
        });
    }

    if (
        typeof nome !== 'string' ||
        typeof email !== 'string' ||
        typeof senha !== 'string' ||
        typeof telefone !== 'string'
    ) {
        return res.status(400).json({
            erro: 'Nome, e-mail, senha e telefone devem ser textos'
        });
    }

    const nomeTratado = nome.trim();
    const emailTratado = email.trim().toLowerCase();
    const telefoneTratado = telefone.trim();

    if (
        nomeTratado === '' ||
        emailTratado === '' ||
        senha.trim() === '' ||
        telefoneTratado === ''
    ) {
        return res.status(400).json({ erro: 'Nenhum campo pode ficar vazio' });
    }

    if (nomeTratado.length < 2) {
        return res.status(400).json({
            erro: 'O nome deve possuir pelo menos 2 caracteres'
        });
    }

    const formatoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formatoEmail.test(emailTratado)) {
        return res.status(400).json({ erro: 'Informe um e-mail válido' });
    }

    if (senha.length < 6) {
        return res.status(400).json({
            erro: 'A senha deve possuir pelo menos 6 caracteres'
        });
    }

    // Verifica se e-mail ou telefone já estão cadastrados.
    usuarioModel.buscarPorEmailOuTelefone(
        emailTratado,
        telefoneTratado,
        (erroBusca, resultados) => {
            if (erroBusca) {
                return res.status(500).json({
                    erro: 'Erro ao verificar e-mail e telefone'
                });
            }

            if (resultados && resultados.length > 0) {
                const usuarioExistente = resultados[0];

                if (usuarioExistente.email === emailTratado) {
                    return res.status(409).json({
                        erro: 'Esse e-mail já foi cadastrado'
                    });
                }

                if (usuarioExistente.telefone === telefoneTratado) {
                    return res.status(409).json({
                        erro: 'Esse telefone já foi cadastrado'
                    });
                }

                return res.status(409).json({
                    erro: 'E-mail ou telefone já cadastrado'
                });
            }

            // Criptografa a senha antes de salvar no banco.
            bcrypt.hash(senha, 10, (erroHash, senhaCriptografada) => {
                if (erroHash) {
                    return res.status(500).json({
                        erro: 'Erro ao criptografar a senha'
                    });
                }

                const novoUsuario = {
                    nome: nomeTratado,
                    email: emailTratado,
                    senha: senhaCriptografada,
                    telefone: telefoneTratado
                };

                usuarioModel.criarUsuario(
                    novoUsuario,
                    (erroCadastro, resultadoCadastro) => {
                        if (erroCadastro) {
                            if (erroCadastro.code === 'ER_DUP_ENTRY') {
                                return res.status(409).json({
                                    erro: 'E-mail ou telefone já cadastrado'
                                });
                            }

                            return res.status(500).json({
                                erro: 'Erro ao salvar o usuário no banco de dados'
                            });
                        }

                        return res.status(201).json({
                            mensagem: 'Usuário cadastrado com sucesso',
                            id: resultadoCadastro.insertId
                        });
                    }
                );
            });
        }
    );
}

module.exports = { cadastrarUsuarios };

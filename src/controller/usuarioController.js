// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const usuarioModel = require('../model/usuariosModel');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../middleware/authMiddleware');


// ========================================
// LISTAR USUÁRIOS
// ========================================

const listarUsuarios = (req, res) => {
    usuarioModel.buscarUsuarios((erro, resultados) => {
        if (erro) {
            return res.status(500).json({
                erro: 'Erro ao buscar usuários'
            });
        }

        return res.status(200).json(resultados);
    });
};


// ========================================
// LOGIN
// ========================================

const login = (req, res) => {
    const { email, senha } = req.body;

    if (!email || !senha) {
        return res.status(400).json({
            erro: 'E-mail e senha são obrigatórios'
        });
    }

    usuarioModel.buscarPorEmail(email, (erro, resultados) => {
        if (erro) {
            return res.status(500).json({
                erro: 'Erro ao consultar o banco de dados'
            });
        }

        if (!resultados || resultados.length === 0) {
            return res.status(401).json({
                erro: 'E-mail ou senha inválidos'
            });
        }

        const usuario = resultados[0];
        let preferenciasAcessibilidade = null;
        try {
            preferenciasAcessibilidade = usuario.preferencias_acessibilidade
                ? JSON.parse(usuario.preferencias_acessibilidade)
                : null;
        } catch {
            preferenciasAcessibilidade = null;
        }

        bcrypt.compare(senha, usuario.senha, (erroComparacao, senhaCorreta) => {
            if (erroComparacao) {
                return res.status(500).json({
                    erro: 'Erro ao validar a senha'
                });
            }

            if (!senhaCorreta) {
                return res.status(401).json({
                    erro: 'E-mail ou senha inválidos'
                });
            }

            const dadosUsuario = {
                id: usuario.id,
                nome: usuario.nome,
                email: usuario.email,
        telefone: usuario.telefone,
        turma: usuario.turma || 'SEM_SEPARACAO',
        foto_perfil: usuario.foto_perfil || null,
                preferencias_acessibilidade: preferenciasAcessibilidade
            };

            const token = jwt.sign(
                dadosUsuario,
                JWT_SECRET,
                {
                    expiresIn: '1h'
                }
            );

            return res.status(200).json({
                mensagem: 'Autenticado com sucesso',
                token,
                usuario: dadosUsuario
            });
        });
    });
};


// ========================================
// ATUALIZAR O PRÓPRIO USUÁRIO
// ========================================

const atualizarUsuarios = (req, res) => {
    const id = Number(req.params.id);

    const {
        nome,
        email,
        telefone,
        turma,
        foto_perfil,
        preferencias_acessibilidade,
        senhaAtual,
        novaSenha
    } = req.body;

    // ----------------------------------------
    // Validação do ID recebido na URL
    // ----------------------------------------

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            erro: 'ID de usuário inválido'
        });
    }

    // ----------------------------------------
    // Impede alterar o perfil de outra pessoa
    // ----------------------------------------

    if (Number(req.user.id) !== id) {
        return res.status(403).json({
            erro: 'Você só pode atualizar os próprios dados'
        });
    }

    // ----------------------------------------
    // Verifica campos de texto enviados
    // ----------------------------------------

    if (
        nome !== undefined &&
        (typeof nome !== 'string' || nome.trim() === '')
    ) {
        return res.status(400).json({
            erro: 'O nome informado é inválido'
        });
    }

    if (
        email !== undefined &&
        (typeof email !== 'string' || email.trim() === '')
    ) {
        return res.status(400).json({
            erro: 'O e-mail informado é inválido'
        });
    }

    if (
        telefone !== undefined &&
        (typeof telefone !== 'string' || telefone.trim() === '')
    ) {
        return res.status(400).json({
            erro: 'O telefone informado é inválido'
        });
    }

    if (turma !== undefined && !['A', 'B', 'SEM_SEPARACAO'].includes(turma)) {
        return res.status(400).json({
            erro: 'A turma deve ser A, B ou SEM_SEPARACAO'
        });
    }

    if (
        foto_perfil !== undefined &&
        foto_perfil !== null &&
        foto_perfil !== '' &&
        (typeof foto_perfil !== 'string' || !/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(foto_perfil) || foto_perfil.length > 1500000)
    ) {
        return res.status(400).json({ erro: 'A foto deve ser PNG, JPG ou WEBP e ter tamanho reduzido' });
    }

    if (preferencias_acessibilidade !== undefined &&
        (preferencias_acessibilidade !== null && (typeof preferencias_acessibilidade !== 'object' || Array.isArray(preferencias_acessibilidade)))) {
        return res.status(400).json({ erro: 'As preferências de acessibilidade são inválidas' });
    }

    // ----------------------------------------
    // Verifica se a troca de senha foi enviada
    // corretamente
    // ----------------------------------------

    const informouSenhaAtual = senhaAtual !== undefined;
    const informouNovaSenha = novaSenha !== undefined;

    if (informouSenhaAtual !== informouNovaSenha) {
        return res.status(400).json({
            erro: 'Para alterar a senha, informe senhaAtual e novaSenha'
        });
    }

    if (
        informouSenhaAtual &&
        (typeof senhaAtual !== 'string' || senhaAtual.trim() === '')
    ) {
        return res.status(400).json({
            erro: 'A senha atual é obrigatória'
        });
    }

    if (
        informouNovaSenha &&
        (typeof novaSenha !== 'string' || novaSenha.trim() === '')
    ) {
        return res.status(400).json({
            erro: 'A nova senha é obrigatória'
        });
    }

    if (
        informouNovaSenha &&
        novaSenha.length < 6
    ) {
        return res.status(400).json({
            erro: 'A nova senha deve possuir pelo menos 6 caracteres'
        });
    }

    // ----------------------------------------
    // Verifica se algum campo foi enviado
    // ----------------------------------------

    const possuiDadosDoPerfil =
        nome !== undefined ||
        email !== undefined ||
        telefone !== undefined ||
        turma !== undefined ||
        foto_perfil !== undefined;

    const possuiPreferencias = preferencias_acessibilidade !== undefined;

    const possuiDadosDaSenha =
        informouSenhaAtual && informouNovaSenha;

    if (!possuiDadosDoPerfil && !possuiPreferencias && !possuiDadosDaSenha) {
        return res.status(400).json({
            erro: 'Informe pelo menos um dado para atualizar'
        });
    }

    // ----------------------------------------
    // Padroniza os dados que serão verificados
    // ----------------------------------------

    const nomeTratado =
        nome !== undefined ? nome.trim() : undefined;

    const emailTratado =
        email !== undefined ? email.trim().toLowerCase() : undefined;

    const telefoneTratado =
        telefone !== undefined ? telefone.trim() : undefined;

    // ----------------------------------------
    // Verifica duplicidade de e-mail ou telefone
    // ----------------------------------------

    usuarioModel.buscarPorEmailOuTelefoneIgnorandoId(
        emailTratado,
        telefoneTratado,
        id,
        (erroBusca, resultadoBusca) => {
            if (erroBusca && erroBusca.code !== 'NO_SEARCH_FIELDS') {
                return res.status(500).json({
                    erro: 'Erro ao verificar e-mail e telefone'
                });
            }

            if (
                resultadoBusca &&
                resultadoBusca.length > 0
            ) {
                const usuarioExistente = resultadoBusca[0];

                if (
                    emailTratado !== undefined &&
                    usuarioExistente.email === emailTratado
                ) {
                    return res.status(409).json({
                        erro: 'Esse e-mail já está em uso por outro usuário'
                    });
                }

                if (
                    telefoneTratado !== undefined &&
                    usuarioExistente.telefone === telefoneTratado
                ) {
                    return res.status(409).json({
                        erro: 'Esse telefone já está em uso por outro usuário'
                    });
                }

                return res.status(409).json({
                    erro: 'E-mail ou telefone já está em uso por outro usuário'
                });
            }

            // ----------------------------------------
            // Função que efetivamente executa a alteração
            // ----------------------------------------

            const executarAtualizacao = (senhaCriptografada) => {
                const dadosParaAtualizar = {};

                if (nomeTratado !== undefined) {
                    dadosParaAtualizar.nome = nomeTratado;
                }

                if (emailTratado !== undefined) {
                    dadosParaAtualizar.email = emailTratado;
                }

                if (telefoneTratado !== undefined) {
                    dadosParaAtualizar.telefone = telefoneTratado;
                }

                if (turma !== undefined) {
                    dadosParaAtualizar.turma = turma;
                }

                if (foto_perfil !== undefined) {
                    dadosParaAtualizar.foto_perfil = foto_perfil || null;
                }

                if (preferencias_acessibilidade !== undefined) {
                    dadosParaAtualizar.preferencias_acessibilidade = preferencias_acessibilidade === null
                        ? null
                        : JSON.stringify(preferencias_acessibilidade);
                }

                if (senhaCriptografada !== undefined) {
                    dadosParaAtualizar.senha = senhaCriptografada;
                }

                usuarioModel.atualizarUsuarios(
                    id,
                    dadosParaAtualizar,
                    (erroAtualizacao, resultadoAtualizacao) => {
                        if (erroAtualizacao) {
                            if (erroAtualizacao.code === 'ER_DUP_ENTRY') {
                                return res.status(409).json({
                                    erro: 'E-mail ou telefone já está em uso'
                                });
                            }

                            if (erroAtualizacao.code === 'NO_FIELDS') {
                                return res.status(400).json({
                                    erro: 'Nenhum dado foi enviado para atualização'
                                });
                            }

                            return res.status(500).json({
                                erro: 'Erro ao atualizar usuário'
                            });
                        }

                        if (
                            resultadoAtualizacao.affectedRows === 0
                        ) {
                            return res.status(404).json({
                                erro: 'Usuário não encontrado'
                            });
                        }

                        return res.status(200).json({
                            mensagem: 'Usuário atualizado com sucesso'
                        });
                    }
                );
            };

            // ----------------------------------------
            // Se não houver troca de senha, atualiza
            // somente os dados comuns do perfil
            // ----------------------------------------

            if (!possuiDadosDaSenha) {
                return executarAtualizacao();
            }

   usuarioModel.buscarPorId(id, (erroUsuario, resultadosUsuario) => {
                if (erroUsuario) {
                    return res.status(500).json({
                        erro: 'Erro ao consultar o usuário'
                    });
                }

                if (
                    !resultadosUsuario ||
                    resultadosUsuario.length === 0
                ) {
                    return res.status(404).json({
                        erro: 'Usuário não encontrado'
                    });
                }

                const usuario = resultadosUsuario[0];

                bcrypt.compare(
                    senhaAtual,
                    usuario.senha,
                    (erroComparacao, senhaAtualCorreta) => {
                        if (erroComparacao) {
                            return res.status(500).json({
                                erro: 'Erro ao validar a senha atual'
                            });
                        }

                        if (!senhaAtualCorreta) {
                            return res.status(401).json({
                                erro: 'A senha atual está incorreta'
                            });
                        }

                        bcrypt.hash(
                            novaSenha,
                            10,
                            (erroHash, senhaCriptografada) => {
                                if (erroHash) {
                                    return res.status(500).json({
                                        erro: 'Erro ao criptografar a nova senha'
                                    });
                                }

                                executarAtualizacao(senhaCriptografada);
                            }
                        );
                    }
                );
            });
        }
    );
};

module.exports = {
    listarUsuarios,
    login,
    atualizarUsuarios
}

// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

// Biblioteca usada para criar o token específico do representante.
const jwt = require('jsonwebtoken');
const classesModel = require('../model/classesModel');
const pontuacaoService = require('../service/pontuacaoService');
const { JWT_SECRET } = require('../middleware/authMiddleware');

// Recebe os dados da nova turma e solicita sua criação ao model.
const criarClasse = (req, res) => {
    const { nome_curso, sigla_curso, serie, codigo_acesso } = req.body;

    if (!nome_curso || !sigla_curso || !serie || !codigo_acesso) {
        return res.status(400).json({
            erro: 'nome_curso, sigla_curso, serie e codigo_acesso são obrigatórios'
        });
    }

    classesModel.verificarCodigoAcesso(codigo_acesso, (erroBusca, existente) => {
        if (erroBusca) {
            console.error(erroBusca);
            return res.status(500).json({ erro: 'Erro ao verificar código da sala' });
        }

        if (existente.length > 0) {
            return res.status(409).json({ erro: 'Este código de sala já está cadastrado' });
        }

        classesModel.criarClasse(
            { nome_curso, sigla_curso, serie, codigo_acesso },
            (erroCriacao, resultado) => {
                if (erroCriacao) {
                    console.error(erroCriacao);
                    return res.status(500).json({ erro: 'Erro ao criar turma' });
                }

                return res.status(201).json({
                    mensagem: 'Turma criada com sucesso',
                    id_classe: resultado.insertId
                });
            }
        );
    });
};

// Confere o código da sala e registra o usuário como aluno ou representante.
const entrarNaClasse = (req, res) => {
    const { id_classe, codigo_sala } = req.body;
    const id_usuario = req.user && req.user.id;

    if (!id_usuario) {
        return res.status(401).json({ erro: 'Usuário não identificado no token' });
    }

    if (!Number.isInteger(Number(id_classe)) || Number(id_classe) <= 0) {
        return res.status(400).json({ erro: 'id_classe é obrigatório e deve ser válido' });
    }

    if (typeof codigo_sala !== 'string' || codigo_sala.trim() === '') {
        return res.status(400).json({ erro: 'codigo_sala é obrigatório' });
    }

    classesModel.entrarNaClasse(
        {
            id_usuario,
            id_classe: Number(id_classe),
            codigo_sala: codigo_sala.trim()
        },
        (erro, acesso) => {
            if (erro) {
                console.error(erro);
                return res.status(erro.codigoResposta || 500).json({
                    erro: erro.mensagemResposta || 'Erro ao entrar na turma'
                });
            }

            const resposta = {
                mensagem: acesso.tipo === 'REPRESENTANTE'
                    ? 'Entrada realizada como representante'
                    : 'Entrada realizada como aluno',
                acesso: {
                    id_classe: acesso.id_classe,
                    nome_curso: acesso.nome_curso,
                    sigla_curso: acesso.sigla_curso,
                    serie: acesso.serie,
                    tipo: acesso.tipo
                }
            };

            if (acesso.tipo === 'REPRESENTANTE') {
                resposta.token_representante = jwt.sign(
                    {
                        id: id_usuario,
                        tipo_acesso: 'REPRESENTANTE_MATERIAS',
                        id_classe: acesso.id_classe
                    },
                    JWT_SECRET,
                    { expiresIn: '8h' }
                );
            }

            pontuacaoService.registrarPontuacao(
                {
                    id_usuario,
                    id_classe: acesso.id_classe,
                    tipo_acao: 'ENTRADA_SALA',
                    id_referencia: acesso.id_classe,
                    pontos: pontuacaoService.PONTOS.ENTRADA_SALA
                },
                (erroPontuacao, resultadoPontuacao) => {
                    if (erroPontuacao) {
                        return res.status(500).json({
                            erro: 'Entrada realizada, mas houve erro ao registrar pontuação'
                        });
                    }

                    return res.status(200).json({
                        ...resposta,
                        pontos_ganhos: resultadoPontuacao.novoEvento
                            ? pontuacaoService.PONTOS.ENTRADA_SALA
                            : 0
                    });
                }
            );
        }
    );
};

// Retorna todas as turmas para o usuário escolher no sistema.
const listarClasses = (req, res) => {
    classesModel.listarClasses((erro, resultados) => {
        if (erro) {
            console.error(erro);
            return res.status(500).json({ erro: 'Erro ao listar turmas' });
        }

        return res.status(200).json(resultados || []);
    });
};

// Lista os alunos da turma, incluindo quem possui função de representante.
const listarAlunos = (req, res) => {
    const { id_classe } = req.params;
    const id_usuario = req.user && req.user.id;

    if (!Number.isInteger(Number(id_classe)) || Number(id_classe) <= 0) {
        return res.status(400).json({ erro: 'id_classe deve ser válido' });
    }

    classesModel.checarAluno(id_usuario, Number(id_classe), (erroMembro, membro) => {
        if (erroMembro) {
            console.error(erroMembro);
            return res.status(500).json({ erro: 'Erro ao verificar vínculo com a turma' });
        }

        if (!membro || membro.length === 0) {
            return res.status(403).json({ erro: 'Você não pertence a esta turma' });
        }

        classesModel.listarAlunos(Number(id_classe), (erroLista, alunos) => {
            if (erroLista) {
                console.error(erroLista);
                return res.status(500).json({ erro: 'Erro ao listar membros da turma' });
            }

            return res.status(200).json(alunos || []);
        });
    });
};

// Gera outro token para um representante que já está autorizado na turma.
const renovarTokenRepresentante = (req, res) => {
    const { id_classe } = req.params;
    const id_usuario = req.user && req.user.id;

    if (!Number.isInteger(Number(id_classe)) || Number(id_classe) <= 0) {
        return res.status(400).json({ erro: 'id_classe deve ser válido' });
    }

    classesModel.checarRepresentante(id_usuario, Number(id_classe), (erro, resultado) => {
        if (erro) {
            console.error(erro);
            return res.status(500).json({ erro: 'Erro ao verificar representante' });
        }

        if (!resultado || resultado.length === 0) {
            return res.status(403).json({ erro: 'Você não é representante desta turma' });
        }

        const token_representante = jwt.sign(
            {
                id: id_usuario,
                tipo_acesso: 'REPRESENTANTE_MATERIAS',
                id_classe: Number(id_classe)
            },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        return res.status(200).json({
            mensagem: 'Token de representante renovado com sucesso',
            token_representante
        });
    });
};

// Mantém um nome alternativo para compatibilidade com chamadas antigas.
const verificarRepresentante = renovarTokenRepresentante;

const sairDaClasse = (req, res) => {
    const id_classe = Number(req.params.id_classe);
    if (!Number.isInteger(id_classe) || id_classe <= 0) {
        return res.status(400).json({ erro: 'id_classe deve ser válido' });
    }
    classesModel.sairDaClasse(req.user.id, id_classe, (erro, resultado) => {
        if (erro) return res.status(500).json({ erro: 'Erro ao sair da sala' });
        if (!resultado.affectedRows) return res.status(404).json({ erro: 'Você não está vinculado a esta sala' });
        return res.status(200).json({ mensagem: 'Você saiu da sala com sucesso' });
    });
};

module.exports = {
    criarClasse,
    entrarNaClasse,
    listarClasses,
    listarAlunos,
    renovarTokenRepresentante,
    verificarRepresentante,
    sairDaClasse
};

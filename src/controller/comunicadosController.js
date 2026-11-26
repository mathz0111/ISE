// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const comunicadoModel = require('../model/comunicadosModel');
const pontuacaoService = require('../service/pontuacaoService');

// Validação padrão de campos vazios.
const campoVazio = (valor) => (
    valor === undefined ||
    valor === null ||
    typeof valor !== 'string' ||
    valor.trim() === ''
);

const dataFuturaValida = (valor) => {
    if (typeof valor !== 'string' || valor.trim() === '') return false;
    const data = new Date(valor);
    return !Number.isNaN(data.getTime()) && data.getTime() > Date.now();
};

const validarTurmaAlvo = (valor) => ['A', 'B', 'AMBAS'].includes(valor);

const formatarDataParaMySQL = (valor) => {
    const data = new Date(valor);
    const doisDigitos = (numero) => String(numero).padStart(2, '0');
    return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())} ` +
        `${doisDigitos(data.getHours())}:${doisDigitos(data.getMinutes())}:${doisDigitos(data.getSeconds())}`;
};

// Cria comunicados somente para representantes da sala.
const criarComunicado = (req, res) => {
    let { titulo, descricao, assunto, id_classe, data_limite_visualizacao, data_evento, turma_alvo = 'AMBAS' } = req.body;
    const id_representante = req.user.id;
    const idClasseNumerico = Number(id_classe);

    if (
        campoVazio(titulo) ||
        campoVazio(descricao) ||
        campoVazio(assunto) ||
        !dataFuturaValida(data_limite_visualizacao) ||
        !validarTurmaAlvo(turma_alvo) ||
        (data_evento !== undefined && data_evento !== null && data_evento !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(data_evento)) ||
        !Number.isInteger(idClasseNumerico) ||
        idClasseNumerico <= 0
    ) {
        return res.status(400).json({
            erro: 'Título, descrição, assunto e turma são obrigatórios e válidos'
        });
    }

    titulo = titulo.trim();
    descricao = descricao.trim();
    assunto = assunto.trim();

    // Checa se é representante antes de criar o comunicado.
    comunicadoModel.checarRepresentante(
        id_representante,
        idClasseNumerico,
        (erroPermissao, resultados) => {
            if (erroPermissao) {
                return res.status(500).json({
                    erro: 'Erro ao validar permissões'
                });
            }

            if (!resultados || resultados.length === 0) {
                return res.status(403).json({
                    erro: 'Você não é representante desta turma'
                });
            }

            const dadosComunicado = {
                titulo,
                descricao,
                assunto,
                data_limite_visualizacao: formatarDataParaMySQL(data_limite_visualizacao),
                data_evento: data_evento || null,
                turma_alvo,
                id_classe: idClasseNumerico
            };

            comunicadoModel.criarComunicado(
                dadosComunicado,
                id_representante,
                (erroCriacao, resultadoCriacao) => {
                    if (erroCriacao) {
                        return res.status(500).json({
                            erro: 'Erro ao salvar o comunicado no banco'
                        });
                    }

                    return res.status(201).json({
                        mensagem: 'Comunicado postado com sucesso',
                        id_comunicado: resultadoCriacao.insertId
                    });
                }
            );
        }
    );
};

// Lista comunicados da sala, com filtros opcionais por assunto e título.
const listarComunicados = (req, res) => {
    const { id_classe, assunto, titulo } = req.query;
    const id_usuario = req.user.id;
    const idClasseNumerico = Number(id_classe);

    if (!Number.isInteger(idClasseNumerico) || idClasseNumerico <= 0) {
        return res.status(400).json({ erro: 'O ID da sala é inválido' });
    }

    // Validação de acesso à sala.
    comunicadoModel.checarAcessoClasse(
        id_usuario,
        idClasseNumerico,
        (erroAcesso, resultadoAcesso) => {
            if (erroAcesso) {
                return res.status(500).json({
                    erro: 'Erro ao verificar acesso à turma'
                });
            }

            if (!resultadoAcesso || resultadoAcesso.length === 0) {
                return res.status(403).json({
                    erro: 'Você não pertence a esta turma'
                });
            }

            comunicadoModel.checarRepresentante(id_usuario, idClasseNumerico, (erroRep, representante) => {
                if (erroRep) return res.status(500).json({ erro: 'Erro ao verificar perfil da sala' });
                const listar = (turma, todas) => comunicadoModel.listarComunicados(
                    idClasseNumerico, id_usuario, { assunto, titulo }, turma, todas,
                    (erroLista, comunicados) => {
                        if (erroLista) return res.status(500).json({ erro: 'Erro ao listar comunicados' });
                        return res.status(200).json(comunicados);
                    }
                );
                if (representante && representante.length > 0) return listar('SEM_SEPARACAO', true);
                comunicadoModel.buscarTurmaUsuario(id_usuario, (erroTurma, usuarios) => {
                    if (erroTurma) return res.status(500).json({ erro: 'Erro ao buscar turma do usuário' });
                    listar(usuarios?.[0]?.turma || 'SEM_SEPARACAO', false);
                });
            });
        }
    );
};

// Busca um comunicado específico pelo ID.
const buscarComunicadoPorId = (req, res) => {
    const id = Number(req.params.id);
    const id_usuario = req.user.id;

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ erro: 'O ID do comunicado é inválido' });
    }

    comunicadoModel.buscarComunicadoPorId(id, (erroBusca, resultados) => {
        if (erroBusca) {
            return res.status(500).json({ erro: 'Erro ao buscar comunicado' });
        }

        if (!resultados || resultados.length === 0) {
            return res.status(404).json({ erro: 'Comunicado não encontrado' });
        }

        const comunicado = resultados[0];

        comunicadoModel.checarAcessoComunicado(
            id,
            id_usuario,
            (erroAcesso, resultadoAcesso) => {
                if (erroAcesso) {
                    return res.status(500).json({
                        erro: 'Erro ao verificar acesso à turma'
                    });
                }

                if (!resultadoAcesso || resultadoAcesso.length === 0) {
                    return res.status(403).json({
                        erro: 'Você não pertence a esta turma'
                    });
                }

                return res.status(200).json(comunicado);
            }
        );
    });
};

// Verifica existência e permissão antes de alterar ou excluir.
const verificarRepresentanteDoComunicado = (idComunicado, idUsuario, callback) => {
    comunicadoModel.buscarComunicadoPorId(
        idComunicado,
        (erroBusca, resultados) => {
            if (erroBusca) return callback(erroBusca);

            if (!resultados || resultados.length === 0) {
                const erro = new Error('Comunicado não encontrado');
                erro.code = 'NOT_FOUND';
                return callback(erro);
            }

            const comunicado = resultados[0];

            comunicadoModel.checarRepresentante(
                idUsuario,
                comunicado.id_classe,
                (erroPermissao, resultadoPermissao) => {
                    if (erroPermissao) return callback(erroPermissao);

                    if (!resultadoPermissao || resultadoPermissao.length === 0) {
                        const erro = new Error('Usuário não é representante da turma');
                        erro.code = 'FORBIDDEN';
                        return callback(erro);
                    }

                    callback(null, comunicado);
                }
            );
        }
    );
};

// PATCH atualiza somente os campos enviados.
const atualizarComunicado = (req, res) => {
    const id = Number(req.params.id);
    const { titulo, descricao, assunto, data_limite_visualizacao, data_evento, turma_alvo } = req.body;
    const id_usuario = req.user.id;

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ erro: 'O ID do comunicado é inválido' });
    }

    if (
        titulo === undefined &&
        descricao === undefined &&
        assunto === undefined &&
        data_limite_visualizacao === undefined &&
        data_evento === undefined &&
        turma_alvo === undefined
    ) {
        return res.status(400).json({ erro: 'Envie pelo menos um campo para atualizar' });
    }

    if (titulo !== undefined && campoVazio(titulo)) {
        return res.status(400).json({ erro: 'O título não pode ficar vazio' });
    }

    if (descricao !== undefined && campoVazio(descricao)) {
        return res.status(400).json({ erro: 'A descrição não pode ficar vazia' });
    }

    if (assunto !== undefined && campoVazio(assunto)) {
        return res.status(400).json({ erro: 'O assunto não pode ficar vazio' });
    }

    if (turma_alvo !== undefined && !validarTurmaAlvo(turma_alvo)) {
        return res.status(400).json({ erro: 'O destino deve ser Turma A, Turma B ou Ambas as turmas' });
    }

    if (data_limite_visualizacao !== undefined && !dataFuturaValida(data_limite_visualizacao)) {
        return res.status(400).json({ erro: 'O prazo deve ser uma data futura válida' });
    }

    const dados = {};
    if (data_evento !== undefined && data_evento !== null && data_evento !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(data_evento)) return res.status(400).json({ erro: 'A data do comunicado deve ser válida' });
    if (data_evento !== undefined) dados.data_evento = data_evento || null;
    if (turma_alvo !== undefined) dados.turma_alvo = turma_alvo;
    if (titulo !== undefined) dados.titulo = titulo.trim();
    if (descricao !== undefined) dados.descricao = descricao.trim();
    if (assunto !== undefined) dados.assunto = assunto.trim();
    if (data_limite_visualizacao !== undefined) {
        dados.data_limite_visualizacao = formatarDataParaMySQL(data_limite_visualizacao);
    }

    verificarRepresentanteDoComunicado(id, id_usuario, (erroPermissao, comunicado) => {
        if (erroPermissao) {
            if (erroPermissao.code === 'NOT_FOUND') {
                return res.status(404).json({ erro: 'Comunicado não encontrado' });
            }

            if (erroPermissao.code === 'FORBIDDEN') {
                return res.status(403).json({ erro: 'Você não é representante desta turma' });
            }

            return res.status(500).json({ erro: 'Erro ao verificar permissão' });
        }

        comunicadoModel.atualizarComunicado(
            comunicado.id,
            dados,
            (erroAtualizacao, resultadoAtualizacao) => {
                if (erroAtualizacao) {
                    return res.status(500).json({ erro: 'Erro ao atualizar comunicado' });
                }

                if (resultadoAtualizacao.affectedRows === 0) {
                    return res.status(404).json({ erro: 'Comunicado não encontrado' });
                }

                return res.status(200).json({ mensagem: 'Comunicado atualizado com sucesso' });
            }
        );
    });
};

// PUT substitui os campos principais do comunicado.
const substituirComunicado = (req, res) => {
    const id = Number(req.params.id);
    const { titulo, descricao, assunto, data_limite_visualizacao, data_evento, turma_alvo = 'AMBAS' } = req.body;
    const id_usuario = req.user.id;

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ erro: 'O ID do comunicado é inválido' });
    }

    if (
        campoVazio(titulo) || campoVazio(descricao) || campoVazio(assunto) ||
        !validarTurmaAlvo(turma_alvo) ||
        !dataFuturaValida(data_limite_visualizacao) ||
        (data_evento !== undefined && data_evento !== null && data_evento !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(data_evento))
    ) {
        return res.status(400).json({
            erro: 'Título, descrição, assunto e prazo futuro são obrigatórios'
        });
    }

    const dados = {
        titulo: titulo.trim(),
        descricao: descricao.trim(),
        assunto: assunto.trim(),
        data_limite_visualizacao: formatarDataParaMySQL(data_limite_visualizacao),
        data_evento: data_evento || null,
        turma_alvo
    };

    verificarRepresentanteDoComunicado(id, id_usuario, (erroPermissao, comunicado) => {
        if (erroPermissao) {
            if (erroPermissao.code === 'NOT_FOUND') {
                return res.status(404).json({ erro: 'Comunicado não encontrado' });
            }

            if (erroPermissao.code === 'FORBIDDEN') {
                return res.status(403).json({ erro: 'Você não é representante desta turma' });
            }

            return res.status(500).json({ erro: 'Erro ao verificar permissão' });
        }

        comunicadoModel.atualizarComunicado(
            comunicado.id,
            dados,
            (erroAtualizacao, resultadoAtualizacao) => {
                if (erroAtualizacao) {
                    return res.status(500).json({ erro: 'Erro ao substituir comunicado' });
                }

                if (resultadoAtualizacao.affectedRows === 0) {
                    return res.status(404).json({ erro: 'Comunicado não encontrado' });
                }

                return res.status(200).json({ mensagem: 'Comunicado substituído com sucesso' });
            }
        );
    });
};

// Exclusão lógica do comunicado.
const excluirComunicado = (req, res) => {
    const id = Number(req.params.id);
    const id_usuario = req.user.id;

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ erro: 'O ID do comunicado é inválido' });
    }

    verificarRepresentanteDoComunicado(id, id_usuario, (erroPermissao, comunicado) => {
        if (erroPermissao) {
            if (erroPermissao.code === 'NOT_FOUND') {
                return res.status(404).json({ erro: 'Comunicado não encontrado' });
            }

            if (erroPermissao.code === 'FORBIDDEN') {
                return res.status(403).json({ erro: 'Você não é representante desta turma' });
            }

            return res.status(500).json({ erro: 'Erro ao verificar permissão' });
        }

        comunicadoModel.excluirComunicado(
            comunicado.id,
            (erroExclusao, resultadoExclusao) => {
                if (erroExclusao) {
                    return res.status(500).json({ erro: 'Erro ao excluir comunicado' });
                }

                if (resultadoExclusao.affectedRows === 0) {
                    return res.status(404).json({ erro: 'Comunicado não encontrado' });
                }

                return res.status(200).json({
                    mensagem: 'Comunicado excluído logicamente com sucesso'
                });
            }
        );
    });
};

// Marca o comunicado como visto e concede um ponto somente uma vez.
const marcarComunicadoComoVisto = (req, res) => {
    const id_comunicado = Number(req.params.id);
    const id_usuario = req.user.id;

    if (!Number.isInteger(id_comunicado) || id_comunicado <= 0) {
        return res.status(400).json({ erro: 'O ID do comunicado é inválido' });
    }

    comunicadoModel.buscarComunicadoPorId(
        id_comunicado,
        (erroBusca, resultados) => {
            if (erroBusca) {
                return res.status(500).json({ erro: 'Erro ao buscar comunicado' });
            }

            if (!resultados || resultados.length === 0) {
                return res.status(404).json({ erro: 'Comunicado não encontrado' });
            }

            const comunicado = resultados[0];

            comunicadoModel.checarAcessoComunicado(
                id_comunicado,
                id_usuario,
                (erroAcesso, resultadoAcesso) => {
                    if (erroAcesso) {
                        return res.status(500).json({ erro: 'Erro ao verificar acesso à sala' });
                    }

                    if (!resultadoAcesso || resultadoAcesso.length === 0) {
                        return res.status(403).json({ erro: 'Você não pertence a esta sala' });
                    }

                    comunicadoModel.marcarComoVisto(
                        id_comunicado,
                        id_usuario,
                        (erroVisualizacao, resultadoVisualizacao) => {
                            if (erroVisualizacao) {
                                if (erroVisualizacao.code === 'EXPIRED') {
                                    return res.status(410).json({
                                        erro: 'O prazo para marcar este comunicado terminou'
                                    });
                                }

                                if (erroVisualizacao.code === 'ALREADY_VIEWED') {
                                    return res.status(409).json({
                                        erro: 'Este comunicado já foi marcado como visto'
                                    });
                                }

                                return res.status(500).json({
                                    erro: 'Erro ao registrar visualização'
                                });
                            }

                            if (!resultadoVisualizacao.novo) {
                                return res.status(200).json({
                                    mensagem: 'Este comunicado já foi marcado como visto',
                                    ja_visto: true,
                                    pontos_ganhos: 0
                                });
                            }

                            pontuacaoService.registrarPontuacao(
                                {
                                    id_usuario,
                                    id_classe: resultadoVisualizacao.id_classe,
                                    tipo_acao: 'COMUNICADO_VISTO',
                                    id_referencia: id_comunicado,
                                    pontos: pontuacaoService.PONTOS.COMUNICADO_VISTO
                                },
                                (erroPontuacao) => {
                                    if (erroPontuacao) {
                                        return res.status(500).json({
                                            erro: 'Visualização registrada, mas houve erro ao registrar pontuação'
                                        });
                                    }

                                    return res.status(200).json({
                                        mensagem: 'Comunicado marcado como visto',
                                        pontos_ganhos: pontuacaoService.PONTOS.COMUNICADO_VISTO
                                    });
                                }
                            );
                        }
                    );
                }
            );
        }
    );
};

// Permite que somente representantes da sala consultem quem viu o comunicado.
const listarStatusVisualizacao = (req, res) => {
    const id_comunicado = Number(req.params.id);
    if (!Number.isInteger(id_comunicado) || id_comunicado <= 0) {
        return res.status(400).json({ erro: 'O ID do comunicado é inválido' });
    }

    comunicadoModel.checarRepresentanteNoComunicado(id_comunicado, req.user.id, (erroPermissao, acesso) => {
        if (erroPermissao) return res.status(500).json({ erro: 'Erro ao verificar permissão de representante' });
        if (!acesso?.length) return res.status(403).json({ erro: 'Apenas representantes podem consultar o status de visualização' });

        comunicadoModel.listarStatusVisualizacao(id_comunicado, req.user.id, (erro, participantes) => {
            if (erro) return res.status(500).json({ erro: 'Erro ao consultar status de visualização' });
            if (!participantes?.length) return res.status(404).json({ erro: 'Comunicado não encontrado ou sem acesso à sala' });
            return res.status(200).json({
                vistos: participantes.filter((item) => Number(item.visto) === 1),
                nao_vistos: participantes.filter((item) => Number(item.visto) !== 1)
            });
        });
    });
};

module.exports = {
    criarComunicado,
    listarComunicados,
    buscarComunicadoPorId,
    atualizarComunicado,
    substituirComunicado,
    excluirComunicado,
    marcarComunicadoComoVisto,
    listarStatusVisualizacao
};

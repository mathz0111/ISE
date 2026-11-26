// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const enqueteModel = require('../model/enquetesModel');
const pontuacaoService = require('../service/pontuacaoService');

const validarId = (valor) => {
    const numero = Number(valor);
    return Number.isInteger(numero) && numero > 0;
};

const validarTexto = (valor) => (
    typeof valor === 'string' && valor.trim() !== ''
);

const normalizarOpcoes = (opcoes) => {
    if (!Array.isArray(opcoes)) return null;

    const tratadas = opcoes.map((opcao) => (
        typeof opcao === 'string' ? opcao.trim() : ''
    ));

    if (tratadas.some((opcao) => opcao === '')) return null;
    if (tratadas.length < 2) return null;
    if (new Set(tratadas.map((opcao) => opcao.toLowerCase())).size !== tratadas.length) {
        return null;
    }

    return tratadas;
};

const validarDataFim = (dataFim) => {
    if (typeof dataFim !== 'string' || dataFim.trim() === '') return false;

    const data = new Date(dataFim);
    return !Number.isNaN(data.getTime()) && data.getTime() > Date.now();
};

const formatarDataParaMySQL = (dataFim) => {
    const data = new Date(dataFim);
    const doisDigitos = (valor) => String(valor).padStart(2, '0');

    return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())} ` +
        `${doisDigitos(data.getHours())}:${doisDigitos(data.getMinutes())}:${doisDigitos(data.getSeconds())}`;
};

// Agrupa as linhas da consulta em enquetes com um array de opções.
const agruparEnquetes = (linhas) => {
    const mapa = new Map();

    linhas.forEach((linha) => {
        if (!mapa.has(linha.id)) {
            mapa.set(linha.id, {
                id: linha.id,
                pergunta: linha.pergunta,
                data_fim: linha.data_fim,
                permite_multiplas: Boolean(linha.permite_multiplas),
                status: linha.status,
                id_classe: linha.id_classe,
                opcoes: []
            });
        }

        if (linha.id_opcao !== null) {
            mapa.get(linha.id).opcoes.push({
                id: linha.id_opcao,
                descricao: linha.descricao_opcao,
                ordem: linha.ordem,
                votos: Number(linha.votos || 0),
                votantes: linha.votantes ? linha.votantes.split('||') : []
            });
        }
    });

    return Array.from(mapa.values());
};

// Cria uma enquete somente para representante da sala escolhida.
const iniciarEnquete = (req, res) => {
    const {
        pergunta,
        data_fim,
        id_classe,
        permite_multiplas,
        opcoes
    } = req.body;

    const id_representante = req.user.id;
    const idClasseNumerico = Number(id_classe);
    const opcoesTratadas = normalizarOpcoes(opcoes);

    if (!validarTexto(pergunta)) {
        return res.status(400).json({
            erro: 'A pergunta da enquete é obrigatória'
        });
    }

    if (!validarId(idClasseNumerico)) {
        return res.status(400).json({
            erro: 'O ID da sala é inválido'
        });
    }

    if (!validarDataFim(data_fim)) {
        return res.status(400).json({
            erro: 'A data de encerramento deve ser válida e futura'
        });
    }

    if (typeof permite_multiplas !== 'boolean') {
        return res.status(400).json({
            erro: 'Informe se a enquete permite múltiplas opções'
        });
    }

    if (!opcoesTratadas) {
        return res.status(400).json({
            erro: 'Informe pelo menos duas opções diferentes'
        });
    }

    enqueteModel.checarRepresentante(
        id_representante,
        idClasseNumerico,
        (erroPermissao, resultadoPermissao) => {
            if (erroPermissao) {
                return res.status(500).json({
                    erro: 'Erro ao verificar permissão de representante'
                });
            }

            if (!resultadoPermissao || resultadoPermissao.length === 0) {
                return res.status(403).json({
                    erro: 'Você não é representante desta sala'
                });
            }

            enqueteModel.criarEnquete(
                {
                    pergunta: pergunta.trim(),
                    data_fim: formatarDataParaMySQL(data_fim),
                    permite_multiplas,
                    id_classe: idClasseNumerico,
                    id_representante,
                    opcoes: opcoesTratadas
                },
                (erroCriacao, resultadoCriacao) => {
                    if (erroCriacao) {
                        return res.status(500).json({
                            erro: 'Erro ao criar enquete'
                        });
                    }

                    return res.status(201).json({
                        mensagem: 'Enquete criada com sucesso',
                        id: resultadoCriacao.id_enquete
                    });
                }
            );
        }
    );
};

// Lista enquetes somente para usuários vinculados à sala.
const mostrarEnquetes = (req, res) => {
    const id_classe = Number(req.query.id_classe);
    const id_usuario = req.user.id;

    if (!validarId(id_classe)) {
        return res.status(400).json({
            erro: 'O parâmetro id_classe é obrigatório e deve ser válido'
        });
    }

    enqueteModel.checarAcessoClasse(
        id_usuario,
        id_classe,
        (erroAcesso, resultadoAcesso) => {
            if (erroAcesso) {
                return res.status(500).json({
                    erro: 'Erro ao verificar acesso à sala'
                });
            }

            if (!resultadoAcesso || resultadoAcesso.length === 0) {
                return res.status(403).json({
                    erro: 'Você não pertence a esta sala'
                });
            }

            enqueteModel.listarEnquetes(
                id_classe,
                (erroLista, linhas) => {
                    if (erroLista) {
                        return res.status(500).json({
                            erro: 'Erro ao buscar enquetes'
                        });
                    }

                    return res.status(200).json(agruparEnquetes(linhas));
                }
            );
        }
    );
};

// Registra uma opção ou várias, conforme a configuração da enquete.
const votarEnquete = (req, res) => {
    const id_enquete = Number(req.params.id);
    const id_usuario = req.user.id;
    const { id_opcao, id_opcoes } = req.body;

    if (!validarId(id_enquete)) {
        return res.status(400).json({ erro: 'O ID da enquete é inválido' });
    }

    let opcoesRecebidas = id_opcoes;

    if (id_opcao !== undefined && opcoesRecebidas === undefined) {
        opcoesRecebidas = [id_opcao];
    }

    if (!Array.isArray(opcoesRecebidas) || opcoesRecebidas.length === 0) {
        return res.status(400).json({
            erro: 'Informe uma ou mais opções para votar'
        });
    }

    const idOpcoes = opcoesRecebidas.map(Number);

    if (
        idOpcoes.some((opcao) => !validarId(opcao)) ||
        new Set(idOpcoes).size !== idOpcoes.length
    ) {
        return res.status(400).json({
            erro: 'As opções informadas são inválidas ou repetidas'
        });
    }

    enqueteModel.buscarEnqueteComOpcoes(
        id_enquete,
        idOpcoes,
        (erroBusca, resultados) => {
            if (erroBusca) {
                return res.status(500).json({
                    erro: 'Erro ao verificar a enquete e as opções'
                });
            }

            if (!resultados || resultados.length !== idOpcoes.length) {
                return res.status(400).json({
                    erro: 'Uma ou mais opções não pertencem a esta enquete'
                });
            }

            const enquete = resultados[0];

            if (enquete.status !== 'Aberta' || new Date(enquete.data_fim).getTime() <= Date.now()) {
                return res.status(400).json({
                    erro: 'Esta enquete está encerrada'
                });
            }

            if (!enquete.permite_multiplas && idOpcoes.length !== 1) {
                return res.status(400).json({
                    erro: 'Esta enquete permite apenas uma opção'
                });
            }

            enqueteModel.checarAcessoClasse(
                id_usuario,
                enquete.id_classe,
                (erroAcesso, resultadoAcesso) => {
                    if (erroAcesso) {
                        return res.status(500).json({
                            erro: 'Erro ao verificar acesso à sala'
                        });
                    }

                    if (!resultadoAcesso || resultadoAcesso.length === 0) {
                        return res.status(403).json({
                            erro: 'Você não pertence a esta sala'
                        });
                    }

                    enqueteModel.verificarVotoExistente(
                        id_usuario,
                        id_enquete,
                        (erroVoto, votosExistentes) => {
                            if (erroVoto) {
                                return res.status(500).json({
                                    erro: 'Erro ao verificar voto existente'
                                });
                            }

                            const jaVotou = Boolean(votosExistentes && votosExistentes.length > 0);
                            const salvarVoto = jaVotou ? enqueteModel.substituirVoto : enqueteModel.votar;
                            salvarVoto(
                                id_usuario,
                                id_enquete,
                                idOpcoes,
                                (erroVotacao) => {
                                    if (erroVotacao) {
                                        if (erroVotacao.code === 'ER_DUP_ENTRY') {
                                            return res.status(409).json({
                                                erro: 'Você já votou nesta enquete'
                                            });
                                        }

                                        return res.status(500).json({
                                            erro: 'Erro ao registrar voto'
                                        });
                                    }

                                    if (jaVotou) {
                                        return res.status(200).json({ mensagem: 'Voto atualizado com sucesso', pontos_ganhos: 0 });
                                    }

                                    pontuacaoService.registrarPontuacao(
                                        {
                                            id_usuario,
                                            id_classe: enquete.id_classe,
                                            tipo_acao: 'ENQUETE_RESPONDIDA',
                                            id_referencia: id_enquete,
                                            pontos: pontuacaoService.PONTOS.ENQUETE_RESPONDIDA
                                        },
                                        (erroPontuacao) => {
                                            if (erroPontuacao) {
                                                return res.status(500).json({
                                                    erro: 'Voto registrado, mas houve erro ao registrar pontuação'
                                                });
                                            }

                                            return res.status(201).json({
                                                mensagem: 'Voto registrado com sucesso',
                                                pontos_ganhos: pontuacaoService.PONTOS.ENQUETE_RESPONDIDA
                                            });
                                        }
                                    );
                                }
                            );
                        }
                    );
                }
            );
        }
    );
};

const excluirEnquete = (req, res) => {
    const id = Number(req.params.id);
    const id_classe = Number(req.body.id_classe || req.query.id_classe);
    if (!validarId(id) || !validarId(id_classe)) {
        return res.status(400).json({ erro: 'O ID da enquete e da sala são obrigatórios' });
    }
    enqueteModel.checarRepresentante(req.user.id, id_classe, (erro, acesso) => {
        if (erro) return res.status(500).json({ erro: 'Erro ao verificar permissão' });
        if (!acesso?.length) return res.status(403).json({ erro: 'Apenas representantes podem excluir enquetes' });
        enqueteModel.excluirEnquete(id, id_classe, (erroExclusao, resultado) => {
            if (erroExclusao) return res.status(500).json({ erro: 'Erro ao excluir enquete' });
            if (!resultado.affectedRows) return res.status(404).json({ erro: 'Enquete não encontrada' });
            return res.status(200).json({ mensagem: 'Enquete excluída com sucesso' });
        });
    });
};

const atualizarEnquete = (req, res) => {
    const id = Number(req.params.id);
    const { pergunta, data_fim, permite_multiplas, opcoes, id_classe } = req.body;
    const classe = Number(id_classe);
    const opcoesTratadas = normalizarOpcoes(opcoes);
    if (!validarId(id) || !validarId(classe) || !validarTexto(pergunta) || !validarDataFim(data_fim) || typeof permite_multiplas !== 'boolean' || !opcoesTratadas) {
        return res.status(400).json({ erro: 'Pergunta, prazo futuro, tipo de votação e pelo menos duas opções válidas são obrigatórios' });
    }
    enqueteModel.checarRepresentante(req.user.id, classe, (erroPermissao, acesso) => {
        if (erroPermissao) return res.status(500).json({ erro: 'Erro ao verificar permissão' });
        if (!acesso?.length) return res.status(403).json({ erro: 'Apenas representantes podem editar enquetes' });
        enqueteModel.buscarEnqueteParaEdicao(id, classe, (erroBusca, enquetes) => {
            if (erroBusca) return res.status(500).json({ erro: 'Erro ao buscar enquete' });
            if (!enquetes?.length) return res.status(404).json({ erro: 'Enquete não encontrada' });
            if (Number(enquetes[0].total_votos) > 0) return res.status(409).json({ erro: 'Não é possível editar uma enquete que já recebeu votos' });
            enqueteModel.atualizarEnquete(id, { id_classe: classe, pergunta: pergunta.trim(), data_fim: formatarDataParaMySQL(data_fim), permite_multiplas, opcoes: opcoesTratadas }, (erroAtualizacao) => {
                if (erroAtualizacao) return res.status(500).json({ erro: 'Erro ao atualizar enquete' });
                return res.status(200).json({ mensagem: 'Enquete atualizada com sucesso' });
            });
        });
    });
};

// Permite que somente representantes da sala consultem a participação na enquete.
const listarStatusVotacao = (req, res) => {
    const id_enquete = Number(req.params.id);
    if (!validarId(id_enquete)) {
        return res.status(400).json({ erro: 'O ID da enquete é inválido' });
    }

    enqueteModel.checarRepresentanteNaEnquete(id_enquete, req.user.id, (erroPermissao, acesso) => {
        if (erroPermissao) return res.status(500).json({ erro: 'Erro ao verificar permissão de representante' });
        if (!acesso?.length) return res.status(403).json({ erro: 'Apenas representantes podem consultar o status de votação' });

        enqueteModel.listarStatusVotacao(id_enquete, req.user.id, (erro, participantes) => {
            if (erro) return res.status(500).json({ erro: 'Erro ao consultar status de votação' });
            if (!participantes?.length) return res.status(404).json({ erro: 'Enquete não encontrada ou sem acesso à sala' });
            return res.status(200).json({
                votaram: participantes.filter((item) => Number(item.votou) === 1),
                nao_votaram: participantes.filter((item) => Number(item.votou) !== 1)
            });
        });
    });
};

module.exports = {
    iniciarEnquete,
    mostrarEnquetes,
    votarEnquete,
    atualizarEnquete,
    excluirEnquete,
    listarStatusVotacao
};

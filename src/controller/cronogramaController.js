// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const cronogramaModel = require('../model/cronogramaModel');

const validarId = (valor) => {
    const numero = Number(valor);
    return Number.isInteger(numero) && numero > 0;
};

const validarOrdem = (valor) => {
    const numero = Number(valor);
    return Number.isInteger(numero) && numero >= 1 && numero <= 6;
};

const validarTurmaAlvo = (valor) => ['A', 'B', 'AMBAS'].includes(valor);

const verificarRepresentante = (id_usuario, id_classe, callback) => {
    cronogramaModel.checarRepresentante(id_usuario, id_classe, (erro, resultado) => {
        if (erro) return callback(erro);
        callback(null, Boolean(resultado && resultado.length > 0));
    });
};

const validarDadosDoHorario = (id_classe, id_materia, id_dia, ordem, turma_alvo, callback) => {
    if (!validarTurmaAlvo(turma_alvo)) {
        return callback({ status: 400, mensagem: 'O destino deve ser Turma A, Turma B ou Ambas as turmas' });
    }
    if (!validarId(id_classe) || !validarId(id_materia) || !validarId(id_dia) || !validarOrdem(ordem)) {
        return callback({ status: 400, mensagem: 'Sala, matéria, dia e aula devem ser válidos' });
    }

    // Validação direta do dia da semana (1 a 5)
    const numDia = Number(id_dia);
    if (!Number.isInteger(numDia) || numDia < 1 || numDia > 5) {
        return callback({ status: 400, mensagem: 'O dia deve estar entre segunda e sexta-feira' });
    }

    cronogramaModel.buscarMateriaNaClasse(id_materia, id_classe, (erroMateria, materias) => {
        if (erroMateria) return callback({ status: 500, mensagem: 'Erro ao verificar matéria' });
        if (!materias || materias.length === 0) {
            return callback({ status: 400, mensagem: 'A matéria não pertence a esta sala' });
        }

        callback(null, {
            id_classe: Number(id_classe),
            id_materia: Number(id_materia),
            id_dia: numDia,
            ordem: Number(ordem),
            turma_alvo
        });
    });
};

const listarCronograma = (req, res) => {
    const id_classe = Number(req.query.id_classe);
    const id_usuario = req.user.id;

    if (!validarId(id_classe)) {
        return res.status(400).json({ erro: 'O ID da sala é inválido' });
    }

    cronogramaModel.checarAcessoClasse(id_usuario, id_classe, (erroAcesso, acesso) => {
        if (erroAcesso) return res.status(500).json({ erro: 'Erro ao verificar acesso à sala' });
        if (!acesso || acesso.length === 0) return res.status(403).json({ erro: 'Você não pertence a esta sala' });

        cronogramaModel.checarRepresentante(id_usuario, id_classe, (erroRep, representante) => {
            if (erroRep) return res.status(500).json({ erro: 'Erro ao verificar perfil da sala' });
            const listar = (turma, todas) => cronogramaModel.listarCronograma(id_classe, turma, todas, (erro, resultado) => {
                if (erro) return res.status(500).json({ erro: 'Erro ao listar cronograma' });
                return res.status(200).json(resultado);
            });
            if (representante && representante.length > 0) return listar('SEM_SEPARACAO', true);
            cronogramaModel.buscarTurmaUsuario(id_usuario, (erroTurma, usuarios) => {
                if (erroTurma) return res.status(500).json({ erro: 'Erro ao buscar turma do usuário' });
                listar(usuarios?.[0]?.turma || 'SEM_SEPARACAO', false);
            });
        });
    });
};

const criarHorario = (req, res) => {
    const { id_classe, id_materia, id_dia, ordem, turma_alvo = 'AMBAS' } = req.body;
    const id_usuario = req.user.id;

    verificarRepresentante(id_usuario, Number(id_classe), (erroPermissao, permitido) => {
        if (erroPermissao) return res.status(500).json({ erro: 'Erro ao verificar representante' });
        if (!permitido) return res.status(403).json({ erro: 'Apenas representantes podem editar o cronograma' });

        validarDadosDoHorario(id_classe, id_materia, id_dia, ordem, turma_alvo, (erroDados, dados) => {
            if (erroDados) return res.status(erroDados.status).json({ erro: erroDados.mensagem });

            cronogramaModel.criarHorario(dados, (erroCriacao, resultado) => {
                if (erroCriacao) {
                    if (erroCriacao.code === 'ER_DUP_ENTRY') {
                        return res.status(409).json({ erro: 'Já existe uma matéria neste dia e aula' });
                    }
                    return res.status(500).json({ erro: 'Erro ao criar horário' });
                }

                return res.status(resultado.substituido ? 200 : 201).json({
                    mensagem: resultado.substituido ? 'Matéria do horário substituída com sucesso' : 'Horário criado com sucesso',
                    id: resultado.insertId
                });
            });
        });
    });
};

const atualizarHorario = (req, res) => {
    const id = Number(req.params.id);
    const { id_classe, id_materia, id_dia, ordem, turma_alvo = 'AMBAS' } = req.body;
    const id_usuario = req.user.id;

    if (!validarId(id) || !validarId(id_classe)) {
        return res.status(400).json({ erro: 'O ID do horário e da sala são obrigatórios' });
    }

    verificarRepresentante(id_usuario, Number(id_classe), (erroPermissao, permitido) => {
        if (erroPermissao) return res.status(500).json({ erro: 'Erro ao verificar representante' });
        if (!permitido) return res.status(403).json({ erro: 'Apenas representantes podem editar o cronograma' });

        cronogramaModel.buscarHorario(id, Number(id_classe), (erroBusca, horarios) => {
            if (erroBusca) return res.status(500).json({ erro: 'Erro ao buscar horário' });
            if (!horarios || horarios.length === 0) return res.status(404).json({ erro: 'Horário não encontrado' });

            validarDadosDoHorario(id_classe, id_materia, id_dia, ordem, turma_alvo, (erroDados, dados) => {
                if (erroDados) return res.status(erroDados.status).json({ erro: erroDados.mensagem });

                cronogramaModel.atualizarHorario(id, dados, (erroAtualizacao, resultado) => {
                    if (erroAtualizacao) {
                        if (erroAtualizacao.code === 'ER_DUP_ENTRY') {
                            return res.status(409).json({ erro: 'Já existe uma matéria neste dia e aula' });
                        }
                        return res.status(500).json({ erro: 'Erro ao atualizar horário' });
                    }

                    return res.status(200).json({ mensagem: resultado.substituido ? 'Horário substituído com sucesso' : 'Horário atualizado com sucesso' });
                });
            });
        });
    });
};

const excluirHorario = (req, res) => {
    const id = Number(req.params.id);
    const id_classe = Number((req.body && req.body.id_classe) || req.query.id_classe);
    const id_usuario = req.user.id;

    if (!validarId(id) || !validarId(id_classe)) {
        return res.status(400).json({ erro: 'O ID do horário e da sala são obrigatórios' });
    }

    verificarRepresentante(id_usuario, id_classe, (erroPermissao, permitido) => {
        if (erroPermissao) return res.status(500).json({ erro: 'Erro ao verificar representante' });
        if (!permitido) return res.status(403).json({ erro: 'Apenas representantes podem editar o cronograma' });

        cronogramaModel.excluirHorario(id, id_classe, (erro, resultado) => {
            if (erro) return res.status(500).json({ erro: 'Erro ao excluir horário' });
            if (resultado.affectedRows === 0) return res.status(404).json({ erro: 'Horário não encontrado' });
            return res.status(200).json({ mensagem: 'Horário excluído com sucesso' });
        });
    });
};

module.exports = {
    listarCronograma,
    criarHorario,
    atualizarHorario,
    excluirHorario
};
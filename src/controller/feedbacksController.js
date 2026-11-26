// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const feedbackModel = require('../model/feedbacksModel');
const idValido = (value) => Number.isInteger(Number(value)) && Number(value) > 0;
const mensagemValida = (value) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 1000;
const visibilidadeValida = (value) => value === 'Publico' || value === 'Privado';

const acesso = (usuario, classe, callback) => feedbackModel.checarAlunoNaClasse(usuario, classe, callback);

const criarFeedback = (req, res) => {
    const { mensagem, id_classe, visibilidade = 'Privado' } = req.body;
    const classe = Number(id_classe);
    if (!mensagemValida(mensagem) || !idValido(classe) || !visibilidadeValida(visibilidade)) return res.status(400).json({ erro: 'Mensagem, sala e visibilidade válidas são obrigatórias' });
    acesso(req.user.id, classe, (error, vinculo) => {
        if (error) return res.status(500).json({ erro: 'Erro ao verificar vínculo com a sala' });
        if (!vinculo?.length) return res.status(403).json({ erro: 'Você não pertence a esta sala' });
        feedbackModel.criarFeedback(mensagem.trim(), classe, req.user.id, visibilidade, (e, result) => e ? res.status(500).json({ erro: 'Erro ao enviar feedback' }) : res.status(201).json({ mensagem: 'Feedback enviado com sucesso', id: result.insertId, visibilidade }));
    });
};

const listarFeedbacks = (req, res) => {
    const classe = Number(req.params.id_classe);
    if (!idValido(classe)) return res.status(400).json({ erro: 'O ID da sala é inválido' });
    acesso(req.user.id, classe, (error, vinculo) => {
        if (error) return res.status(500).json({ erro: 'Erro ao verificar acesso' });
        if (!vinculo?.length) return res.status(403).json({ erro: 'Você não pertence a esta sala' });
        feedbackModel.checarRepresentante(req.user.id, classe, (repError, rep) => {
            if (repError) return res.status(500).json({ erro: 'Erro ao verificar permissão' });
            feedbackModel.listarFeedbacks(classe, req.user.id, Boolean(rep?.length), (e, data) => e ? res.status(500).json({ erro: 'Erro ao listar feedbacks' }) : res.json(data));
        });
    });
};

const listarMeusFeedbacks = (req, res) => {
    const classe = Number(req.query.id_classe);
    if (!idValido(classe)) return res.status(400).json({ erro: 'O ID da sala é inválido' });
    acesso(req.user.id, classe, (error, vinculo) => {
        if (error) return res.status(500).json({ erro: 'Erro ao verificar vínculo' });
        if (!vinculo?.length) return res.status(403).json({ erro: 'Você não pertence a esta sala' });
        feedbackModel.listarMeusFeedbacks(req.user.id, classe, (e, data) => e ? res.status(500).json({ erro: 'Erro ao listar seus feedbacks' }) : res.json(data));
    });
};

const atualizarFeedback = (req, res) => {
    const id = Number(req.params.id); const { mensagem, visibilidade = 'Privado' } = req.body;
    if (!idValido(id) || !mensagemValida(mensagem) || !visibilidadeValida(visibilidade)) return res.status(400).json({ erro: 'Feedback, mensagem e visibilidade são obrigatórios' });
    feedbackModel.atualizarFeedback(id, req.user.id, mensagem.trim(), visibilidade, (error, result) => error ? res.status(500).json({ erro: 'Erro ao atualizar feedback' }) : !result.affectedRows ? res.status(409).json({ erro: 'Feedback não encontrado ou já lido pelo representante' }) : res.json({ mensagem: 'Feedback atualizado com sucesso' }));
};

const excluirFeedback = (req, res) => {
    const id = Number(req.params.id); const classe = Number(req.body.id_classe || req.query.id_classe);
    if (!idValido(id) || !idValido(classe)) return res.status(400).json({ erro: 'IDs inválidos' });
    feedbackModel.checarRepresentante(req.user.id, classe, (e, rep) => {
        if (e) return res.status(500).json({ erro: 'Erro ao verificar permissão' });
        feedbackModel.excluirFeedback(id, req.user.id, classe, Boolean(rep?.length), (error, result) => error ? res.status(500).json({ erro: 'Erro ao excluir feedback' }) : !result.affectedRows ? res.status(404).json({ erro: 'Feedback não encontrado ou sem permissão' }) : res.json({ mensagem: 'Feedback excluído com sucesso' }));
    });
};

const marcarComoLido = (req, res) => {
    const id = Number(req.params.id); const classe = Number(req.body.id_classe || req.query.id_classe);
    if (!idValido(id) || !idValido(classe)) return res.status(400).json({ erro: 'IDs inválidos' });
    feedbackModel.checarRepresentante(req.user.id, classe, (e, rep) => {
        if (e) return res.status(500).json({ erro: 'Erro ao verificar permissão' });
        if (!rep?.length) return res.status(403).json({ erro: 'Apenas representantes podem marcar feedbacks como lidos' });
        feedbackModel.marcarComoLido(id, classe, (error, result) => error ? res.status(500).json({ erro: 'Erro ao marcar feedback como lido' }) : res.json({ mensagem: result.affectedRows ? 'Feedback marcado como lido' : 'Feedback já estava lido' }));
    });
};

const curtirFeedback = (req, res) => {
    const id = Number(req.params.id); const classe = Number(req.body.id_classe || req.query.id_classe);
    if (!idValido(id) || !idValido(classe)) return res.status(400).json({ erro: 'IDs inválidos' });
    acesso(req.user.id, classe, (e, vinculo) => {
        if (e) return res.status(500).json({ erro: 'Erro ao verificar acesso' });
        if (!vinculo?.length) return res.status(403).json({ erro: 'Você não pertence a esta sala' });
        feedbackModel.curtirFeedback(id, req.user.id, classe, (error) => error ? res.status(409).json({ erro: 'Você já curtiu este feedback ou ele não está disponível' }) : res.json({ mensagem: 'Feedback curtido com sucesso' }));
    });
};

const descurtirFeedback = (req, res) => {
    const id = Number(req.params.id); const classe = Number(req.body.id_classe || req.query.id_classe);
    if (!idValido(id) || !idValido(classe)) return res.status(400).json({ erro: 'IDs inválidos' });
    acesso(req.user.id, classe, (e, vinculo) => {
        if (e) return res.status(500).json({ erro: 'Erro ao verificar acesso' });
        if (!vinculo?.length) return res.status(403).json({ erro: 'Você não pertence a esta sala' });
        feedbackModel.descurtirFeedback(id, req.user.id, classe, (error) => error ? res.status(409).json({ erro: 'Você já marcou este feedback ou ele não está disponível' }) : res.json({ mensagem: 'Feedback marcado como não curti' }));
    });
};

module.exports = { criarFeedback, listarFeedbacks, listarMeusFeedbacks, atualizarFeedback, excluirFeedback, marcarComoLido, curtirFeedback, descurtirFeedback };

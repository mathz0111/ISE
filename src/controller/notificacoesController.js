// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const notificacoesModel = require('../model/notificacoesModel');

const criarNotificacao = (req, res) => {
    const { mensagem } = req.body;
    const id_usuario = req.user.id;


    if (!mensagem || !id_usuario) {
        return res.status(400).json({ error: "Preencha todos os campos corretamente" });
    }

    const infoNotificacao = { mensagem, id_usuario };

    notificacoesModel.criarNotificacao(
        infoNotificacao,
        (erro, resultado) => {
            if (erro) {
                return res.status(500).json({ error: "Erro interno ao acessar o banco de dados" });
            }

            // Corrigido 'restuldado' para 'resultado'
            return res.status(201).json({
                message: "Notificação criada com sucesso", 
                id_notificacao: resultado.insertId
            });
        }
    );
};

const listarNotificacoes = (req, res) => {
    const id_usuario = req.user.id;

    // Removido o 'Model' duplicado
    notificacoesModel.listarNotificacoes(
        id_usuario,
        (erro, resultado) => {
            if (erro) {
                return res.status(500).json({
                    error: "Erro interno ao acessar o banco de dados"
                });
            }

            return res.status(200).json(resultado);
        }
    );
};

const atualizarNotificacao = (req, res) => {
    const { id } = req.params;

    notificacoesModel.atualizarNotificacao(
        id, 
        (erro, resultado) => {
            if (erro) {
                return res.status(500).json({ error: "Erro interno ao acessar o banco de dados" });
            }

            // Adicionado o retorno de sucesso para a requisição não travar
            return res.status(200).json({ message: "Notificação atualizada com sucesso" });
        }
    );
};

module.exports = {
    criarNotificacao,
    listarNotificacoes,
    atualizarNotificacao
};
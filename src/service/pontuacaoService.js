// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const pontuacoesModel = require('../model/pontuacoesModel');

const PONTOS = Object.freeze({
    ENTRADA_SALA: 2,
    COMUNICADO_VISTO: 1,
    ENQUETE_RESPONDIDA: 5,
    ENQUETE_ANTES_DO_PRAZO: 2
});

const registrarPontuacao = (dados, callback) => {
    pontuacoesModel.registrarEvento(dados, callback);
};

module.exports = {
    PONTOS,
    registrarPontuacao
};

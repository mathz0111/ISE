// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const pontuacoesModel = require('../model/pontuacoesModel');

const validarId = (valor) => {
    const numero = Number(valor);
    return Number.isInteger(numero) && numero > 0;
};

const verificarAcesso = (id_usuario, id_classe, callback) => {
    pontuacoesModel.checarAcessoClasse(id_usuario, id_classe, (erro, resultado) => {
        if (erro) return callback(erro);
        callback(null, Boolean(resultado && resultado.length > 0));
    });
};

const buscarMinhaPontuacao = (req, res) => {
    const id_classe = Number(req.params.id_classe);
    const id_usuario = req.user.id;

    if (!validarId(id_classe)) {
        return res.status(400).json({ erro: 'O ID da sala é inválido' });
    }

    verificarAcesso(id_usuario, id_classe, (erroAcesso, permitido) => {
        if (erroAcesso) {
            return res.status(500).json({ erro: 'Erro ao verificar acesso à sala' });
        }

        if (!permitido) {
            return res.status(403).json({ erro: 'Você não pertence a esta sala' });
        }

        pontuacoesModel.buscarMinhaPontuacao(id_usuario, id_classe, (erro, resultado) => {
            if (erro) {
                return res.status(500).json({ erro: 'Erro ao buscar pontuação' });
            }

            return res.status(200).json(resultado[0] || {
                id_usuario,
                id_classe,
                pontos: 0
            });
        });
    });
};

const buscarRanking = (req, res) => {
    const id_classe = Number(req.params.id_classe);
    const id_usuario = req.user.id;

    if (!validarId(id_classe)) {
        return res.status(400).json({ erro: 'O ID da sala é inválido' });
    }

    verificarAcesso(id_usuario, id_classe, (erroAcesso, permitido) => {
        if (erroAcesso) {
            return res.status(500).json({ erro: 'Erro ao verificar acesso à sala' });
        }

        if (!permitido) {
            return res.status(403).json({ erro: 'Você não pertence a esta sala' });
        }

        pontuacoesModel.buscarRanking(id_classe, (erro, resultados) => {
            if (erro) {
                return res.status(500).json({ erro: 'Erro ao buscar ranking' });
            }

            const ranking = resultados.map((usuario, indice) => ({
                posicao: indice + 1,
                id_usuario: usuario.id,
                nome: usuario.nome,
                foto_perfil: usuario.foto_perfil || null,
                pontos: Number(usuario.pontos)
            }));

            return res.status(200).json(ranking);
        });
    });
};

module.exports = {
    buscarMinhaPontuacao,
    buscarRanking
};

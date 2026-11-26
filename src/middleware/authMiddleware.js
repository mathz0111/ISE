// Este arquivo contém a lógica JavaScript desta parte do sistema.
// As funções organizam eventos, dados e atualizações da interface.

const jwt = require('jsonwebtoken');

const segredoConfigurado = process.env.JWT_SECRET;
if (process.env.NODE_ENV === 'production' && (!segredoConfigurado || segredoConfigurado.length < 32)) {
    throw new Error('JWT_SECRET deve estar configurado com pelo menos 32 caracteres em produção.');
}
// A chave padrão é somente para desenvolvimento local; produção falha de forma segura sem JWT_SECRET.
const JWT_SECRET = segredoConfigurado || 'somente-desenvolvimento-nao-usar-em-producao';

const verificarToken = (req, res, next) => {
    const authHeader = req.headers['authorization'] || req.headers['Authorization'];
    if (!authHeader) return res.status(401).json({ erro: 'Token não fornecido' });

    const parts = authHeader.split(' ');
    if (parts.length !== 2) return res.status(401).json({ erro: 'Token inválido' });

    const [scheme, token] = parts;
    if (!/^Bearer$/i.test(scheme)) return res.status(401).json({ erro: 'Formato do token inválido' });

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(401).json({ erro: 'Token inválido ou expirado' });
        req.user = decoded; // contém id, nome, email
        next();
    });
};

module.exports = { verificarToken, JWT_SECRET };

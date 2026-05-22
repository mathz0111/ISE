const jwt = require('jsonwebtoken');

// segredo simples — recomenda-se usar variável de ambiente em produção
const JWT_SECRET = process.env.JWT_SECRET || 'troque_essa_chave_para_producao';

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

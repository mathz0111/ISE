const {Router} = require('express')
const router = Router()
const usuarioController = require('./src/controller/usuariocontroller');
const { verificarToken } = require('./src/middleware/authMiddleware');
const cadastroUsuariocontroller = require('./src/controller/cadastroUsuariocontroller');



router.get('/usuarios', verificarToken, usuarioController.listarUsuarios);

router.post('/usuarios', cadastroUsuariocontroller.cadastrarUsuarios)
 
router.post('/login', usuarioController.login);

module.exports = router;
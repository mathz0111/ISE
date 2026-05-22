const usuarioModel = require('../model/usuariomodel');
const bcrypt = require('bcrypt');

function cadastrarUsuarios (req, res) {
// Cria as variáveis e puxa as informações do body (insomnia)
const {id, nome, email, senha, telefone, created_at, updated_at} = req.body;
//validação se todos os dados obrigatórios foram preenchidos
if (!nome || !email || !senha || !telefone) {
return res.status(400).json({erro: 'Todos os campos devem ser preenchidos'});
}
//Vai puxar do banco de dados se existe alguém com esse email ou telefone já cadastrado
//erro, resultado para caso o banco caia vir mensagem de erro do lado servidor, ou se vier resultado é pq a consulta foi feita
usuarioModel.buscarPorEmailOuTelefone(email, telefone,      (erro, resultado) => {
if (erro) {
return res.status(500).json({erro: 'Erro ao consultar o banco de dados'});
} //Aqui é se caso o banco não esteja funcionando pra avisar o usuário que foi erro do server e não dele, feedback

//Se o tamanho do resultado for maior que zero, é porque existe algum array de usuário com aquele emaio ou telefone
if (resultado.length > 0) {
//Pega o primeiro usuário (e obrigatoriamente o único) com aquele email/telefone pra analisar qual dos dois que está repetido
const usuarioExistente = resultado[0]; 
//Validação se é o email do usuário que tá igual o email cadastrado
if (usuarioExistente.email === email) {
return res.status(400).json({erro: 'Esse email já foi cadastrado'});
}
//Validação se é o telefone do usuário que está igual ao telefone cadastrado
if (usuarioExistente.telefone === telefone) {
return res.status(400).json({erro: 'Esse telefone já foi cadastrado'});
}
}

//SE tudo der certo e o resultado.length = 0 então não tem ninguém com email/telefone repetidos,
//então o cadastro pode continuar...
//Crio o novoUsuário pra juntar os dados do cadastro mas primeiro criptografo a senha
bcrypt.hash(senha, 10, (hashErr, hash) => {
	if (hashErr) {
		return res.status(500).json({ erro: 'Erro ao criptografar a senha' });
	}

	const novoUsuario = { nome, email, senha: hash, telefone };

	//Uso o comando criarUsuário lá do Model e escolho o novoUsuário
	usuarioModel.criarUsuario(novoUsuario, (erroCadastro, resultadoCadastro) => {
if (erroCadastro) {
//Erro de acesso ao banco, problema do server
return res.status(500).json({ erro: 'Erro ao salvar o usuário na base de dados' });
}

//Sucesso ao acessar o banco, e como as validações todas já foram feitas, o usuário FINALMENTE
//é criado
return res.status(201).json({
mensagem: 'Usuário cadastrado com sucesso', 
id: resultadoCadastro.insertId //Esse insertId é pra devolver o ID gerado pelo auto increment
// para saber o ID do usuário criado (pelo jeito é importante para o frontend)
}); //
	});
});
});
}

module.exports = {cadastrarUsuarios};
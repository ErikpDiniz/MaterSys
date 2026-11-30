# Como rodar o IRONGATE

Abra a pasta do repositório no VS Code. Os exemplos usam PowerShell e começam na raiz, onde ficam `desenvWebBack` e `desenvWebFront`. O projeto foi testado com Node.js 24, npm e PostgreSQL.

**Se o sistema já rodava neste computador**, ligue o PostgreSQL e siga diretamente as etapas 2 e 3. Os cadastros ficam salvos entre as sessões.

## 1. Preparar um computador pela primeira vez

Comece com o servidor PostgreSQL em execução. No terminal, instale as dependências dos dois projetos.

```powershell
cd desenvWebFront
npm ci
cd ..\desenvWebBack
npm ci

# Crie a configuração local apenas na primeira vez.
if (!(Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Preencha `DB_HOST`, `DB_PORT`, `DB_USER` e `DB_PASSWORD` com os dados do seu PostgreSQL. Em `DB_NAME`, informe o banco desejado. O banco usado na apresentação se chama `desenvweb_am`. Se `JWT_SECRET` estiver vazio, gere uma chave com o comando abaixo, copie o resultado para esse campo e salve o arquivo. Mantenha o `.env` local.

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Ainda em `desenvWebBack`, execute `npm run db:create` **somente se o banco escolhido ainda precisar ser criado**. Depois, prepare as tabelas e os registros iniciais.

```powershell
# Aplica as migrations pendentes.
npm run db:migrate
# Carrega os registros iniciais, incluindo as contas da etapa 4.
npm run db:seed
# Cada migration aplicada aparece com o status up.
npm run db:migrate:status
```

Para carregar também turmas com alunos, horários e avisos para a apresentação, consulte a etapa 17. Depois de receber mudanças do grupo, execute `npm ci` na pasta cujo arquivo de dependências mudou e `npm run db:migrate` no backend se houver novas migrations.

## 2. Iniciar o backend

Abra um terminal na raiz do projeto.

```powershell
cd desenvWebBack
npm run dev
```

Mantenha o terminal aberto. Para conferir a conexão com o banco, abra o endereço mostrado pelo backend e acrescente `/health`. Por exemplo, com `PORT=3000`, use [localhost:3000/health](http://localhost:3000/health). A resposta deve mostrar `"banco": "conectado"`.

## 3. Iniciar o frontend

Abra um segundo terminal na raiz do projeto.

```powershell
cd desenvWebFront
npm run dev
```

Abra o [site local](http://localhost:5173). O frontend encaminha as chamadas para a porta configurada no backend. Se alterar `PORT`, reinicie os dois processos. Para encerrar o sistema, pressione `Ctrl+C` em cada terminal.

## 4. Entrar com as contas iniciais

Em um banco recém-preparado com os seeders de desenvolvimento, as contas padrão são as seguintes.

| Perfil | Email | Senha |
| --- | --- | --- |
| Administrador | admin@teste.com | 123456 |
| João | joao@gmail.com | joao123 |
| André | andre@irongate.com | andre123 |


## 5. Testar antes de entregar

Com o PostgreSQL em execução, abra um terminal na raiz.

```powershell
cd desenvWebBack
# Cria um banco temporário, aplica migrations e seeds, testa a API e remove o banco.
# O usuário do PostgreSQL configurado no .env precisa poder criar bancos.
npm test

cd ..\desenvWebFront
# Executa os testes do frontend e gera a versão de produção em dist.
npm test
npm run build
```

## 6. Resolver problemas ao iniciar

| Sintoma | O que conferir |
| --- | --- |
| O terminal diz que `nodemon` ou `vite` não é reconhecido | Rode `npm ci` na pasta que apresentou o erro e tente `npm run dev` novamente. |
| A API não conecta ao banco | Confira se o servidor PostgreSQL está em execução e se o nome do banco e as credenciais correspondem ao `.env` do backend. |
| Faltam tabelas ou registros iniciais | Na pasta do backend, confira `npm run db:migrate:status`, aplique as migrations pendentes e execute os seeds da etapa 1. |
| O site abre, mas não carrega os cadastros | Consulte `/health` na porta do backend e confira se os dois terminais continuam em execução. |
| A porta já está ocupada | Confira se outra instância está aberta. Para reiniciá-la, pressione `Ctrl+C` no terminal correspondente e execute `npm run dev` novamente. |

## 7. Organização e regras dos cadastros

Após atualizar o projeto, execute `npm run db:migrate` no backend. A migration de situações adiciona validações às tabelas existentes sem apagar cadastros. Se houver uma situação antiga fora das opções permitidas, ela interrompe a aplicação para permitir revisar o dado, sem reescrevê-lo automaticamente.

- Backend: routes define os caminhos e permissões; controllers monta as respostas HTTP; services separa pessoas, financeiro, modalidades e turmas/inscrições; utils centraliza validações.
- Frontend: Home coordena a tela; layouts contém a estrutura comum; components contém formulário e listagem; hooks carrega os cadastros; services concentra as chamadas à API.
- Apenas o administrador consulta os cadastros completos de usuários, alunos e treinadores. Alunos consultam planos, modalidades, turmas e os próprios contratos/inscrições; treinadores entram pela área descrita na seção 10.
- Somente inscrições ativas ocupam vaga. Criar, transferir ou reativar uma inscrição verifica o limite dentro de uma transação. Cancelar libera a vaga. A capacidade da turma não pode ficar abaixo da ocupação ativa.
- Um usuário com cadastro de aluno ou treinador não pode trocar de perfil enquanto esse vínculo existir. Contas desativadas e alunos inativos/trancados não recebem novas inscrições ativas.
- Situações aceitas para aluno: ativo, inativo, trancado. Para inscrição: ativa, inativa, cancelada.
- Testes: `npm test` em cada projeto; compilação: `npm run build` no frontend.

### Desativação integrada

Desativar um usuário também inativa seu cadastro de Aluno e cancela suas inscrições ativas, liberando as vagas. Um aluno trancado mantém essa situação. Criar ou marcar um Aluno como inativo/trancado desativa sua conta; inscrições ativas existentes são canceladas. Essas mudanças são feitas na mesma transação. Reativar a conta reativa um Aluno inativo, mas preserva trancamentos; marcar o Aluno como ativo reativa a conta. Nenhuma reativação restaura inscrições canceladas: a reinscrição precisa ser feita explicitamente, sujeita às vagas disponíveis. Contratos e registros históricos são preservados.


## 8. Dashboard e navegação

O administrador entra pelo dashboard, com alunos ativos, contratos ativos, turmas, vagas disponíveis e mensalidades contratadas. A soma das mensalidades representa os valores dos contratos com situação ATIVO; não representa pagamentos recebidos e não altera a situação dos contratos pela data de término.

As listagens permitem busca, filtros por situação e páginas de até 10 registros. No celular, abra o menu pelo botão no topo. O botão Atualizar consulta novamente a API.

O dashboard usa as rotas existentes, sem dependências adicionais. Para iniciar, siga os passos de backend e frontend acima; para conferir o frontend, execute `npm test` e `npm run build` em `desenvWebFront`.

## 9. Matrículas, alunos por turma e datas

Após atualizar, execute `npm run db:migrate` no backend para criar o contador de matrículas. Novos alunos recebem automaticamente o ano do cadastro seguido da sequência: 202601, 202602… Depois de 202699, continua em 2026100. Em outro ano, a sequência começa em 01. O ano e a data atual seguem o horário de São Paulo.

As matrículas existentes são preservadas e não podem ser editadas pelo cadastro. A numeração considera números já utilizados no ano, funciona com cadastros simultâneos e não reutiliza a matrícula de um aluno excluído após a implantação do contador.

Em Turmas, o administrador pode usar **Ver alunos** para consultar nomes, matrículas, datas e situação das inscrições. A janela começa pelas inscrições ativas e permite buscar e consultar também inativas/canceladas. Os acessos dos demais perfis continuam restritos aos registros já autorizados.

Nascimento, ingresso de aluno/treinador, inscrição e assinatura não aceitam datas futuras. O nascimento não pode ser posterior ao ingresso, e a inscrição não pode ser anterior ao ingresso do aluno. Mudar o ingresso também respeita inscrições já existentes. A vigência de um contrato pode ser futura, mas seu término deve ser igual ou posterior ao início. As validações são feitas no frontend e na API; relações com registros existentes são conferidas pela API.

## 10. Área do treinador

Ao entrar com uma conta TREINADOR, a tela inicial mostra **Minhas turmas**: modalidade, nível, horário, local, vagas e alunos com inscrição ativa. O filtro permite selecionar uma modalidade, e **Ver alunos da turma** abre a lista de inscritos com busca e filtro de situação.

Em **Meus alunos**, aparecem somente alunos com inscrição ativa nas turmas do treinador autenticado. Cada aluno aparece uma vez, com matrícula e links para suas turmas; a busca aceita nome, matrícula e modalidade.

O administrador precisa vincular a conta ao cadastro de Treinador e atribuí-lo às turmas. Sem esse vínculo ou sem turmas atribuídas, a área fica vazia com uma orientação. Para os horários estruturados, aplique a migration descrita na seção 11.

A rota autenticada `GET /treinador/turmas` é exclusiva de TREINADOR e seleciona as turmas pelo usuário da sessão. Retorna apenas os dados das turmas e os nomes, matrículas, datas e situações das inscrições necessárias à consulta. Ela não permite editar cadastros nem consultar alunos de outro treinador. As permissões das rotas administrativas continuam preservadas.

## 11. Agenda de aulas

O aluno entra por **Meu resumo** e abre **Minha agenda** pelo menu para ver as turmas em que tem inscrição ativa. O treinador acessa **Minha agenda** pelo menu, com as turmas que leciona e o botão para consultar os inscritos. Há opções de semana completa e de hoje (horário de São Paulo).

A agenda usa registros da tabela `horarios_turma`, vinculados à turma, com `dia_semana` (0 = segunda, 6 = domingo), `hora_inicio` e `hora_fim`. Após atualizar, execute `npm run db:migrate` no backend. A migration preserva todas as turmas e suas descrições anteriores; não tenta convertê-las automaticamente.

No administrador, abra **Turmas → Editar → Adicionar horário**. Selecione o dia e preencha início/término no formato de 24 horas (`19:00`, `20:30`). Cada turma pode ter horários diferentes por dia ou mais de uma aula no mesmo dia. Remova uma linha pelo botão Remover. A descrição antiga fica disponível em **Consultar descrição anterior**, apenas para consulta.

Turmas sem horários estruturados aparecem em **Horários pendentes**. Cadastrar uma turma sem horários é permitido para preparar o cadastro, mas não cria aulas na agenda. Não há novos seeds: os horários reais devem ser cadastrados pela administração.

O término deve ser posterior ao início, no mesmo dia. Intervalos sobrepostos na turma ou em outras turmas do mesmo treinador são rejeitados; aulas consecutivas (19h–20h e 20h–21h) são aceitas. Trocar o treinador também revalida os horários. A API recebe a lista `horarios` junto da turma e salva tudo em uma transação; enviar uma lista vazia remove os horários, e omitir a lista em uma atualização preserva a grade. Um bloqueio transacional serializa alterações da grade para evitar reservas concorrentes do mesmo treinador. Excluir a turma remove seus horários vinculados.

A agenda mostra a rotina semanal cadastrada; não controla feriados, aulas canceladas ou reposições. Inscrições inativas/canceladas não aparecem na agenda do aluno.

## 12. Avisos por turma

Execute `npm run db:migrate` no backend para criar a tabela `avisos`. O menu **Avisos das turmas** está disponível para os três perfis.

- Administrador: publica, edita e exclui avisos de qualquer turma.
- Treinador: publica nas turmas que leciona; edita/exclui os próprios avisos enquanto continuar responsável pela turma.
- Aluno: consulta apenas os avisos das turmas em que tem inscrição ativa. Cancelar/inativar a inscrição remove o acesso aos avisos daquela turma.

Um aviso tem turma, título (até 150 caracteres), mensagem (até 5000), autor e datas de publicação/edição. A turma não pode ser trocada depois de publicar. O mural oferece busca e filtro por turma, mostra os mais recentes primeiro e confirma antes de excluir. As permissões são verificadas pela API, incluindo a autoria; IDs enviados pelo cliente não ampliam o acesso.

Os avisos são consultados dentro do sistema. Não há envio por email, notificações externas ou confirmação de leitura. Não há seed de avisos: publique mensagens reais após atualizar o banco.

## 13. Resumo do aluno

O aluno entra pela tela **Meu resumo**, com contratos ativos, mensalidade contratada e turmas com inscrição ativa. Cada plano mostra o valor contratado, número do contrato e datas de início/término. Se houver vários contratos ativos, todos são exibidos e suas mensalidades são somadas. A situação do contrato continua manual, sem encerramento automático pela data.

As turmas mostram modalidade, nível, local, treinador e horários estruturados. Os atalhos levam à agenda, avisos, contratos e inscrições. Dados indisponíveis são sinalizados, sem serem apresentados como ausência de cadastro. Esta tela usa as consultas pessoais existentes, sem nova migration ou seed.

## 14. Conferência dos fluxos e permissões

A conta vinculada a um cadastro de Aluno ou Treinador fica fixa após a criação. Nome e email são alterados em **Usuários**. Isso evita transferir inscrições, histórico ou acesso às turmas para outra pessoa ao editar um cadastro. A seleção de treinador para uma turma oferece contas ativas, preservando a exibição do responsável atual mesmo se estiver inativo.

Roteiro para demonstrar os fluxos:

1. Administrador: cadastrar conta de aluno, vincular o cadastro de Aluno, criar contrato e inscrição ativa. A matrícula é automática. Cadastrar horários estruturados na turma.
2. Treinador: entrar com a conta vinculada à turma; consultar alunos, agenda e publicar um aviso para a turma.
3. Aluno: consultar Meu resumo, contrato, agenda e aviso; conferir que não aparecem ações administrativas.
4. Administrador: cancelar uma inscrição ou inativar o aluno. A inscrição deixa de ocupar vaga; o aluno perde acesso aos avisos daquela turma após o cancelamento. Inativar a conta bloqueia o login. Contratos mantêm sua situação manual.
5. Sair da conta e tentar abrir `/home`: o sistema volta ao login.

Os testes do backend cobrem o CRUD, isolamento dos registros, operações administrativas negadas a aluno/treinador, autoria de avisos, datas, matrículas e vagas concorrentes, conflitos de horários e reversão de transações com falha. Os testes do frontend cobrem preparação de formulários, filtros, agenda e resumos. Execute `npm test` em cada pasta e `npm run build` no frontend antes da entrega.

## 15. Limite de modalidades do plano

Para criar, transferir ou reativar uma inscrição ativa, o aluno precisa de contrato com status ATIVO. A API conta modalidades diferentes das inscrições ativas, incluindo o destino da operação: duas turmas de Jiu-Jitsu contam como uma modalidade. Inscrições inativas/canceladas não entram na conta.

Se houver mais de um contrato ativo, vale o maior limite entre eles, sem somar limites. Um contrato com limite de modalidades vazio/nulo permite modalidades ilimitadas. O status continua manual: a data de término não encerra o contrato automaticamente, e desativar a oferta de um plano não remove direitos de um contrato existente.

Reduzir o limite de um plano, mudar um contrato ou cancelar/excluir o último contrato não pode deixar inscrições ativas acima do direito contratado. Ajuste as inscrições primeiro ou mantenha outro contrato com cobertura suficiente. Alterações rejeitadas são desfeitas integralmente. Turmas com inscrições ativas não podem trocar de modalidade; antes, transfira/cancele as inscrições.

As verificações são feitas no backend em transação, com serialização das alterações de inscrições e limites para impedir ultrapassagens por requisições simultâneas. Não há novas entidades, migrations ou seeds. Cadastros antigos não são modificados automaticamente: se já ultrapassarem o plano, ajuste-os antes de novas inscrições ou alterações contratuais.

## 16. Inscrição pelo próprio aluno

Entre como aluno e abra **Turmas → Inscrever-se → Confirmar inscrição**. A tela mostra as vagas disponíveis, identifica turmas lotadas e bloqueia o botão das turmas em que o aluno já está inscrito. A nova inscrição atualiza o resumo, a agenda e as inscrições do aluno.

A rota `GET /aluno/turmas` retorna o catálogo com contagem de vagas e apenas a situação da inscrição do próprio usuário, sem listar os inscritos das outras contas. A rota `POST /aluno/inscricoes` recebe somente `turma_id`: aluno, data atual e situação ativa são determinados no backend pela sessão. Ela não permite escolher outra pessoa ou alterar arbitrariamente datas e situações.

A confirmação exige cadastro de aluno ativo, contrato ativo, limite de modalidades e vaga. Duas solicitações concorrentes não ultrapassam a capacidade nem geram inscrição duplicada. Se houver uma inscrição anterior inativa/cancelada, a confirmação reativa o mesmo registro com a data da reinscrição e verifica novamente todos os limites. A situação ativa já existente retorna mensagem de inscrição duplicada.

As vagas exibidas podem mudar enquanto outro usuário se inscreve; a API sempre confere novamente ao confirmar. A administração continua responsável por cancelamentos e alterações gerais de inscrições. Esta funcionalidade não exige novas tabelas, migrations ou seeds.

## 17. Dados fictícios para apresentação

As contas fictícias seguem o padrão dos cadastros existentes: alunos com emails `@gmail.com` e treinadores com `@irongate.com`. Os contratos usam os planos Básico, Standard e Premium existentes, e os locais seguem os nomes normais da academia, sem sufixos. Os vínculos dos cadastros existentes são preservados.

Todas as contas fictícias abaixo usam a senha `123456`, apenas para demonstração local:

| Conta | Perfil / exemplo |
| --- | --- |
| marina@gmail.com | Aluna Premium ilimitada, com 3 modalidades |
| lucas@gmail.com | Aluno Básico, com duas turmas de Jiu-Jitsu (uma modalidade); tentar outra modalidade demonstra o bloqueio |
| ana@gmail.com | Aluna Standard, com duas modalidades |
| larissa@gmail.com | Aluna ativa sem contrato; tentativa de inscrição exige contratar um plano |
| pedro@irongate.com | Treinador de Jiu-Jitsu, com duas turmas |
| felipe@irongate.com | Treinador de Muay Thai e Defesa Pessoal |
| igor@irongate.com | Treinador de Boxe; a turma Iniciante está lotada |

Há também alunos inativos/trancados com contratos cancelados/encerrados, inscrições históricas e avisos por turma. As turmas de demonstração possuem horários estruturados e respeitam capacidade, limites dos planos e conflitos de treinador.

Para adicionar este conjunto em outro banco local já configurado, execute dentro de `desenvWebBack`:

```powershell
# Requer migrations aplicadas e banco local configurado no .env.
node scripts/popular-demo.js
```

O script executa uma transação, não altera contas existentes e não duplica o conjunto ao rodar novamente. Se apenas parte das contas já existir, interrompe sem gravar. Ele não deve ser executado em produção. Os dados ficam disponíveis após atualizar a página ou entrar novamente na conta.

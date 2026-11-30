# IRONGATE

Sistema de gestão de uma academia de artes marciais, desenvolvido para a disciplina de Desenvolvimento Web. A aplicação reúne a administração da academia, a agenda dos treinadores e as inscrições dos alunos.

| Perfil | O que pode fazer |
| --- | --- |
| Administrador | Acompanhar a ocupação das turmas no dashboard e gerenciar alunos, treinadores, planos, contratos e inscrições. |
| Treinador | Consultar sua agenda, ver os alunos inscritos em cada turma e publicar avisos. |
| Aluno | Consultar seu plano, horários e avisos e se inscrever em turmas com vagas, respeitando o limite de modalidades do plano. |

## Como rodar

O projeto usa Node.js, npm e PostgreSQL. O frontend fica em `desenvWebFront` (React e Vite). A API fica em `desenvWebBack` (Express e Sequelize).

**Na primeira execução**, siga a configuração do banco para instalar as dependências, preencher o `.env` do backend, criar as tabelas e carregar os registros iniciais. [Guia de configuração e contas de demonstração](COMANDOS.md)

**No dia a dia**, com o PostgreSQL em execução, abra dois terminais na raiz do projeto.

No primeiro terminal, inicie o backend.

```powershell
cd desenvWebBack
npm run dev
```

No segundo terminal, inicie o frontend.

```powershell
cd desenvWebFront
npm run dev
```

Acesse o [sistema local](http://localhost:5173). Para encerrar, pressione `Ctrl+C` em cada terminal.

## Testes

- Em `desenvWebBack`, execute `npm test`. Os testes criam e removem um banco temporário. O usuário do PostgreSQL configurado no `.env` precisa de permissão para criar bancos.
- Em `desenvWebFront`, execute `npm test` para testar a interface e `npm run build` para gerar a versão de produção.

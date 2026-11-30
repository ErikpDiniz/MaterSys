// Executar com: node scripts/popular-demo.js
// Acrescenta somente registros fictícios; não altera os cadastros existentes.
require("../src/configs/load-env");
const bcrypt=require("bcryptjs");
const m=require("../src/models");
const gerarMatricula=require("../src/services/matriculas");
const limites=require("../src/services/limiteModalidadesService")(m);
const grade=require("../src/services/horariosService")(m);
const dataInscricao=indice=>new Date(Date.UTC(2026,1,2+(indice*17)%270)).toISOString().slice(0,10);
function dataIngresso(primeira,indice){
  const d=new Date((primeira || "2026-11-01")+"T00:00:00Z");
  d.setUTCDate(d.getUTCDate()-7-(indice*7)%35);
  return d.toISOString().slice(0,10);
}
const marca="Demonstração MaterSys — apresentação 2026";
const nomes=["Marina Alves","Lucas Ferreira","Ana Rodrigues","Rafael Lima","Juliana Costa","Carlos Mendes","Beatriz Souza","Felipe Martins","Camila Santos","Bruno Oliveira","Fernanda Lima","Eduardo Melo","Larissa Ribeiro","Patrícia Almeida","Thiago Nunes"];
const logins=["marina","lucas","ana","rafael","juliana","carlos","beatriz","felipe","camila","bruno","fernanda","eduardo","larissa","patricia","thiago"];
const tutores=[{nome:"Pedro Rocha",login:"pedro",especializacao:"Jiu-Jitsu"},{nome:"Felipe Santos",login:"felipe.treinador",especializacao:"Muay Thai e Defesa Pessoal"},{nome:"Igor Pereira",login:"igor",especializacao:"Boxe"}];
const email=login=>tutores.some(t=>t.login===login)
  ? (login==="felipe.treinador"?"felipe":login)+"@irongate.com"
  : (login==="felipe"?"felipe.martins":login)+"@gmail.com";

async function popular(){
  if(process.env.NODE_ENV === "production")throw new Error("Dados de demonstração são permitidos apenas no ambiente local de desenvolvimento.");
  const senha=await bcrypt.hash("123456",10);
  return m.sequelize.transaction(async transaction=>{
    await limites.bloquear(transaction);
    await grade.bloquear(transaction);
    const emails=[...logins,...tutores.map(t=>t.login)].map(email);
    const existentes=await m.Usuario.count({where:{email:emails},transaction});
    if(existentes===emails.length)return {jaExistia:true,mensagem:"As contas de demonstração já existem. Nenhum registro foi alterado."};
    if(existentes)throw new Error("Algumas contas de demonstração já existem. Nenhum registro foi alterado; revise antes de executar novamente.");
    const planos=[];
    for(const [nome,valor,limite] of [["Básico",120,1],["Standard",220,2],["Premium",350,null]]){
      const [plano]=await m.Plano.findOrCreate({where:{nome},defaults:{descricao:"Plano da academia",valor_mensal:valor,limite_modalidades:limite,ativo:true},transaction});
      if(plano.limite_modalidades!==limite || Number(plano.valor_mensal)!==valor)throw new Error("O plano existente tem condições diferentes. Nenhum registro foi alterado.");
      planos.push(plano);
    }
    const modalidades=[];
    for(const nome of ["Jiu-Jitsu","Muay Thai","Boxe","Defesa Pessoal"]){
      const [modalidade]=await m.Modalidade.findOrCreate({where:{nome},defaults:{descricao:"Treinamento técnico e desenvolvimento físico."},transaction});modalidades.push(modalidade);
    }
    const treinadores=[];
    for(const t of tutores){
      const usuario=await m.Usuario.create({nome:t.nome,email:email(t.login),senha,perfil:"TREINADOR",ativo:true},{transaction});
      treinadores.push(await m.Treinador.create({usuario_id:usuario.id,especializacao:t.especializacao,apresentacao:marca,data_ingresso:"2024-02-01"},{transaction}));
    }
    const definicoes=[
      {mod:0,treinador:0,nivel:"Iniciante",local:"Tatame A",capacidade:12,dias:[0,2],inicio:"19:00",fim:"20:00"},
      {mod:0,treinador:0,nivel:"Intermediário",local:"Tatame A",capacidade:10,dias:[1,3],inicio:"19:00",fim:"20:30"},
      {mod:1,treinador:1,nivel:"Iniciante",local:"Tatame B",capacidade:12,dias:[0,2],inicio:"18:00",fim:"19:00"},
      {mod:2,treinador:2,nivel:"Iniciante",local:"Ringue",capacidade:2,dias:[1,3],inicio:"18:00",fim:"19:00"},
      {mod:2,treinador:2,nivel:"Intermediário",local:"Ringue",capacidade:10,dias:[0,2],inicio:"20:00",fim:"21:00"},
      {mod:3,treinador:1,nivel:"Todos os níveis",local:"Tatame B",capacidade:10,dias:[5],inicio:"09:00",fim:"10:30"},
    ];
    const turmas=[];
    for(const d of definicoes){
      const turma=await m.Turma.create({modalidade_id:modalidades[d.mod].id,treinador_id:treinadores[d.treinador].id,nivel:d.nivel,local:d.local,capacidade:d.capacidade,horario_semanal:""},{transaction});
      const horarios=grade.validar(d.dias.map(dia_semana=>({dia_semana,hora_inicio:d.inicio,hora_fim:d.fim})));
      await grade.conferir(turma.treinador_id,turma.id,horarios,transaction);await grade.salvar(turma.id,horarios,transaction);turmas.push(turma);
    }
    const alunos=[],usuarios=[];
    const planosAlunos=[2,0,1,2,0,1,2,0,1,2,0,1,0,0,1];
    for(let i=0;i<nomes.length;i++){
      const ativo=i<13;
      const usuario=await m.Usuario.create({nome:nomes[i],email:email(logins[i]),senha,perfil:"ALUNO",ativo},{transaction});usuarios.push(usuario);
      const aluno=await m.Aluno.create({usuario_id:usuario.id,matricula:await gerarMatricula(m.sequelize,transaction),nascimento:`${1996+i%8}-03-15`,telefone:null,data_ingresso:"2026-02-01",situacao:i===14?"trancado":ativo?"ativo":"inativo"},{transaction});alunos.push(aluno);
      if(i===12)continue;
      const plano=planos[planosAlunos[i]];
      await m.Contrato.create({usuario_id:usuario.id,plano_id:plano.id,data_inicio:"2026-02-01",data_fim:"2027-02-01",data_assinatura:"2026-02-01",valor_mensal:plano.valor_mensal,status:i===13?"CANCELADO":i===14?"ENCERRADO":"ATIVO",observacoes:marca},{transaction});
    }
    const grupos=[[0,2,5],[0,1],[0,2],[1,3],[3],[2,5],[4,5],[2],[1,4],[0,4,5],[0],[2,5]];
    let totalInscricoes=0;
    for(let i=0;i<grupos.length;i++)for(const indice of grupos[i]){
      await m.Inscricao.create({aluno_id:alunos[i].id,turma_id:turmas[indice].id,data_inscricao:dataInscricao(totalInscricoes),situacao:"ativa"},{transaction});totalInscricoes++;
    }
    for(const i of [13,14]){await m.Inscricao.create({aluno_id:alunos[i].id,turma_id:turmas[0].id,data_inscricao:dataInscricao(totalInscricoes),situacao:i===13?"cancelada":"inativa"},{transaction});totalInscricoes++;}
    for(let i=0;i<alunos.length;i++){
      const primeira=await m.Inscricao.min("data_inscricao",{where:{aluno_id:alunos[i].id},transaction});
      await alunos[i].update({data_ingresso:dataIngresso(primeira,i)},{transaction});
    }
    const mensagens=[
      ["Orientações para o treino","Chegue com 10 minutos de antecedência e traga sua garrafa de água."],
      ["Treino de revisão técnica","Nesta semana vamos revisar as técnicas de base e trabalhar em duplas."],
      ["Equipamentos da aula","Traga suas bandagens e os equipamentos de proteção utilizados no treino."],
      ["Turma completa","Esta turma atingiu a capacidade. Consulte as outras turmas disponíveis na academia."],
      ["Preparação para o treino","Organize os equipamentos antes do início e respeite os intervalos de descanso."],
      ["Encontro de sábado","Nossa aula de defesa pessoal acontece aos sábados, das 9h às 10h30."],
    ];
    for(let i=0;i<turmas.length;i++)await m.Aviso.create({turma_id:turmas[i].id,autor_id:treinadores[definicoes[i].treinador].usuario_id,titulo:mensagens[i][0],conteudo:mensagens[i][1]},{transaction});
    for(const usuario of usuarios)await limites.validar(usuario.id,transaction);
    for(const turma of turmas)if(await m.Inscricao.count({where:{turma_id:turma.id,situacao:"ativa"},transaction})>turma.capacidade)throw new Error("Capacidade inválida na demonstração.");
    return {jaExistia:false,alunos:alunos.length,treinadores:treinadores.length,planos:planos.length,turmas:turmas.length,horarios:definicoes.reduce((s,d)=>s+d.dias.length,0),contratos:14,inscricoes:totalInscricoes,avisos:6};
  });
}
if(require.main===module)popular().then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>m.sequelize.close());
module.exports=popular;

const dinheiro = value => Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const data = value => value ? value.slice(0, 10).split("-").reverse().join("/") : "—";

export default function CadastroLista({ aba, dados, usuario, admin, salvando, abrir, excluir, carregar }) {
  const linhas = dados[aba] || [];
  return <>
        <div className="section-info"><span>{linhas.length} {linhas.length === 1 ? "registro" : "registros"}</span><button className="text-button" onClick={carregar}>Atualizar</button></div>
        {!linhas.length ? (
          <div className="empty-state"><h2>Nenhum registro por aqui</h2><p className="muted">{admin ? "Comece adicionando um novo cadastro." : aba === "inscricoes" ? "Suas inscrições aparecerão aqui após o cadastro pela academia." : aba === "turmas" ? "Nenhuma turma disponível no momento." : aba === "modalidades" ? "Nenhuma modalidade cadastrada." : aba === "contratos" ? "Seus contratos aparecerão aqui após o cadastro pela academia." : "Nenhum plano disponível no momento."}</p></div>
        ) : (
          <div className="records">
            {linhas.map(registro => (
              <article key={registro.id} className="record">
                <div className="record-top">
                  <span className="eyebrow muted">
                    {aba === "contratos" ? "CONTRATO #" + registro.id : aba === "alunos" ? "MATRÍCULA " + registro.matricula : aba === "treinadores" ? "TREINADOR" : aba === "planos" ? "PLANO" : aba === "modalidades" ? "MODALIDADE" : aba === "turmas" ? "TURMA" : aba === "inscricoes" ? "INSCRIÇÃO #" + registro.id : registro.perfil}
                  </span>
                  {!["treinadores", "turmas", "modalidades"].includes(aba) && (
                    <span className={"badge " + ((registro.ativo === false || ["CANCELADO", "ENCERRADO", "inativa", "cancelada", "inativo", "trancado"].includes(registro.status || registro.situacao)) ? "inactive" : "")}>
                      {aba === "contratos" ? registro.status : aba === "alunos" ? registro.situacao.toUpperCase() : aba === "inscricoes" ? registro.situacao.toUpperCase() : registro.ativo ? "ATIVO" : "INATIVO"}
                    </span>
                  )}
                </div>

                <h2>{["contratos", "alunos", "treinadores"].includes(aba) ? registro.usuario?.nome || registro.aluno?.nome || `Usuário #${registro.usuario_id}` : ["turmas"].includes(aba) ? (registro.modalidade?.nome || `Turma #${registro.id}`) + " — " + registro.nivel : ["inscricoes"].includes(aba) ? registro.aluno?.usuario?.nome || `Aluno #${registro.aluno_id}` : registro.nome}</h2>

                {aba === "usuarios" && <p className="muted">{registro.email}</p>}

                {aba === "alunos" && <>
                  <p className="muted">{registro.usuario?.email}</p>
                  <p>Nascimento: {data(registro.nascimento)} · Tel: {registro.telefone || "—"}</p>
                  <p className="muted">Ingresso: {data(registro.data_ingresso)}</p>
                </>}

                {aba === "treinadores" && <>
                  <p className="muted">{registro.usuario?.email}</p>
                  <p><strong>{registro.especializacao}</strong> · Ingresso: {data(registro.data_ingresso)}</p>
                  <p className="muted">{registro.apresentacao || "Sem apresentação."}</p>
                </>}

                {aba === "planos" && <>
                  <p className="price">{dinheiro(registro.valor_mensal)}<small>/mês</small></p>
                  <p className="muted">{registro.descricao || "Sem descrição."}</p>
                  <p>{registro.limite_modalidades === null ? "Modalidades ilimitadas" : registro.limite_modalidades + " modalidade(s)"}</p>
                </>}

                {aba === "contratos" && <>
                  <p>{registro.plano?.nome} · {dinheiro(registro.valor_mensal)}/mês</p>
                  <p className="muted">{data(registro.data_inicio)} a {data(registro.data_fim)}</p>
                </>}

                {aba === "modalidades" && <>
                  <p className="muted">{registro.descricao || "Sem descrição."}</p>
                </>}

                {aba === "turmas" && <>
                  <p><strong>{registro.modalidade?.nome}</strong> · {registro.nivel}</p>
                  <p className="muted">{registro.local} · {registro.capacidade} vaga(s)</p>
                  <p className="muted">{registro.treinador?.usuario?.nome || `Treinador #${registro.treinador_id}`}</p>
                  {registro.horario_semanal && <p className="muted">{registro.horario_semanal}</p>}
                </>}

                {aba === "inscricoes" && <>
                  <p className="muted">{registro.turma?.modalidade?.nome} — {registro.turma?.nivel}</p>
                  <p className="muted">Inscrição: {data(registro.data_inscricao)}</p>
                </>}

                {admin && (
                  <div className="record-actions">
                    <button className="secondary" onClick={() => abrir(registro)}>Editar</button>
                    <button className="text-button danger" disabled={salvando || (aba === "usuarios" && registro.id === usuario.id)} onClick={() => excluir(registro)}>Excluir</button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
  </>;
}

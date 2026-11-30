import HorariosTurma from "./HorariosTurma.jsx";
import Icone from "./Icone.jsx";
const nomes = {usuarios:"usuário",alunos:"aluno",treinadores:"treinador",planos:"plano",contratos:"contrato",modalidades:"modalidade",turmas:"turma",inscricoes:"inscrição"};
export default function CadastroFormulario({ aba, form, dados, edicao, salvando, campo, salvar, cancelar }) {
  function input(nome, label, type = "text", required = true, extra = {}) {
    if (type === "date") return <label className="field">{label}<input type="text" inputMode="numeric" placeholder="DD/MM/AAAA" aria-label={label} maxLength={10} value={form[nome] ?? ""} onChange={e => campo(nome, e.target.value)} onBlur={e => {
      if (/^\d{8}$/.test(e.target.value)) { const valor = e.target.value; campo(nome, valor.slice(0, 2) + "/" + valor.slice(2, 4) + "/" + valor.slice(4)); }
    }} required={required} /><small>{["nascimento", "data_ingresso", "data_inscricao", "data_assinatura"].includes(nome) ? "DD/MM/AAAA · até a data de hoje" : "DD/MM/AAAA"}</small></label>;
    if (["descricao","apresentacao","observacoes"].includes(nome)) return <label className="field field-wide">{label}<textarea rows={3} value={form[nome] ?? ""} onChange={e => campo(nome,e.target.value)} required={required} {...extra}/></label>;
    return <label className="field">{label}<input type={type} value={form[nome] ?? ""} onChange={e => campo(nome, e.target.value)} required={required} {...extra} /></label>;
  }

  function select(nome, label, opcoes, extra = {}) {
    return <label className="field">{label}<select value={form[nome]} onChange={e => campo(nome, e.target.value)} required {...extra}><option value="" disabled>Selecione</option>{opcoes.map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}</select></label>;
  }

  return (
        <section className="editor">
          <header className="editor-header"><div><p className="eyebrow">{edicao ? "ATUALIZAR CADASTRO" : "NOVO CADASTRO"}</p><h2>{edicao ? "Editar " : "Cadastrar "}{nomes[aba]}</h2><p className="muted">Preencha os dados abaixo. Campos opcionais estão identificados.</p></div><button className="text-button" type="button" onClick={cancelar} disabled={salvando} aria-label="Fechar formulário"><Icone nome="fechar"/></button></header>
          <form onSubmit={salvar}>
            <fieldset disabled={salvando}>
              <div className="form-grid">
                {aba === "usuarios" && <>
                  {input("nome", "Nome", "text", true, { maxLength: 255 })}
                  {input("email", "Email", "email", true, { maxLength: 255 })}
                  {input("senha", edicao ? "Nova senha (opcional)" : "Senha", "password", !edicao, { minLength: 6, maxLength: 72, autoComplete: "new-password" })}
                  {select("perfil", "Perfil", [["ALUNO", "Aluno"], ["TREINADOR", "Treinador"], ["ADMIN", "Administrador"]])}
                </>}

                {aba === "alunos" && <>
                  {select("usuario_id", "Usuário vinculado (Perfil Aluno)", dados.usuarios.filter(u => u.perfil === "ALUNO" && (u.ativo || u.id === Number(form.usuario_id)) && (!(dados.alunos || []).some(a => a.usuario_id === u.id) || u.id === Number(form.usuario_id))).map(u => [u.id, `${u.nome} (${u.email})`]), { disabled: Boolean(edicao) })}
                  <label className="field">Matrícula<input value={form.matricula || "Gerada ao salvar"} readOnly/><small>Automática: ano do cadastro + sequência (202601, 202602…).</small></label>
                  {input("nascimento", "Data de nascimento", "date")}
                  {input("telefone", "Telefone (opcional)", "text", false, { maxLength: 20 })}
                  {input("data_ingresso", "Data de ingresso", "date")}
                  {select("situacao", "Situação", [["ativo", "Ativo"], ["inativo", "Inativo"], ["trancado", "Trancado"]])}
                </>}

                {aba === "treinadores" && <>
                  {select("usuario_id", "Usuário vinculado (Perfil Treinador)", dados.usuarios.filter(u => u.perfil === "TREINADOR" && (u.ativo || u.id === Number(form.usuario_id)) && (!(dados.treinadores || []).some(t => t.usuario_id === u.id) || u.id === Number(form.usuario_id))).map(u => [u.id, `${u.nome} (${u.email})`]), { disabled: Boolean(edicao) })}
                  {input("especializacao", "Especialização", "text", true, { maxLength: 100 })}
                  {input("data_ingresso", "Data de ingresso", "date")}
                  {input("apresentacao", "Apresentação (opcional)", "text", false, { maxLength: 5000 })}
                </>}

                {aba === "planos" && <>
                  {input("nome", "Nome", "text", true, { maxLength: 100 })}
                  {input("valor_mensal", "Mensalidade (R$)", "number", true, { min: 0, max: 99999999.99, step: "0.01" })}
                  {input("limite_modalidades", "Limite de modalidades (vazio = ilimitado)", "number", false, { min: 1, step: 1 })}
                  {input("descricao", "Descrição (opcional)", "text", false, { maxLength: 5000 })}
                </>}

                {aba === "contratos" && <>
                  {select("usuario_id", "Conta do aluno", dados.usuarios.filter(u => u.perfil === "ALUNO" && (u.ativo || u.id === Number(form.usuario_id))).map(u => [u.id, u.nome]))}
                  {select("plano_id", "Plano", dados.planos.filter(p => p.ativo || p.id === Number(form.plano_id)).map(p => [p.id, p.nome]))}
                  {input("data_inicio", "Início", "date")}
                  {input("data_fim", "Término", "date", true, { min: form.data_inicio || undefined })}
                  {input("valor_mensal", "Mensalidade (vazio = preço atual do plano)", "number", false, { min: 0, max: 99999999.99, step: "0.01" })}
                  {select("status", "Situação", [["ATIVO", "Ativo"], ["CANCELADO", "Cancelado"], ["ENCERRADO", "Encerrado"]])}
                  {input("data_assinatura", "Data da assinatura (opcional)", "date", false)}
                  {input("observacoes", "Observações (opcional)", "text", false, { maxLength: 5000 })}
                </>}

                {aba === "modalidades" && <>
                  {input("nome", "Nome", "text", true, { maxLength: 100 })}
                  {input("descricao", "Descrição", "text", false, { maxLength: 5000 })}
                </>}

                {aba === "turmas" && <>
                  {select("modalidade_id", "Modalidade", dados.modalidades.map(m => [m.id, m.nome]))}
                  {select("treinador_id", "Treinador", (dados.treinadores || []).filter(t => t.usuario?.ativo || t.id === Number(form.treinador_id)).map(t => [t.id, t.usuario?.nome || `Treinador #${t.id}`]))}
                  {input("nivel", "Nível", "text", true, { maxLength: 50 })}
                  {input("capacidade", "Capacidade (vagas)", "number", true, { min: 1, step: 1 })}
                  {input("local", "Local", "text", true, { maxLength: 255 })}
                  <HorariosTurma horarios={form.horarios} alterar={valor=>campo("horarios",valor)} anterior={form.horario_semanal}/>
                </>}

                {aba === "inscricoes" && <>
                  {select("aluno_id", "Aluno", dados.alunos.filter(a => (a.situacao === "ativo" && a.usuario?.ativo) || a.id === Number(form.aluno_id)).map(a => [a.id, a.usuario?.nome || `Aluno #${a.id}`]))}
                  {select("turma_id", "Turma", dados.turmas.map(t => [t.id, `${t.modalidade?.nome || "Turma"} — ${t.nivel} (${t.local})`]))}
                  {input("data_inscricao", "Data da inscrição", "date")}
                  {select("situacao", "Situação", [["ativa", "Ativa"], ["inativa", "Inativa"], ["cancelada", "Cancelada"]])}
                </>}

                {["usuarios", "planos"].includes(aba) && (
                  <label className="checkbox"><input type="checkbox" checked={form.ativo} onChange={e => campo("ativo", e.target.checked)} />Cadastro ativo</label>
                )}
              </div>
              <div className="form-actions">
                <button className="primary" type="submit">{salvando ? "Salvando…" : "Salvar registro"}</button>
                <button type="button" className="secondary" onClick={cancelar}>Cancelar</button>
              </div>
            </fieldset>
          </form>
        </section>
  );
}

import { useEffect, useRef } from "react";
import Icone from "./Icone.jsx";
export default function ConfirmarExclusao({ nome, ocupado, confirmar, cancelar, erro }) {
  const ref = useRef(null);
  useEffect(() => { const dialog = ref.current; dialog.showModal(); return () => dialog.close(); }, []);
  return <dialog ref={ref} className="confirmation-dialog" aria-labelledby="confirmar-titulo" aria-describedby="confirmar-descricao" onCancel={e => {e.preventDefault();if(!ocupado)cancelar();}}>
    <span className="attention-symbol red"><Icone nome="alerta" tamanho={25}/></span><h2 id="confirmar-titulo">Excluir registro?</h2><p id="confirmar-descricao">Você está prestes a excluir <strong>{nome}</strong>. Essa ação não pode ser desfeita.</p>{erro && <p className="notice error" role="alert">{erro}</p>}<div className="form-actions"><button className="secondary" autoFocus disabled={ocupado} onClick={cancelar}>Manter registro</button><button className="primary" disabled={ocupado} onClick={confirmar}>{ocupado ? "Excluindo…" : "Excluir registro"}</button></div>
  </dialog>;
}

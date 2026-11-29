import { recursosVisiveis, titulos } from "../constants/cadastros";
export default function AcademiaLayout({ usuario, logout, aba, trocarAba, children }) {
  const admin = usuario.perfil === "ADMIN";
  return <div className="dashboard">
    <aside className="sidebar">
      <a href="/home" className="brand">IRON<span className="red">GATE</span></a>
      <p className="eyebrow muted">ACADEMIA</p>
      <div className="sidebar-user"><strong>{usuario.nome}</strong><span>{admin ? "Administrador" : usuario.perfil === "ALUNO" ? "Aluno" : "Treinador"}</span></div>
      <nav aria-label="Menu principal">{recursosVisiveis(admin).map(nome => <button key={nome} aria-current={aba === nome ? "page" : undefined} className={aba === nome ? "active" : ""} onClick={() => trocarAba(nome)}>{titulos[nome]}</button>)}</nav>
      <button className="logout" onClick={logout}>Sair da conta</button>
    </aside>
    <main className="workspace">{children}</main>
  </div>;
}

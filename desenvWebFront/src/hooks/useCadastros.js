import { useCallback, useEffect, useRef, useState } from "react";
import { recursosVisiveis, titulos } from "../constants/cadastros";
import { listarCadastro } from "../services/cadastroService";
const vazio = () => Object.fromEntries(Object.keys(titulos).map(nome => [nome, []]));
export function useCadastros(admin) {
  const [dados, setDados] = useState(vazio);
  const [falhas, setFalhas] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [atualizadoEm, setAtualizadoEm] = useState(null);
  const requisicaoAtual = useRef(null);
  const carregar = useCallback(async () => {
    requisicaoAtual.current?.abort();
    const controller = new AbortController();
    requisicaoAtual.current = controller;
    setCarregando(true);
    const nomes = recursosVisiveis(admin);
    const respostas = await Promise.allSettled(nomes.map(nome => listarCadastro(nome, controller.signal)));
    if (controller.signal.aborted) return;
    const listas = vazio(), erros = {};
    respostas.forEach((resposta, i) => {
      if (resposta.status === "fulfilled") listas[nomes[i]] = resposta.value;
      else erros[nomes[i]] = resposta.reason?.message || "Não foi possível carregar os registros.";
    });
    setDados(listas); setFalhas(erros); setAtualizadoEm(new Date()); setCarregando(false);
  }, [admin]);
  useEffect(() => { carregar(); return () => requisicaoAtual.current?.abort(); }, [carregar]);
  return { dados, falhas, carregando, carregar, atualizadoEm };
}

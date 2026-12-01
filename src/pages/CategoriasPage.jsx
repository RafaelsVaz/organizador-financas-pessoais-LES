import { useState } from 'react'
import { Link } from 'react-router-dom'
import Alerta from '../components/Alerta.jsx'
import Campo from '../components/Campo.jsx'
import DialogoConfirmacao from '../components/DialogoConfirmacao.jsx'
import ListaCategorias from '../components/ListaCategorias.jsx'
import Modal from '../components/Modal.jsx'
import { useCategorias } from '../hooks/useCategorias.js'
import {
  criarCategoria,
  criarCategoriasIniciais,
  excluirCategoria,
  renomearCategoria
} from '../services/categoryService.js'
import { ROTULO_TIPO, TAMANHO_MAXIMO_NOME_CATEGORIA, TIPO_DESPESA, TIPO_RECEITA } from '../utils/constants.js'
import { validarCategoria } from '../utils/validations.js'

// Rota /categorias: o usuário cria, renomeia e exclui as próprias categorias.
export default function CategoriasPage() {
  const { categorias, contagens, carregando, erro, recarregar } = useCategorias({ comContagens: true })

  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState(TIPO_DESPESA)
  const [errosNovo, setErrosNovo] = useState({})
  const [criando, setCriando] = useState(false)
  const [mensagem, setMensagem] = useState('')
  const [erroAcao, setErroAcao] = useState('')

  const [paraExcluir, setParaExcluir] = useState(null) // categoria sem movimentações (pode excluir)
  const [bloqueada, setBloqueada] = useState(null) // { categoria, quantidade } (em uso: não pode)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState('')

  async function adicionar(evento) {
    evento.preventDefault()
    if (criando) return
    setErroAcao('')

    const resultado = validarCategoria({ name: nome, type: tipo }, categorias)
    setErrosNovo(resultado.erros)
    if (!resultado.valido) return

    setCriando(true)
    try {
      await criarCategoria(resultado.dados)
      setNome('')
      setMensagem(`Categoria "${resultado.dados.name}" criada com sucesso.`)
      recarregar()
    } catch (e) {
      setErroAcao(e.message)
    } finally {
      setCriando(false)
    }
  }

  // Chamada pelo item da lista; os erros voltam para o item exibi-los junto do campo.
  async function renomear(id, novoNome) {
    await renomearCategoria(id, novoNome)
    setMensagem('Categoria renomeada com sucesso. As movimentações já mostram o novo nome.')
    recarregar()
  }

  function pedirExclusao(categoria) {
    const quantidade = contagens[categoria.id] || 0
    setErroExclusao('')
    if (quantidade > 0) setBloqueada({ categoria, quantidade })
    else setParaExcluir(categoria)
  }

  async function confirmarExclusao() {
    setExcluindo(true)
    setErroExclusao('')
    try {
      await excluirCategoria(paraExcluir.id)
      setMensagem(`Categoria "${paraExcluir.name}" excluída com sucesso.`)
      setParaExcluir(null)
      recarregar()
    } catch (e) {
      setErroExclusao(e.message)
    } finally {
      setExcluindo(false)
    }
  }

  async function criarPadrao() {
    setErroAcao('')
    try {
      await criarCategoriasIniciais()
      setMensagem('Categorias padrão criadas.')
      recarregar()
    } catch (e) {
      setErroAcao(e.message)
    }
  }

  const semNenhuma = !carregando && !erro && categorias.length === 0

  return (
    <>
      <div className="pagina-topo">
        <div>
          <h2 className="pagina-titulo">Categorias</h2>
          <p className="pagina-subtitulo">
            Organize suas movimentações. Cada categoria é de receita ou de despesa e só pode ser usada em movimentações do mesmo tipo.
          </p>
        </div>
      </div>

      {mensagem && (
        <Alerta tipo="sucesso" onFechar={() => setMensagem('')} fecharEm={5000}>
          {mensagem}
        </Alerta>
      )}
      {erro && <Alerta tipo="erro">{erro}</Alerta>}
      {erroAcao && <Alerta tipo="erro" onFechar={() => setErroAcao('')}>{erroAcao}</Alerta>}

      <form className="cartao nova-categoria" onSubmit={adicionar} noValidate>
        <Campo rotulo="Tipo" erro={errosNovo.type}>
          <div className="segmentado" role="group" aria-label="Tipo da categoria">
            {[TIPO_RECEITA, TIPO_DESPESA].map((valor) => (
              <button
                key={valor}
                type="button"
                className={`segmento segmento-${valor} ${tipo === valor ? 'ativo' : ''}`}
                aria-pressed={tipo === valor}
                onClick={() => setTipo(valor)}
              >
                {ROTULO_TIPO[valor]}
              </button>
            ))}
          </div>
        </Campo>

        <Campo id="nova-categoria-nome" rotulo="Nome da nova categoria" erro={errosNovo.name}>
          <input
            id="nova-categoria-nome"
            type="text"
            value={nome}
            onChange={(e) => {
              setNome(e.target.value)
              if (errosNovo.name) setErrosNovo((atual) => ({ ...atual, name: undefined }))
            }}
            maxLength={TAMANHO_MAXIMO_NOME_CATEGORIA + 10}
            placeholder="Ex.: Mercado, Freelance, Academia"
          />
        </Campo>

        <div className="nova-categoria-acao">
          <button type="submit" className="botao botao-primario" disabled={criando}>
            {criando ? 'Adicionando...' : '+ Adicionar categoria'}
          </button>
        </div>
      </form>

      {carregando && categorias.length === 0 && !erro && <div className="estado-vazio">Carregando categorias...</div>}

      {semNenhuma && (
        <div className="estado-vazio">
          <h3>Você ainda não tem categorias</h3>
          <p>Crie a sua primeira categoria no formulário acima ou comece com as categorias padrão.</p>
          <button type="button" className="botao botao-secundario" onClick={criarPadrao}>
            Criar categorias padrão
          </button>
        </div>
      )}

      {categorias.length > 0 && (
        <div className="grade-categorias">
          {[TIPO_RECEITA, TIPO_DESPESA].map((valor) => (
            <ListaCategorias
              key={valor}
              tipo={valor}
              categorias={categorias}
              todas={categorias}
              contagens={contagens}
              aoRenomear={renomear}
              aoExcluir={pedirExclusao}
            />
          ))}
        </div>
      )}

      {paraExcluir && (
        <DialogoConfirmacao
          titulo="Excluir categoria"
          processando={excluindo}
          erro={erroExclusao}
          aoConfirmar={confirmarExclusao}
          aoCancelar={() => setParaExcluir(null)}
        >
          <p className="texto-confirmacao">Tem certeza de que deseja excluir esta categoria? Esta ação não pode ser desfeita.</p>
          <div className="resumo-exclusao">
            <strong>{paraExcluir.name}</strong>
            <span>Categoria de {ROTULO_TIPO[paraExcluir.type].toLowerCase()} · sem movimentações</span>
          </div>
        </DialogoConfirmacao>
      )}

      {bloqueada && (
        <Modal titulo="Não é possível excluir" onFechar={() => setBloqueada(null)}>
          <div className="modal-corpo">
            <p className="texto-confirmacao">
              A categoria <strong>{bloqueada.categoria.name}</strong> possui{' '}
              <strong>{bloqueada.quantidade === 1 ? '1 movimentação' : `${bloqueada.quantidade} movimentações`}</strong>.
              Para excluí-la, primeiro reclassifique essas movimentações (edite cada uma e escolha outra categoria) ou exclua-as.
            </p>
          </div>
          <div className="modal-rodape">
            <button type="button" className="botao botao-secundario" onClick={() => setBloqueada(null)}>
              Fechar
            </button>
            <Link to={`/movimentacoes?categoria=${bloqueada.categoria.id}`} className="botao botao-primario">
              Ver movimentações desta categoria
            </Link>
          </div>
        </Modal>
      )}
    </>
  )
}

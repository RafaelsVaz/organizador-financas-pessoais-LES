import { useState } from 'react'
import { ROTULO_TIPO_PLURAL, TIPO_RECEITA } from '../utils/constants.js'
import { validarCategoria } from '../utils/validations.js'

// Uma linha de categoria: mostra o nome e permite editar (renomear) e excluir.
function ItemCategoria({ categoria, todas, quantidade, aoRenomear, aoExcluir }) {
  const [editando, setEditando] = useState(false)
  const [nome, setNome] = useState(categoria.name)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  function iniciarEdicao() {
    setNome(categoria.name)
    setErro('')
    setEditando(true)
  }

  function cancelar() {
    setEditando(false)
    setErro('')
  }

  async function salvar(evento) {
    evento.preventDefault()
    if (salvando) return

    const resultado = validarCategoria({ name: nome, type: categoria.type }, todas, categoria.id)
    if (!resultado.valido) {
      setErro(resultado.erros.name || resultado.erros.type)
      return
    }
    if (resultado.dados.name === categoria.name) {
      cancelar() // nada mudou
      return
    }

    setSalvando(true)
    setErro('')
    try {
      await aoRenomear(categoria.id, resultado.dados.name)
      setEditando(false)
    } catch (e) {
      setErro(e.message)
    } finally {
      setSalvando(false)
    }
  }

  const textoQuantidade = quantidade === 1 ? '1 movimentação' : `${quantidade} movimentações`

  if (editando) {
    return (
      <li className="categoria-item categoria-item-editando">
        <form className="categoria-edicao" onSubmit={salvar} noValidate>
          <input
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && cancelar()}
            aria-label={`Novo nome da categoria ${categoria.name}`}
            aria-invalid={Boolean(erro)}
            maxLength={60}
            autoFocus
          />
          <button type="submit" className="botao botao-pequeno botao-primario" disabled={salvando}>
            {salvando ? 'Salvando...' : 'Salvar'}
          </button>
          <button type="button" className="botao botao-pequeno botao-secundario" onClick={cancelar} disabled={salvando}>
            Cancelar
          </button>
        </form>
        {erro && <span className="campo-mensagem">{erro}</span>}
      </li>
    )
  }

  return (
    <li className="categoria-item">
      <div className="categoria-info">
        <strong>{categoria.name}</strong>
        <span>{quantidade === 0 ? 'Sem movimentações' : textoQuantidade}</span>
      </div>
      <div className="acoes-linha">
        <button type="button" className="botao botao-pequeno botao-secundario" onClick={iniciarEdicao}>
          Editar
        </button>
        <button type="button" className="botao botao-pequeno botao-contorno-perigo" onClick={() => aoExcluir(categoria)}>
          Excluir
        </button>
      </div>
    </li>
  )
}

// Cartão com as categorias de um tipo (receita ou despesa).
export default function ListaCategorias({ tipo, categorias, todas, contagens, aoRenomear, aoExcluir }) {
  const doTipo = categorias.filter((c) => c.type === tipo)
  const receita = tipo === TIPO_RECEITA

  return (
    <section className="cartao lista-categorias" aria-label={`Categorias de ${receita ? 'receita' : 'despesa'}`}>
      <div className="cartao-cabecalho">
        <h3 className="cartao-titulo">
          <span className={`ponto ponto-${tipo}`} aria-hidden="true" />
          {ROTULO_TIPO_PLURAL[tipo]}
        </h3>
        <span className="contador">{doTipo.length === 1 ? '1 categoria' : `${doTipo.length} categorias`}</span>
      </div>

      {doTipo.length === 0 ? (
        <p className="texto-vazio">
          Nenhuma categoria de {receita ? 'receita' : 'despesa'}. Use o formulário acima para criar a primeira.
        </p>
      ) : (
        <ul className="categoria-lista">
          {doTipo.map((categoria) => (
            <ItemCategoria
              key={categoria.id}
              categoria={categoria}
              todas={todas}
              quantidade={contagens[categoria.id] || 0}
              aoRenomear={aoRenomear}
              aoExcluir={aoExcluir}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

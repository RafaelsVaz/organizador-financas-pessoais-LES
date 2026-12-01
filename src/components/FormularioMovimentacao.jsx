import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Alerta from './Alerta.jsx'
import Campo from './Campo.jsx'
import Gaveta from './Gaveta.jsx'
import SeletorData from './SeletorData.jsx'
import { ROTULO_TIPO, TIPO_DESPESA, TIPO_RECEITA } from '../utils/constants.js'
import { dataHojeISO } from '../utils/formatters.js'
import { validarMovimentacao } from '../utils/validations.js'
import { atualizarMovimentacao, criarMovimentacao } from '../services/transactionService.js'

const DESCRICAO_TIPO = {
  [TIPO_RECEITA]: 'Dinheiro que entra',
  [TIPO_DESPESA]: 'Dinheiro que sai'
}

function camposIniciais(movimentacao) {
  if (!movimentacao) {
    return {
      description: '',
      amount: '',
      transaction_date: dataHojeISO(),
      type: TIPO_DESPESA,
      category_id: ''
    }
  }
  return {
    description: movimentacao.description,
    amount: Number(movimentacao.amount).toFixed(2).replace('.', ','),
    transaction_date: movimentacao.transaction_date,
    type: movimentacao.type,
    category_id: movimentacao.category_id
  }
}

// Painel lateral para cadastrar (movimentacao = null) ou editar uma movimentação.
// "categorias" é a lista de categorias do usuário (carregada pela página).
export default function FormularioMovimentacao({ movimentacao, categorias, aoSalvar, aoCancelar }) {
  const editando = Boolean(movimentacao)
  const [campos, setCampos] = useState(() => camposIniciais(movimentacao))
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [salvando, setSalvando] = useState(false)
  const enviandoRef = useRef(false) // impede envio duplicado (duplo clique / Enter repetido)

  // Só aparecem categorias do mesmo tipo da movimentação.
  const categoriasDoTipo = categorias.filter((c) => c.type === campos.type)

  function alterar(nome, valor) {
    setCampos((atual) => ({ ...atual, [nome]: valor }))
    if (erros[nome]) setErros((atual) => ({ ...atual, [nome]: undefined }))
  }

  function alterarTipo(tipo) {
    setCampos((atual) => {
      // Se a categoria escolhida é do outro tipo, ela é limpa.
      const categoriaServe = categorias.some((c) => c.id === atual.category_id && c.type === tipo)
      return { ...atual, type: tipo, category_id: categoriaServe ? atual.category_id : '' }
    })
    setErros((atual) => ({ ...atual, type: undefined, category_id: undefined }))
  }

  async function enviar(evento) {
    evento.preventDefault()
    if (enviandoRef.current) return
    setErroGeral('')

    const resultado = validarMovimentacao(campos, categorias)
    if (!resultado.valido) {
      setErros(resultado.erros)
      return
    }

    enviandoRef.current = true
    setSalvando(true)
    try {
      if (editando) {
        await atualizarMovimentacao(movimentacao.id, resultado.dados)
        aoSalvar('Movimentação atualizada com sucesso.')
      } else {
        await criarMovimentacao(resultado.dados)
        aoSalvar('Movimentação cadastrada com sucesso.')
      }
    } catch (e) {
      setErroGeral(e.message)
      setSalvando(false)
      enviandoRef.current = false
    }
  }

  return (
    <Gaveta
      titulo={editando ? 'Editar movimentação' : 'Nova movimentação'}
      subtitulo={editando ? 'Altere os dados e salve.' : 'Registre uma receita ou uma despesa.'}
      aoFechar={aoCancelar}
      bloqueado={salvando}
    >
      <form className="gaveta-formulario" onSubmit={enviar} noValidate>
        <div className="gaveta-corpo">
          {erroGeral && <Alerta tipo="erro">{erroGeral}</Alerta>}

          <Campo rotulo="Tipo" erro={erros.type}>
            <div className="tipo-opcoes" role="group" aria-label="Tipo da movimentação">
              {[TIPO_RECEITA, TIPO_DESPESA].map((tipo) => (
                <button
                  key={tipo}
                  type="button"
                  className={`tipo-opcao tipo-opcao-${tipo} ${campos.type === tipo ? 'ativo' : ''}`}
                  aria-pressed={campos.type === tipo}
                  onClick={() => alterarTipo(tipo)}
                >
                  <span className="tipo-marcador" aria-hidden="true" />
                  <span>
                    <strong>{ROTULO_TIPO[tipo]}</strong>
                    <small>{DESCRICAO_TIPO[tipo]}</small>
                  </span>
                </button>
              ))}
            </div>
          </Campo>

          <Campo id="mov-descricao" rotulo="Descrição" erro={erros.description}>
            <input
              id="mov-descricao"
              type="text"
              value={campos.description}
              onChange={(e) => alterar('description', e.target.value)}
              maxLength={120}
              placeholder="Ex.: Almoço no restaurante"
              autoFocus
            />
          </Campo>

          <div className="campos-linha">
            <Campo id="mov-valor" rotulo="Valor" erro={erros.amount} dica="Use vírgula nos centavos. Ex.: 1250,50">
              <div className="campo-prefixo">
                <span aria-hidden="true">R$</span>
                <input
                  id="mov-valor"
                  type="text"
                  inputMode="decimal"
                  value={campos.amount}
                  onChange={(e) => alterar('amount', e.target.value)}
                  placeholder="0,00"
                />
              </div>
            </Campo>

            <Campo id="mov-data" rotulo="Data" erro={erros.transaction_date}>
              <SeletorData
                id="mov-data"
                valor={campos.transaction_date}
                aoMudar={(iso) => alterar('transaction_date', iso)}
              />
            </Campo>
          </div>

          <Campo id="mov-categoria" rotulo="Categoria" erro={erros.category_id}>
            <select
              id="mov-categoria"
              value={campos.category_id}
              onChange={(e) => alterar('category_id', e.target.value)}
              disabled={categoriasDoTipo.length === 0}
            >
              <option value="">
                {categoriasDoTipo.length === 0 ? 'Nenhuma categoria disponível' : 'Selecione a categoria'}
              </option>
              {categoriasDoTipo.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>
                  {categoria.name}
                </option>
              ))}
            </select>
          </Campo>

          {categoriasDoTipo.length === 0 && (
            <Alerta tipo="aviso">
              Você ainda não tem categorias de {ROTULO_TIPO[campos.type].toLowerCase()}.{' '}
              <Link to="/categorias">Crie uma na tela Categorias</Link> para continuar.
            </Alerta>
          )}
        </div>

        <div className="gaveta-rodape">
          <button type="button" className="botao botao-secundario" onClick={aoCancelar} disabled={salvando}>
            Cancelar
          </button>
          <button type="submit" className="botao botao-primario" disabled={salvando}>
            {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Salvar movimentação'}
          </button>
        </div>
      </form>
    </Gaveta>
  )
}

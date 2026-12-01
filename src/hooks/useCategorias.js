import { useCallback, useEffect, useState } from 'react'
import { listarCategorias } from '../services/categoryService.js'
import { contarMovimentacoesPorCategoria } from '../services/transactionService.js'

// Carrega as categorias do usuário. Com "comContagens", carrega também quantas
// movimentações cada categoria possui (usado na tela Categorias).
export function useCategorias({ comContagens = false } = {}) {
  const [categorias, setCategorias] = useState([])
  const [contagens, setContagens] = useState({})
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true
    setCarregando(true)
    setErro('')

    Promise.all([listarCategorias(), comContagens ? contarMovimentacoesPorCategoria() : Promise.resolve({})])
      .then(([listaCategorias, listaContagens]) => {
        if (!ativo) return
        setCategorias(listaCategorias)
        setContagens(listaContagens)
      })
      .catch((e) => {
        if (ativo) setErro(e.message)
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [comContagens, versao])

  const recarregar = useCallback(() => setVersao((v) => v + 1), [])

  return { categorias, contagens, carregando, erro, recarregar }
}

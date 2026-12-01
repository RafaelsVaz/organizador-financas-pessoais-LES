import SeletorData from './SeletorData.jsx'
import { OPCOES_PERIODO } from '../utils/periodo.js'

// Seleção do período da Visão geral (Este mês, Mês anterior, Este ano, etc.).
export default function SeletorPeriodo({ opcao, aoMudarOpcao, personalizado, aoMudarPersonalizado }) {
  return (
    <div className="seletor-periodo">
      <label htmlFor="periodo-opcao" className="rotulo">
        Período
      </label>
      <select id="periodo-opcao" value={opcao} onChange={(e) => aoMudarOpcao(e.target.value)}>
        {OPCOES_PERIODO.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>

      {opcao === 'personalizado' && (
        <>
          <label htmlFor="periodo-inicio" className="rotulo">
            De
          </label>
          <SeletorData
            id="periodo-inicio"
            valor={personalizado.startDate}
            aoMudar={(iso) => aoMudarPersonalizado({ ...personalizado, startDate: iso })}
            limpavel
            placeholder="Início"
          />
          <label htmlFor="periodo-fim" className="rotulo">
            até
          </label>
          <SeletorData
            id="periodo-fim"
            valor={personalizado.endDate}
            aoMudar={(iso) => aoMudarPersonalizado({ ...personalizado, endDate: iso })}
            limpavel
            placeholder="Fim"
          />
        </>
      )}
    </div>
  )
}

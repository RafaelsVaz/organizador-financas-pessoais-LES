import Modal from './Modal.jsx'
import Alerta from './Alerta.jsx'

// Pede confirmação antes de uma ação irreversível (excluir). "Cancelar" não altera nada.
export default function DialogoConfirmacao({
  titulo,
  children,
  rotuloConfirmar = 'Excluir',
  processando = false,
  erro = '',
  aoConfirmar,
  aoCancelar
}) {
  return (
    <Modal titulo={titulo} onFechar={aoCancelar} bloqueado={processando}>
      <div className="modal-corpo">
        {erro && <Alerta tipo="erro">{erro}</Alerta>}
        {children}
      </div>
      <div className="modal-rodape">
        <button type="button" className="botao botao-secundario" onClick={aoCancelar} disabled={processando}>
          Cancelar
        </button>
        <button type="button" className="botao botao-perigo" onClick={aoConfirmar} disabled={processando}>
          {processando ? 'Aguarde...' : rotuloConfirmar}
        </button>
      </div>
    </Modal>
  )
}

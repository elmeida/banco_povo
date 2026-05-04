import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../utils/api'
import { formatBR, formatDate, statusBadgeClass } from '../utils/masks'
import PageHeader from '../components/PageHeader'
import { useToast } from '../components/Toast'
import { useAuth } from '../hooks/useAuth'
import {
  Download, ArrowLeft, Edit, Save, X, CheckCircle,
  RotateCcw, Paperclip, Upload, Trash2, FileText, AlertCircle, Clock
} from 'lucide-react'

const statusParcelaBadge = (s) => {
  if (s === 'PAGO')     return 'badge-green'
  if (s === 'ATRASADO') return 'badge-red'
  return 'badge-yellow'
}
const statusParcelaLabel = (s) => {
  if (s === 'PAGO')     return 'Pago'
  if (s === 'ATRASADO') return 'Atrasado'
  return 'Pendente'
}
const statusParcelaIcon = (s) => {
  if (s === 'PAGO')     return <CheckCircle size={13} className="text-emerald-600"/>
  if (s === 'ATRASADO') return <AlertCircle size={13} className="text-red-500"/>
  return <Clock size={13} className="text-amber-500"/>
}

function Row({ label, value }) {
  if (!value && value !== 0) return null
  return (
    <div>
      <dt className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</dt>
      <dd className="text-sm text-slate-800 font-medium mt-0.5">{value}</dd>
    </div>
  )
}

export default function DetalheContrato() {
  const { id }      = useParams()
  const navigate    = useNavigate()
  const { toast }   = useToast()
  const { usuario } = useAuth()

  const [contrato, setContrato] = useState(null)
  const [loading, setLoading]   = useState(true)
  const [baixando, setBaixando] = useState(false)
  const [statusOpts, setStatusOpts] = useState([])

  // Edição de status
  const [editStatus, setEditStatus] = useState(false)
  const [novoStatus, setNovoStatus] = useState('')
  const [salvando, setSalvando]     = useState(false)

  // Modal de baixa
  const [modalBaixa, setModalBaixa] = useState(null) // parcela selecionada
  const [formBaixa, setFormBaixa]   = useState({ dataPagamento: new Date().toISOString().slice(0,10), valorPago:'', observacao:'' })
  const [salvandoBaixa, setSalvandoBaixa] = useState(false)

  // Upload de anexo
  const [uploadFile, setUploadFile] = useState(null)
  const [enviando, setEnviando]     = useState(false)

  const podeEditar = ['admin','operador','analista'].includes(usuario?.perfil)

  useEffect(() => {
    api.get('/contratos/status').then(r=>setStatusOpts(r.data)).catch(()=>{})
    carregar()
  }, [id])

  function carregar() {
    setLoading(true)
    api.get(`/contratos/${id}`)
      .then(r=>{ setContrato(r.data); setNovoStatus(r.data.status.codigo) })
      .catch(()=>toast('Contrato não encontrado.','error'))
      .finally(()=>setLoading(false))
  }

  async function salvarStatus() {
    setSalvando(true)
    try {
      await api.put(`/contratos/${id}`, { statusCodigo: novoStatus })
      toast('Status atualizado.','success')
      setEditStatus(false); carregar()
    } catch { toast('Erro ao atualizar status.','error') }
    finally { setSalvando(false) }
  }

  async function baixarPDF() {
    setBaixando(true)
    try {
      const r = await api.get(`/contratos/${id}/pdf`, { responseType:'blob' })
      const url = window.URL.createObjectURL(new Blob([r.data],{type:'application/pdf'}))
      const a = document.createElement('a'); a.href=url; a.download=`contrato-${contrato.numero}.pdf`; a.click()
      window.URL.revokeObjectURL(url)
    } catch { toast('Erro ao gerar PDF.','error') }
    finally { setBaixando(false) }
  }

  // Baixa de parcela
  function abrirBaixa(parcela) {
    setFormBaixa({ dataPagamento: new Date().toISOString().slice(0,10), valorPago: String(Number(parcela.valor).toFixed(2)).replace('.',','), observacao:'' })
    setModalBaixa(parcela)
  }
  async function confirmarBaixa() {
    setSalvandoBaixa(true)
    try {
      await api.patch(`/parcelas/${modalBaixa.id}/baixa`, {
        dataPagamento: formBaixa.dataPagamento,
        valorPago:     formBaixa.valorPago,
        observacao:    formBaixa.observacao,
      })
      toast(`Parcela ${modalBaixa.numero}ª quitada.`,'success')
      setModalBaixa(null); carregar()
    } catch(err) { toast(err.response?.data?.error||'Erro.','error') }
    finally { setSalvandoBaixa(false) }
  }
  async function estornar(parcela) {
    try {
      await api.patch(`/parcelas/${parcela.id}/estorno`)
      toast(`Baixa da parcela ${parcela.numero}ª estornada.`,'info')
      carregar()
    } catch(err) { toast(err.response?.data?.error||'Erro.','error') }
  }

  // Upload
  async function enviarAnexo() {
    if (!uploadFile) { toast('Selecione um arquivo PDF.','warning'); return }
    setEnviando(true)
    try {
      const fd = new FormData(); fd.append('arquivo', uploadFile); fd.append('tipo','contrato_assinado')
      await api.post(`/contratos/${id}/anexos`, fd, { headers:{'Content-Type':'multipart/form-data'} })
      toast('Contrato assinado enviado.','success')
      setUploadFile(null); carregar()
    } catch(err) { toast(err.response?.data?.error||'Erro ao enviar.','error') }
    finally { setEnviando(false) }
  }
  async function removerAnexo(anexoId) {
    try {
      await api.delete(`/anexos/${anexoId}`)
      toast('Anexo removido.','info'); carregar()
    } catch { toast('Erro ao remover.','error') }
  }
  async function baixarAnexo(anexoId, nome) {
    try {
      const r = await api.get(`/anexos/${anexoId}/download`,{responseType:'blob'})
      const url = window.URL.createObjectURL(new Blob([r.data],{type:'application/pdf'}))
      const a=document.createElement('a'); a.href=url; a.download=nome; a.click()
      window.URL.revokeObjectURL(url)
    } catch { toast('Erro ao baixar.','error') }
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400 text-sm">Carregando...</div>
  if (!contrato) return <div className="text-center text-slate-500 py-20">Contrato não encontrado.</div>

  const isPF   = contrato.tipoPessoa.codigo === 'PF'
  const nome   = isPF ? contrato.nomeCompleto : contrato.razaoSocial

  // Resumo financeiro
  const pb    = Number(contrato.parcelaBase || contrato.valorParcela)
  const enc   = Number(contrato.encargoBancario || 0)
  const tbPct = Number(contrato.taxaBancaria || 0)

  // Estatísticas de parcelas
  const totalParcelas  = contrato.parcelas?.length || 0
  const pagas          = contrato.parcelas?.filter(p=>p.pago).length || 0
  const atrasadas      = contrato.parcelas?.filter(p=>p.status==='ATRASADO').length || 0
  const pendentes      = totalParcelas - pagas - atrasadas

  return (
    <div>
      <PageHeader
        title={`Contrato ${contrato.numero}`}
        subtitle={nome}
        action={
          <div className="flex gap-2">
            <button onClick={()=>navigate(-1)} className="btn-secondary"><ArrowLeft size={15}/> Voltar</button>
            <button onClick={baixarPDF} disabled={baixando} className="btn-success"><Download size={15}/> {baixando?'Gerando...':'Baixar PDF'}</button>
          </div>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 flex flex-col gap-5">

          {/* Identificação */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide">Identificação</h3>
              <div className="flex items-center gap-2">
                <span className={isPF?'badge-blue':'badge bg-purple-100 text-purple-800'}>{contrato.tipoPessoa.descricao}</span>
                {editStatus?(
                  <div className="flex items-center gap-1">
                    <select className="input py-1 text-xs w-36" value={novoStatus} onChange={e=>setNovoStatus(e.target.value)}>
                      {statusOpts.map(s=><option key={s.id} value={s.codigo}>{s.descricao}</option>)}
                    </select>
                    <button onClick={salvarStatus} disabled={salvando} className="p-1.5 rounded bg-emerald-600 text-white hover:bg-emerald-700"><Save size={13}/></button>
                    <button onClick={()=>setEditStatus(false)} className="p-1.5 rounded bg-slate-200 text-slate-600 hover:bg-slate-300"><X size={13}/></button>
                  </div>
                ):(
                  <div className="flex items-center gap-1">
                    <span className={statusBadgeClass(contrato.status.codigo)}>{contrato.status.descricao}</span>
                    {podeEditar&&<button onClick={()=>setEditStatus(true)} className="p-1 rounded text-slate-400 hover:text-slate-700"><Edit size={12}/></button>}
                  </div>
                )}
              </div>
            </div>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {isPF?(<>
                <Row label="Nome Completo" value={contrato.nomeCompleto}/>
                <Row label="CPF"  value={contrato.cpf}/>
                <Row label="RG"   value={contrato.rg?`${contrato.rg} ${contrato.rgOrgao||''}`:null}/>
              </>):(<>
                <Row label="Razão Social" value={contrato.razaoSocial}/>
                <Row label="CNPJ" value={contrato.cnpj}/>
                <Row label="Representante" value={contrato.representanteNome}/>
                <Row label="CPF Representante" value={contrato.representanteCpf}/>
              </>)}
              <Row label="Telefone" value={contrato.telefone}/>
              <Row label="E-mail"   value={contrato.email}/>
            </dl>
          </div>

          {/* Endereço */}
          <div className="card">
            <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide mb-4">Endereço</h3>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <Row label="Logradouro"  value={contrato.enderecRua}/>
              <Row label="Número"      value={contrato.enderecoNumero}/>
              <Row label="Bairro"      value={contrato.enderecoBairro}/>
              <Row label="Cidade"      value={contrato.enderecoCidade}/>
              <Row label="UF"          value={contrato.enderecoUf}/>
              <Row label="CEP"         value={contrato.enderecoCep}/>
            </dl>
          </div>

          {/* Dados bancários */}
          {(contrato.banco||contrato.agencia)&&(
            <div className="card">
              <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide mb-4">Dados Bancários</h3>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <Row label="Banco"    value={contrato.banco?`${contrato.banco.codigo} - ${contrato.banco.nome}`:null}/>
                <Row label="Agência"  value={contrato.agencia}/>
                <Row label="Conta"    value={contrato.conta}/>
                <Row label="Tipo"     value={contrato.tipoConta}/>
                <Row label="Operação" value={contrato.operacao}/>
              </dl>
            </div>
          )}

          {/* Cronograma de parcelas */}
          {contrato.parcelas?.length>0&&(
            <div className="card p-0 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide">
                    Cronograma de Parcelas ({totalParcelas}x)
                  </h3>
                  <div className="flex gap-3 mt-1.5 text-xs">
                    <span className="text-emerald-600 font-semibold">{pagas} pagas</span>
                    <span className="text-red-500 font-semibold">{atrasadas} atrasadas</span>
                    <span className="text-amber-600 font-semibold">{pendentes} pendentes</span>
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
                    <tr>
                      {['#','Vencimento','Valor','Status','Pago em','Ações'].map(h=>(
                        <th key={h} className="text-left px-4 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {contrato.parcelas.map(p=>(
                      <tr key={p.id} className={`border-b border-slate-50 hover:bg-slate-50 ${p.pago?'bg-emerald-50/30':p.status==='ATRASADO'?'bg-red-50/30':''}`}>
                        <td className="px-4 py-2 font-semibold text-slate-700">{p.numero}ª</td>
                        <td className="px-4 py-2 text-slate-600">{formatDate(p.dataVenc)}</td>
                        <td className="px-4 py-2 font-medium text-slate-700">R$ {formatBR(p.valor)}</td>
                        <td className="px-4 py-2">
                          <div className="flex items-center gap-1">
                            {statusParcelaIcon(p.status)}
                            <span className={statusParcelaBadge(p.status)}>{statusParcelaLabel(p.status)}</span>
                          </div>
                        </td>
                        <td className="px-4 py-2 text-slate-500 text-xs">
                          {p.pago ? (
                            <div>
                              <p>{formatDate(p.dataPagamentoReal||p.dataPag)}</p>
                              {p.valorPago&&<p className="text-emerald-600">R$ {formatBR(p.valorPago)}</p>}
                              {p.observacaoPagamento&&<p className="italic text-slate-400">{p.observacaoPagamento}</p>}
                            </div>
                          ): '—'}
                        </td>
                        <td className="px-4 py-2">
                          {podeEditar&&(
                            !p.pago?(
                              <button onClick={()=>abrirBaixa(p)}
                                className="btn py-1 px-2.5 text-xs bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg">
                                Dar Baixa
                              </button>
                            ):(
                              usuario?.perfil==='admin'&&(
                                <button onClick={()=>estornar(p)}
                                  className="p-1.5 rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50" title="Estornar">
                                  <RotateCcw size={14}/>
                                </button>
                              )
                            )
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Fiador */}
          {contrato.fiadores?.length>0&&(
            <div className="card">
              <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide mb-4">Fiador / Avalista</h3>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <Row label="Nome"     value={contrato.fiadores[0].nome}/>
                <Row label="CPF"      value={contrato.fiadores[0].cpf}/>
                <Row label="RG"       value={contrato.fiadores[0].rg}/>
                <Row label="Telefone" value={contrato.fiadores[0].telefone}/>
                <Row label="Endereço" value={contrato.fiadores[0].endereco}/>
              </dl>
            </div>
          )}

          {/* Anexos */}
          <div className="card">
            <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide mb-4 flex items-center gap-2">
              <Paperclip size={15}/> Contrato Assinado
            </h3>
            {podeEditar&&(
              <div className="flex items-center gap-3 mb-4 p-3 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                <input type="file" accept="application/pdf" id="fileInput" className="hidden"
                  onChange={e=>setUploadFile(e.target.files[0]||null)}/>
                <label htmlFor="fileInput"
                  className="btn-secondary text-xs cursor-pointer py-1.5">
                  <Upload size={14}/> Selecionar PDF
                </label>
                {uploadFile&&<span className="text-xs text-slate-600 truncate flex-1">{uploadFile.name}</span>}
                {uploadFile&&(
                  <button onClick={enviarAnexo} disabled={enviando} className="btn-primary text-xs py-1.5">
                    {enviando?'Enviando...':'Enviar'}
                  </button>
                )}
                {!uploadFile&&<p className="text-xs text-slate-400">Apenas arquivos PDF, máx. 20 MB</p>}
              </div>
            )}
            {contrato.anexos?.length===0?(
              <p className="text-sm text-slate-400 text-center py-4">Nenhum anexo enviado.</p>
            ):(
              <div className="flex flex-col gap-2">
                {contrato.anexos?.map(a=>(
                  <div key={a.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <FileText size={18} className="text-red-500 shrink-0"/>
                    <div className="flex-1 overflow-hidden">
                      <p className="text-sm font-medium text-slate-700 truncate">{a.nomeOriginal}</p>
                      <p className="text-xs text-slate-400">
                        {new Date(a.criadoEm).toLocaleDateString('pt-BR')}
                        {a.usuario?` • ${a.usuario.nome}`:''}
                        {a.tamanho?` • ${(a.tamanho/1024).toFixed(0)} KB`:''}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={()=>baixarAnexo(a.id,a.nomeOriginal)}
                        className="p-1.5 rounded hover:bg-slate-200 text-slate-500 hover:text-primary-700" title="Baixar">
                        <Download size={15}/>
                      </button>
                      {podeEditar&&(
                        <button onClick={()=>removerAnexo(a.id)}
                          className="p-1.5 rounded hover:bg-red-50 text-slate-500 hover:text-red-600" title="Remover">
                          <Trash2 size={15}/>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Coluna direita */}
        <div className="flex flex-col gap-5">

          {/* Dados financeiros */}
          <div className="card">
            <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide mb-4">Dados Financeiros</h3>
            <div className="flex flex-col gap-2">
              {[
                ['Valor do Crédito',   `R$ ${formatBR(contrato.valorCredito)}`],
                ['Parcelas',           `${contrato.numeroParcelas}x`],
                ['Taxa Mensal',        `${formatBR(Number(contrato.taxaMensal),4)}%`],
                ...(contrato.taxaJuros?[['Taxa Aplicada', contrato.taxaJuros.nome]]: []),
                ['Parcela Base',       `R$ ${formatBR(pb)}`],
                ...(enc>0?[
                  ['Encargo Bancário ('+formatBR(tbPct,2)+'%)', `R$ ${formatBR(enc)}`],
                ]:[]),
                ['Parcela Final',      `R$ ${formatBR(contrato.valorParcela)}`],
                ['Valor Total',        `R$ ${formatBR(contrato.valorTotal)}`],
              ].map(([label,value])=>(
                <div key={label} className="flex justify-between items-center py-1.5 border-b border-slate-50 last:border-0">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</span>
                  <span className="text-sm font-bold text-slate-800">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Informações */}
          <div className="card">
            <h3 className="font-bold text-slate-700 text-sm uppercase tracking-wide mb-4">Informações</h3>
            <div className="flex flex-col gap-3">
              {[
                ['Número',          contrato.numero],
                ['Data do Contrato',formatDate(contrato.dataContrato)],
                ['Finalidade',      contrato.finalidade],
                ['Operador',        contrato.operador?.nome],
                ['Cadastrado em',   formatDate(contrato.criadoEm)],
              ].filter(([,v])=>v).map(([l,v])=>(
                <div key={l}>
                  <dt className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{l}</dt>
                  <dd className="text-sm text-slate-800 font-medium mt-0.5">{v}</dd>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modal baixa */}
      {modalBaixa&&(
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={e=>{if(e.target===e.currentTarget)setModalBaixa(null)}}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-800">Dar Baixa — Parcela {modalBaixa.numero}ª</h3>
              <button onClick={()=>setModalBaixa(null)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400"><X size={18}/></button>
            </div>
            <div className="p-6 flex flex-col gap-4">
              <div className="bg-slate-50 rounded-lg p-3 text-sm">
                <p className="text-slate-500 text-xs uppercase font-semibold mb-1">Parcela {modalBaixa.numero}ª</p>
                <p className="font-bold text-slate-800">R$ {formatBR(modalBaixa.valor)}</p>
                <p className="text-xs text-slate-400">Vencimento: {formatDate(modalBaixa.dataVenc)}</p>
              </div>
              <div>
                <label className="label">Data de Pagamento <span className="text-red-500">*</span></label>
                <input type="date" className="input" value={formBaixa.dataPagamento}
                  onChange={e=>setFormBaixa(f=>({...f,dataPagamento:e.target.value}))}/>
              </div>
              <div>
                <label className="label">Valor Pago (R$)</label>
                <input className="input" value={formBaixa.valorPago} placeholder={formatBR(modalBaixa.valor)}
                  onChange={e=>setFormBaixa(f=>({...f,valorPago:e.target.value}))}/>
                <p className="text-xs text-slate-400 mt-1">Deixe em branco para usar o valor da parcela</p>
              </div>
              <div>
                <label className="label">Observação</label>
                <input className="input" value={formBaixa.observacao} placeholder="Opcional"
                  onChange={e=>setFormBaixa(f=>({...f,observacao:e.target.value}))}/>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-6 pb-5">
              <button onClick={()=>setModalBaixa(null)} className="btn-secondary">Cancelar</button>
              <button onClick={confirmarBaixa} disabled={salvandoBaixa} className="btn-success">
                <CheckCircle size={15}/> {salvandoBaixa?'Salvando...':'Confirmar Pagamento'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import api from '../utils/api'
import { useToast } from '../components/Toast'
import PageHeader from '../components/PageHeader'
import { formatBR, parseTaxa, tipoBadgeClass, tipoTaxaLabel } from '../utils/masks'
import { PlusCircle, Edit, Trash2, ToggleLeft, ToggleRight, Save, X, Percent, Building } from 'lucide-react'

const TIPOS = [
  { v:'FIXA',     l:'Fixa',     desc:'Percentual fixo do início ao fim' },
  { v:'VARIAVEL', l:'Variável', desc:'Atrelada a um índice (SELIC, CDI, IPCA...)' },
  { v:'MISTA',    l:'Mista',    desc:'Parte fixa + parte variável' },
]
const FORM_INIT = { nome:'', valor:'', tipo:'FIXA', descricao:'', ativa:true }

export default function Configuracoes() {
  const { toast } = useToast()
  const [tab, setTab]           = useState('juros')  // 'juros' | 'bancaria'

  // Taxa de juros
  const [taxas, setTaxas]         = useState([])
  const [loadingTaxas, setLT]     = useState(true)
  const [modal, setModal]         = useState(false)
  const [form, setForm]           = useState(FORM_INIT)
  const [editId, setEditId]       = useState(null)
  const [salvando, setSalvando]   = useState(false)

  // Taxa bancária
  const [taxasBanc, setTaxasBanc] = useState([])
  const [loadingBanc, setLB]      = useState(true)
  const [novaTaxaBanc, setNTB]    = useState('')
  const [obsNovaTB, setObsNTB]    = useState('')
  const [salvandoTB, setSalvandoTB] = useState(false)

  useEffect(() => { carregarTaxas(); carregarTaxasBanc() }, [])

  function carregarTaxas() {
    setLT(true)
    api.get('/taxas').then(r=>setTaxas(r.data)).catch(()=>toast('Erro ao carregar taxas.','error')).finally(()=>setLT(false))
  }
  function carregarTaxasBanc() {
    setLB(true)
    api.get('/taxas-bancarias').then(r=>setTaxasBanc(r.data)).catch(()=>toast('Erro ao carregar taxas bancárias.','error')).finally(()=>setLB(false))
  }

  // ── Taxa de Juros ────────────────────────────────────────────
  function abrirCriar() { setForm(FORM_INIT); setEditId(null); setModal(true) }
  function abrirEditar(t) {
    setForm({ nome:t.nome, valor:String(t.valor).replace('.',','), tipo:t.tipo, descricao:t.descricao||'', ativa:t.ativa })
    setEditId(t.id); setModal(true)
  }
  async function salvarTaxa() {
    if (!form.nome.trim()) { toast('Informe o nome.','warning'); return }
    const v = parseTaxa(form.valor)
    if (isNaN(v)||v<0) { toast('Valor inválido.','warning'); return }
    setSalvando(true)
    try {
      const payload = { nome:form.nome, valor:v, tipo:form.tipo, descricao:form.descricao, ativa:form.ativa }
      if (editId) { await api.put(`/taxas/${editId}`, payload); toast('Taxa atualizada.','success') }
      else        { await api.post('/taxas', payload);          toast('Taxa criada.','success') }
      setModal(false); carregarTaxas()
    } catch(err) { toast(err.response?.data?.error||'Erro.','error') }
    finally { setSalvando(false) }
  }
  async function toggleTaxa(t) {
    try { await api.put(`/taxas/${t.id}`,{ativa:!t.ativa}); carregarTaxas() }
    catch { toast('Erro.','error') }
  }
  async function excluirTaxa(t) {
    try { const r=await api.delete(`/taxas/${t.id}`); toast(r.data.message,'success'); carregarTaxas() }
    catch(err) { toast(err.response?.data?.error||'Erro.','error') }
  }

  // ── Taxa Bancária ────────────────────────────────────────────
  async function criarTaxaBanc() {
    const v = parseTaxa(novaTaxaBanc)
    if (isNaN(v)||v<0) { toast('Percentual inválido.','warning'); return }
    setSalvandoTB(true)
    try {
      await api.post('/taxas-bancarias',{ taxaPercentual:v, observacao:obsNovaTB||null })
      toast('Taxa bancária ativa criada. A anterior foi inativada.','success')
      setNTB(''); setObsNTB(''); carregarTaxasBanc()
    } catch(err) { toast(err.response?.data?.error||'Erro.','error') }
    finally { setSalvandoTB(false) }
  }
  async function toggleBanc(t) {
    try { await api.patch(`/taxas-bancarias/${t.id}/toggle`); carregarTaxasBanc() }
    catch { toast('Erro.','error') }
  }

  return (
    <div>
      <PageHeader title="Configurações" subtitle="Taxas de juros e encargos bancários" />

      {/* Abas */}
      <div className="flex gap-0 mb-6 border-b border-slate-200">
        {[
          { key:'juros',    label:'Taxas de Juros',    icon:Percent  },
          { key:'bancaria', label:'Taxa Bancária',      icon:Building },
        ].map(({key,label,icon:Icon})=>(
          <button key={key} onClick={()=>setTab(key)}
            className={`flex items-center gap-2 px-5 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors
              ${tab===key?'border-primary-700 text-primary-800':'border-transparent text-slate-500 hover:text-slate-700'}`}>
            <Icon size={15}/> {label}
          </button>
        ))}
      </div>

      {/* ── ABA: TAXA DE JUROS ────────────────────────────────── */}
      {tab==='juros' && (
        <>
          <div className="flex justify-end mb-4">
            <button className="btn-primary" onClick={abrirCriar}><PlusCircle size={16}/> Nova Taxa</button>
          </div>

          {/* Legenda */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
            {TIPOS.map(t=>(
              <div key={t.v} className="card p-4 flex items-start gap-3">
                <span className={`${tipoBadgeClass(t.v)} shrink-0 mt-0.5`}>{t.l}</span>
                <p className="text-xs text-slate-500 leading-relaxed">{t.desc}</p>
              </div>
            ))}
          </div>

          <div className="card p-0 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Nome','Valor (% a.m.)','Tipo','Descrição','Status','Ações'].map(h=>(
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loadingTaxas?(
                  <tr><td colSpan={6} className="text-center py-10 text-slate-400">Carregando...</td></tr>
                ):taxas.length===0?(
                  <tr><td colSpan={6} className="text-center py-10 text-slate-400">Nenhuma taxa cadastrada.</td></tr>
                ):taxas.map(t=>(
                  <tr key={t.id} className={`border-b border-slate-100 hover:bg-slate-50 ${!t.ativa?'opacity-50':''}`}>
                    <td className="px-4 py-3 font-semibold text-slate-800">{t.nome}</td>
                    <td className="px-4 py-3 font-bold text-primary-700 text-base">{formatBR(Number(t.valor),4)}%</td>
                    <td className="px-4 py-3"><span className={tipoBadgeClass(t.tipo)}>{tipoTaxaLabel(t.tipo)}</span></td>
                    <td className="px-4 py-3 text-slate-500 text-xs max-w-[200px]"><span className="block truncate">{t.descricao||'—'}</span></td>
                    <td className="px-4 py-3"><span className={t.ativa?'badge-green':'badge-gray'}>{t.ativa?'Ativa':'Inativa'}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={()=>abrirEditar(t)} className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-primary-700"><Edit size={15}/></button>
                        <button onClick={()=>toggleTaxa(t)} className="p-1.5 rounded hover:bg-slate-100 text-slate-500">
                          {t.ativa?<ToggleRight size={15} className="text-emerald-600"/>:<ToggleLeft size={15}/>}
                        </button>
                        <button onClick={()=>excluirTaxa(t)} className="p-1.5 rounded hover:bg-red-50 text-slate-500 hover:text-red-600"><Trash2 size={15}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ── ABA: TAXA BANCÁRIA ────────────────────────────────── */}
      {tab==='bancaria' && (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Formulário nova taxa */}
            <div className="card">
              <h3 className="font-bold text-slate-700 mb-1">Nova Taxa Bancária</h3>
              <p className="text-xs text-slate-400 mb-5">
                Ao criar uma nova taxa, a anterior é <strong>inativada automaticamente</strong>.
                Contratos existentes não são afetados.
              </p>
              <div className="flex flex-col gap-4">
                <div>
                  <label className="label">Percentual sobre a parcela (%) <span className="text-red-500">*</span></label>
                  <input className="input" value={novaTaxaBanc} placeholder="Ex: 2,00"
                    onChange={e=>setNTB(e.target.value)}/>
                  <p className="text-xs text-slate-400 mt-1">
                    Exemplo: 2,00% → parcela de R$365,06 → encargo R$7,30 → final R$372,36
                  </p>
                </div>
                <div>
                  <label className="label">Observação</label>
                  <input className="input" value={obsNovaTB} placeholder="Opcional"
                    onChange={e=>setObsNTB(e.target.value)}/>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-700">
                  <strong>Cálculo:</strong><br/>
                  parcela_final = parcela_base × (1 + taxa/100)<br/>
                  encargo = parcela_base × taxa/100
                </div>
                <button onClick={criarTaxaBanc} disabled={salvandoTB} className="btn-primary">
                  <Save size={15}/> {salvandoTB?'Salvando...':'Criar Taxa Ativa'}
                </button>
              </div>
            </div>

            {/* Histórico */}
            <div className="xl:col-span-2 card p-0 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="font-bold text-slate-700">Histórico de Taxas Bancárias</h3>
                <p className="text-xs text-slate-400">Apenas a taxa ativa é aplicada em novos contratos</p>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {['Taxa (%)','Observação','Status','Data Inclusão','Ação'].map(h=>(
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loadingBanc?(
                    <tr><td colSpan={5} className="text-center py-10 text-slate-400">Carregando...</td></tr>
                  ):taxasBanc.length===0?(
                    <tr><td colSpan={5} className="text-center py-10 text-slate-400">Nenhuma taxa bancária cadastrada.</td></tr>
                  ):taxasBanc.map(t=>(
                    <tr key={t.id} className={`border-b border-slate-100 hover:bg-slate-50 ${!t.ativa?'opacity-60':''}`}>
                      <td className="px-4 py-3 font-bold text-primary-700 text-base">{formatBR(Number(t.taxaPercentual),4)}%</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{t.observacao||'—'}</td>
                      <td className="px-4 py-3">
                        <span className={t.ativa?'badge-green':'badge-gray'}>{t.ativa?'Ativa':'Inativa'}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(t.dataInclusao).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={()=>toggleBanc(t)} className="p-1.5 rounded hover:bg-slate-100 text-slate-500"
                          title={t.ativa?'Inativar':'Ativar'}>
                          {t.ativa?<ToggleRight size={15} className="text-emerald-600"/>:<ToggleLeft size={15}/>}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal taxa de juros */}
      {modal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={e=>{if(e.target===e.currentTarget)setModal(false)}}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-800">{editId?'Editar Taxa':'Nova Taxa de Juros'}</h3>
              <button onClick={()=>setModal(false)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700"><X size={18}/></button>
            </div>
            <div className="p-6 flex flex-col gap-4">
              <div>
                <label className="label">Nome <span className="text-red-500">*</span></label>
                <input className="input" value={form.nome} placeholder="Ex: Taxa Pessoa Física"
                  onChange={e=>setForm(f=>({...f,nome:e.target.value}))}/>
              </div>
              <div>
                <label className="label">Valor (% ao mês) <span className="text-red-500">*</span></label>
                <input className="input" value={form.valor} placeholder="Ex: 0,5"
                  onChange={e=>setForm(f=>({...f,valor:e.target.value}))}/>
              </div>
              <div>
                <label className="label">Tipo <span className="text-red-500">*</span></label>
                <div className="flex flex-col gap-2 mt-1">
                  {TIPOS.map(t=>(
                    <label key={t.v} className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors
                      ${form.tipo===t.v?'border-primary-700 bg-primary-50':'border-slate-200 hover:border-slate-300'}`}>
                      <input type="radio" className="mt-0.5 accent-primary-700" value={t.v}
                        checked={form.tipo===t.v} onChange={()=>setForm(f=>({...f,tipo:t.v}))}/>
                      <div>
                        <span className="text-sm font-semibold text-slate-800">{t.l}</span>
                        <p className="text-xs text-slate-500 mt-0.5">{t.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">Descrição</label>
                <input className="input" value={form.descricao} placeholder="Opcional"
                  onChange={e=>setForm(f=>({...f,descricao:e.target.value}))}/>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 accent-primary-700"
                  checked={form.ativa} onChange={e=>setForm(f=>({...f,ativa:e.target.checked}))}/>
                <span className="text-sm font-semibold text-slate-700">Taxa ativa</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 px-6 pb-5">
              <button onClick={()=>setModal(false)} className="btn-secondary">Cancelar</button>
              <button onClick={salvarTaxa} disabled={salvando} className="btn-primary">
                <Save size={15}/> {salvando?'Salvando...':'Salvar Taxa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
